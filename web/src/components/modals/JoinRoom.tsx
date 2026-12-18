'use client';

import { memo, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import tw from 'tailwind-styled-components';

import { RoomKeySchema } from '@xhess/shared/schemas';

import { handleErrors } from '@/lib/utils/error';
import { formatRoomKey } from '@/lib/utils/room';

import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import ModalContainer from '@/components/modals/Modal';

import { useForm } from '@/hooks/useForm';

import { strings } from '@/constants/strings';

const JoinRoom = memo(() => {
  const { formState, setFormState, hasErrors } = useForm();
  const [loading, setLoading] = useState<boolean>(false);
  const [isSlowRequest, setIsSlowRequest] = useState<boolean>(false);
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      setIsSlowRequest(false);
      return;
    }

    const timer = setTimeout(() => setIsSlowRequest(true), 2000);
    return () => clearTimeout(timer);
  }, [loading]);

  const handleInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const formattedValue =
        e.target.value.length > (formState.roomKey?.value?.length ?? 0)
          ? formatRoomKey(e.target.value)
          : e.target.value;
      setFormState({
        roomKey: { value: formattedValue, error: undefined },
      });
    },
    [setFormState, formState.roomKey]
  );

  const handleRoomJoin = useCallback(
    (e?: React.FormEvent<HTMLFormElement>) => {
      e?.preventDefault();
      if (loading) return;

      setLoading(true);
      try {
        const id = RoomKeySchema.parse(formState.roomKey?.value);
        router.push(`/room/${id}`);
      } catch (err) {
        handleErrors(err, strings.room.errors.roomJoinFail, setFormState);
        setLoading(false);
      }
    },
    [formState.roomKey, loading, setFormState, router]
  );

  return (
    <ModalContainer>
      <JoinForm onSubmit={handleRoomJoin}>
        <Input
          name="roomKey"
          type="text"
          autoFocus
          autoComplete="off"
          maxLength={9}
          placeholder={strings.room.roomKeyPlaceholder}
          onChange={handleInput}
          input={formState.roomKey}
          className="mb-4"
        />
        <Button type="submit" disabled={hasErrors || loading} isLoading={loading}>
          join
        </Button>
        {isSlowRequest && <StatusHint>Waking up server… this can take a few seconds.</StatusHint>}
      </JoinForm>
    </ModalContainer>
  );
});

JoinRoom.displayName = 'JoinRoom';
export default JoinRoom;

const JoinForm = tw.form`
  flex
  flex-col
  gap-2
`;

const StatusHint = tw.p`
  mt-2
  text-center
  font-sans
  text-xs
  text-secondary/80
`;
