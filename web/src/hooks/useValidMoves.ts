import { useCallback, useMemo } from 'react';

import { Board, Color, Piece } from '@xhess/shared/types';
import { getValidMovesForPiece } from '@xhess/shared/utils';

import { useAppSelector } from '@/redux/hooks';

const useValidMoves = (board: Board, activePiece: Piece | null, side: Color) => {
  const moves = useAppSelector(state => state.board.moves);

  const validMoveKeys = useMemo(() => {
    if (!activePiece) return null;
    const validMoves = getValidMovesForPiece(board, activePiece, side, moves);
    return new Set(validMoves.map(move => `${move.x},${move.y}`));
  }, [activePiece, board, side, moves]);

  return useCallback(
    (cellX: number, cellY: number) => {
      return validMoveKeys ? validMoveKeys.has(`${cellX},${cellY}`) : false;
    },
    [validMoveKeys]
  );
};

export default useValidMoves;
