'use client';

import { useEffect, useMemo, useRef } from 'react';
import Image from 'next/image';

import tw from 'tailwind-styled-components';

import { Piece } from '@xhess/shared/types';

import Cell from '@/components/room/Cell';

import usePlayerInput from '@/hooks/usePlayerInput';
import useValidMoves from '@/hooks/useValidMoves';
import { useAppSelector } from '@/redux/hooks';

interface IActivePiece {
  piece: Piece;
  initialPosRef: React.RefObject<{ x: number; y: number } | null>;
}

const ActivePiece: React.FC<IActivePiece> = ({ piece, initialPosRef }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const initial = initialPosRef.current;
    if (initial) {
      el.style.transform = `translate3d(${initial.x - 50}px, ${initial.y - 50}px, 0)`;
      el.style.opacity = '1';
    }

    const handleMouseMove = (e: MouseEvent) => {
      el.style.transform = `translate3d(${e.clientX - 50}px, ${e.clientY - 50}px, 0)`;
      if (el.style.opacity !== '1') {
        el.style.opacity = '1';
      }
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [initialPosRef]);

  return (
    <ActivePieceContainer ref={containerRef} style={{ opacity: 0 }}>
      <Image width={100} height={100} src={piece.src} alt={`active-piece-${piece.type}-${piece.color}`} priority />
    </ActivePieceContainer>
  );
};

const Board = () => {
  usePlayerInput();
  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const selectedPiece = useAppSelector(state => state.board.selectedPiece);
  const boardMap = useAppSelector(state => state.board.boardMap);
  const playerSide = useAppSelector(state => state.gameState.playerSide);

  const board = useMemo(() => (playerSide === 'black' ? [...boardMap].reverse() : boardMap), [boardMap, playerSide]);
  const isValidMove = useValidMoves(boardMap, selectedPiece, playerSide);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerPosRef.current = { x: e.clientX, y: e.clientY };
  };

  return (
    <BoardContainer onPointerDownCapture={handlePointerDown}>
      {board.map((row, rowNumber) => {
        const rowIdx = playerSide === 'black' ? board.length - 1 - rowNumber : rowNumber;
        return row.map((piece, colIdx) => (
          <Cell
            key={`cell-${rowIdx}-${colIdx}`}
            piece={piece}
            x={colIdx}
            y={rowIdx}
            isPossibleMove={isValidMove(colIdx, rowIdx)}
          />
        ));
      })}
      {selectedPiece && <ActivePiece piece={selectedPiece} initialPosRef={pointerPosRef} />}
    </BoardContainer>
  );
};

export default Board;

const BoardContainer = tw.div`
  grid
  aspect-square
  h-full
  max-h-[90vw]
  grid-cols-8
  grid-rows-8
  bg-white
`;

const ActivePieceContainer = tw.div`
  pointer-events-none
  fixed
  left-0
  top-0
  z-50
  will-change-transform
`;
