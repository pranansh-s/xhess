export default function RootLoading() {
  return (
    <div
      className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-[#061519] text-secondary"
      role="status"
      aria-live="polite"
    >
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary/30 border-t-secondary" />
      <p className="font-serif text-lg tracking-wide opacity-80">Loading Xhess…</p>
    </div>
  );
}
