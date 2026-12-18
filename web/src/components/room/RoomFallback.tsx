'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import Button from '@/components/common/Button';

interface RoomFallbackProps {
  message: string;
}

export default function RoomFallback({ message }: RoomFallbackProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [retrying, setRetrying] = useState(false);

  const handleRetry = () => {
    setRetrying(true);
    startTransition(() => {
      router.refresh();
    });
    setTimeout(() => setRetrying(false), 4000);
  };

  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <div className="flex w-[90vw] max-w-[400px] flex-col gap-5 rounded-xl border border-tertiary bg-primary p-10 text-center font-serif text-secondary shadow-2xl">
        <h2 className="text-3xl font-sans">Unable To Join Room</h2>
        <p className="opacity-85 text-red-400">{message}</p>
        <div className="mt-2 flex flex-col gap-4">
          <Button themeColor="green" onClick={handleRetry} isLoading={isPending || retrying}>
            retry
          </Button>
          <Button themeColor="blue" link="/">
            back to lobby
          </Button>
        </div>
      </div>
    </div>
  );
}
