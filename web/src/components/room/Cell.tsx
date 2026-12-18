'use client';

import { memo, useCallback } from 'react';
import Image from 'next/image';

import SocketService from '@/services/socket.service';
import tw from 'tailwind-styled-components';

import { Move, Piece } from '@xhess/shared/types';

import { handleErrors } from '@/lib/utils/error';

import { deSelectPiece, selectPiece } from '@/redux/features/boardSlice';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import { store } from '@/redux/store';

interface ICellProps {
  piece: Piece | null;
  x: number;
  y: number;
  isPossibleMove: boolean;
}

const Cell: React.FC<ICellProps> = memo(({ piece, x, y, isPossibleMove }) => {
  const isSelected = useAppSelector(state => Boolean(piece && state.board.selectedPiece === piece));
  const isSelectable = useAppSelector(
    state =>
      Boolean(piece) &&
      state.gameState.isTurn &&
      state.board.currentMoveIndex === state.board.moves.length &&
      piece?.color === state.gameState.playerSide
  );
  const dispatch = useAppDispatch();

  const handleClick = useCallback(() => {
    const selectedPiece = store.getState().board.selectedPiece;
    if (selectedPiece) {
      if (isPossibleMove) {
        const move: Move = { from: selectedPiece.pos, to: { x, y } };
        try {
          SocketService.makeMove(move);
        } catch (err) {
          handleErrors(err, 'Failed to move piece');
        }
      } else {
        dispatch(deSelectPiece());
      }
      return;
    }

    if (isSelectable) {
      dispatch(selectPiece({ x, y }));
    }
  }, [dispatch, isPossibleMove, isSelectable, x, y]);

  const isClickable = isSelectable || isPossibleMove;
  const isCapturable = piece !== null;

  return (
    <CellContainer
      onClick={handleClick}
      $isClickable={isClickable}
      $isSelected={isSelected}
      $isBlackCell={(x + y) % 2 !== 0}
      $isCapturable={isPossibleMove && isCapturable}
    >
      {piece && !isSelected && (
        <Image
          className="h-full w-full select-none"
          width={80}
          height={80}
          src={piece.src}
          alt={`piece-${piece.type}-${piece.color}`}
          draggable={false}
          priority
        />
      )}
      {isPossibleMove && !isCapturable && <MoveDot aria-hidden="true" />}
    </CellContainer>
  );
});

Cell.displayName = 'Cell';
export default Cell;

const CellContainer = tw.div<{
  $isClickable: boolean;
  $isSelected: boolean;
  $isBlackCell: boolean;
  $isCapturable: boolean;
}>`
  relative
  flex
  items-center
  justify-center
  ${p => (p.$isBlackCell ? 'bg-primary' : 'bg-zinc-200')}
  ${p => p.$isClickable && 'cursor-pointer active:scale-[0.97] transition-transform duration-75'}
  ${p => p.$isSelected && 'bg-blue-300'}
  ${p => p.$isCapturable && 'bg-red-400/90 ring-4 ring-inset ring-red-600/60'}
`;

const MoveDot = tw.span`
  pointer-events-none
  h-[30%]
  w-[30%]
  rounded-full
  bg-black/25
`;
