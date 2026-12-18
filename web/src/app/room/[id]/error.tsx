'use client';

import Button from '@/components/common/Button';

interface RoomErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function RoomError({ reset }: RoomErrorProps) {
  return (
    <div className="flex h-full w-full items-center justify-center p-6">
      <div className="flex w-[90vw] max-w-[400px] flex-col gap-5 rounded-xl border border-tertiary bg-primary p-10 text-center font-serif text-secondary shadow-2xl">
        <h2 className="text-3xl font-bold">Could not load room</h2>
        <p className="font-sans text-sm opacity-85">
          The server may be waking up or unreachable right now. Please try again in a moment.
        </p>
        <div className="mt-2 flex flex-col gap-4">
          <Button themeColor="green" onClick={reset}>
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
