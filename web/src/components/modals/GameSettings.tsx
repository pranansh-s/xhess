'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import Image from 'next/image';

import { gameTypeOptions } from '@/constants';
import SocketService from '@/services/socket.service';
import tw from 'tailwind-styled-components';

import { Color, GameConfig, GameType } from '@xhess/shared/types';

import Button from '@/components/common/Button';
import ModalContainer from '@/components/modals/Modal';

import kingBlack from '@/../public/pieces/king-black.png';
import kingWhite from '@/../public/pieces/king-white.png';

type SideOption = 'black' | 'white' | 'random';

const GameSettings = memo(() => {
  const [selectedSide, setSelectedSide] = useState<SideOption | null>(null);
  const [selectedType, setSelectedType] = useState<GameType>(gameTypeOptions[0].type);
  const [loading, setLoading] = useState<boolean>(false);
  const [isSlowRequest, setIsSlowRequest] = useState<boolean>(false);

  useEffect(() => {
    const unsubscribe = SocketService.subscribeError(() => {
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!loading) {
      setIsSlowRequest(false);
      return;
    }

    const slowTimer = setTimeout(() => setIsSlowRequest(true), 2000);
    const resetTimer = setTimeout(() => setLoading(false), 15000);
    return () => {
      clearTimeout(slowTimer);
      clearTimeout(resetTimer);
    };
  }, [loading]);

  const handleSetConfig = useCallback(() => {
    if (!selectedSide || loading) return;
    setLoading(true);

    const playerSide: Color =
      selectedSide !== 'random' ? selectedSide : Math.round(Math.random()) === 0 ? 'white' : 'black';
    const config: GameConfig = {
      playerSide,
      gameType: selectedType,
    };

    SocketService.newGame(config);
  }, [selectedSide, selectedType, loading]);

  return (
    <ModalContainer className="max-w-[368px]">
      <ChooseSideContainer>
        <ChooseOption
          type="button"
          aria-label="Play as black"
          aria-pressed={selectedSide === 'black'}
          $isSelected={selectedSide === 'black'}
          onClick={() => setSelectedSide('black')}
          className="bg-white"
        >
          <Image
            src={kingBlack}
            alt="Black king"
            width={64}
            height={64}
            draggable={false}
            priority
            className={`h-[68%] w-[68%] select-none object-contain transition-transform duration-150 ease-out group-hover:-rotate-12 group-hover:scale-110 ${
              selectedSide === 'black' ? '-rotate-12 scale-110' : 'rotate-6'
            }`}
          />
        </ChooseOption>

        <ChooseOption
          type="button"
          aria-label="Play as white"
          aria-pressed={selectedSide === 'white'}
          $isSelected={selectedSide === 'white'}
          onClick={() => setSelectedSide('white')}
          className="bg-zinc-900"
        >
          <Image
            src={kingWhite}
            alt="White king"
            width={64}
            height={64}
            draggable={false}
            priority
            className={`h-[68%] w-[68%] select-none object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.75)] transition-transform duration-150 ease-out group-hover:rotate-12 group-hover:scale-110 ${
              selectedSide === 'white' ? 'rotate-12 scale-110' : '-rotate-6'
            }`}
          />
        </ChooseOption>

        <ChooseOption
          type="button"
          aria-label="Play as random side"
          aria-pressed={selectedSide === 'random'}
          $isSelected={selectedSide === 'random'}
          onClick={() => setSelectedSide('random')}
          className="bg-[linear-gradient(135deg,_#18181b_0%,_#18181b_50%,_#ffffff_50%,_#ffffff_100%)]"
        >
          <div className="relative h-full w-full">
            <Image
              src={kingWhite}
              alt=""
              width={48}
              height={48}
              draggable={false}
              priority
              className={`absolute left-[10%] top-[10%] h-[54%] w-[54%] select-none object-contain drop-shadow-[0_0_2px_rgba(255,255,255,0.75)] transition-transform duration-150 ease-out group-hover:-rotate-12 group-hover:scale-105 ${
                selectedSide === 'random' ? '-rotate-12 scale-105' : '-rotate-6'
              }`}
            />
            <Image
              src={kingBlack}
              alt=""
              width={48}
              height={48}
              draggable={false}
              priority
              className={`absolute bottom-[10%] right-[10%] h-[54%] w-[54%] select-none object-contain transition-transform duration-150 ease-out group-hover:rotate-12 group-hover:scale-105 ${
                selectedSide === 'random' ? 'rotate-12 scale-105' : 'rotate-6'
              }`}
            />
          </div>
        </ChooseOption>
      </ChooseSideContainer>

      <ChooseGameType
        aria-label="Game time control"
        value={selectedType}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setSelectedType(e.target.value as GameType)}
      >
        {gameTypeOptions.map(({ name, type }, idx: number) => (
          <option value={type} key={`game-type-${idx}`}>
            {name}
          </option>
        ))}
      </ChooseGameType>

      <Button onClick={handleSetConfig} isLoading={loading} disabled={!selectedSide || loading} themeColor="blue">
        start
      </Button>

      {isSlowRequest && (
        <p className="text-center font-sans text-xs text-secondary/80">
          Starting game… waiting on server response.
        </p>
      )}
    </ModalContainer>
  );
});

GameSettings.displayName = 'GameSettings';
export default GameSettings;

const ChooseSideContainer = tw.div`
  grid
  grid-cols-3
  gap-4
`;

const ChooseOption = tw.button<{
  $isSelected: boolean;
}>`
  group
  flex
  aspect-square
  w-full
  cursor-pointer
  items-center
  justify-center
  overflow-hidden
  rounded-lg
  transition-[transform,outline-color,box-shadow]
  duration-75
  ease-out
  hover:scale-[1.03]
  active:scale-95
  focus-visible:outline
  focus-visible:outline-4
  focus-visible:outline-blue-300
  ${p => (p.$isSelected ? 'outline outline-4 outline-blue-500 shadow-lg' : 'outline outline-1 outline-white/20')}
`;

const ChooseGameType = tw.select`
  mb-6
  rounded-lg
  border-r-8
  border-transparent
  bg-secondary
  bg-opacity-50
  p-3
  font-serif
  font-medium
  outline
  outline-tertiary
`;
