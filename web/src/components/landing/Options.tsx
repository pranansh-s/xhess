'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useDispatch } from 'react-redux';
import tw from 'tailwind-styled-components';

import { getErrorMessage } from '@/lib/utils/error';
import { createRoom } from '@/lib/utils/room';

import Button from '@/components/common/Button';

import { openModal } from '@/redux/features/modalSlice';
import { useAppSelector } from '@/redux/hooks';

const Options = () => {
  const router = useRouter();
  const [loading, setLoading] = useState<boolean>(false);
  const [isSlowRequest, setIsSlowRequest] = useState<boolean>(false);
  const user = useAppSelector(state => state.user);
  const isLoggedIn = user !== null;

  const dispatch = useDispatch();

  useEffect(() => {
    if (!loading) {
      setIsSlowRequest(false);
      return;
    }

    const timer = setTimeout(() => setIsSlowRequest(true), 2000);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleCreateRoom = useCallback(async () => {
    setLoading(true);
    try {
      const key = await createRoom();
      router.push(`/room/${key}`);
    } catch (err) {
      console.error('Failed to create room: ', getErrorMessage(err));
      setLoading(false);
    }
  }, [router]);

  const handleRoomJoinModal = () => {
    dispatch(openModal('joinRoom'));
  };

  return (
    <OptionsContainer>
      <Heading>Xhess</Heading>
      {isLoggedIn ? (
        <>
          <Button onClick={handleCreateRoom} isLoading={loading} disabled={loading} themeColor="blue">
            create room
          </Button>
          <Button onClick={handleRoomJoinModal} disabled={loading}>
            join room
          </Button>
          {isSlowRequest && <StatusHint>Waking up server… this may take a few seconds.</StatusHint>}
        </>
      ) : (
        <>
          <Button link="/login" themeColor="blue">
            sign in
          </Button>
          <Button link="/register" themeColor="green">
            register
          </Button>
        </>
      )}
    </OptionsContainer>
  );
};

export default Options;

const OptionsContainer = tw.div`
  absolute
  left-1/2
  top-1/2
  flex
  -translate-x-1/2
  translate-y-1/4
  flex-col
  gap-6
`;

const StatusHint = tw.p`
  max-w-[240px]
  text-center
  font-sans
  text-xs
  text-secondary/80
`;

const Heading = tw.h1`
  [text-shadow:-2px_-2px_1px_#000,2px_-2px_1px_#000,-2px_2px_1px_#000,2px_2px_1px_#000]
  select-none
  px-3
  py-2
  text-center
  text-9xl
  text-white
  duration-200
  ease-in-out
  first-letter:text-black
  first-letter:[text-shadow:-1px_-1px_1px_#fff,1px_-1px_1px_#fff,-1px_1px_1px_#fff,1px_1px_1px_#fff]
  hover:text-black
  hover:[text-shadow:-1px_-1px_1px_#fff,1px_-1px_1px_#fff,-1px_1px_1px_#fff,1px_1px_1px_#fff]
  hover:first-letter:text-white
  hover:first-letter:[text-shadow:-1px_-1px_1px_#000,1px_-1px_1px_#000,-1px_1px_1px_#000,1px_1px_1px_#000]
`;
