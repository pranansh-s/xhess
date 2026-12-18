export default function RoomLoading() {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center gap-6 p-8 text-center lg:flex-row lg:gap-10 lg:p-20"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3">
        <div className="h-12 w-full max-w-[420px] animate-pulse rounded-lg bg-white/10" />
        <div className="grid aspect-square h-[60vh] max-h-[80vw] w-auto animate-pulse grid-cols-8 grid-rows-8 overflow-hidden rounded-lg border border-white/10 bg-primary/30">
          {Array.from({ length: 64 }).map((_, idx) => {
            const row = Math.floor(idx / 8);
            const col = idx % 8;
            const isDark = (row + col) % 2 !== 0;
            return <div key={idx} className={isDark ? 'bg-primary/50' : 'bg-zinc-200/20'} />;
          })}
        </div>
        <div className="h-12 w-full max-w-[420px] animate-pulse rounded-lg bg-white/10" />
      </div>

      <div className="flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-zinc-900/70 px-8 py-6 text-secondary">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/40 border-t-secondary" />
        <p className="font-serif text-xl">Connecting to room…</p>
        <p className="max-w-[260px] font-sans text-xs opacity-75">
          If the server is waking up on free hosting, this may take a few seconds.
        </p>
      </div>
    </div>
  );
}
