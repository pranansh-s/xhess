import { useEffect, useRef } from 'react';

import { goToMove } from '@/redux/features/boardSlice';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';

const usePlayerInput = () => {
  const currentMoveIndex = useAppSelector(state => state.board.currentMoveIndex);
  const currentMoveIndexRef = useRef(currentMoveIndex);
  const dispatch = useAppDispatch();

  useEffect(() => {
    currentMoveIndexRef.current = currentMoveIndex;
  }, [currentMoveIndex]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;
      if (activeElement && (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT')) {
        return;
      }

      if (e.key === 'ArrowLeft') {
        dispatch(goToMove(currentMoveIndexRef.current - 1));
      } else if (e.key === 'ArrowRight') {
        dispatch(goToMove(currentMoveIndexRef.current + 1));
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [dispatch]);
};

export default usePlayerInput;
