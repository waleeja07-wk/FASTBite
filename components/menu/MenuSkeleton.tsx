export function MenuSkeleton() {
  return (
    <div
      aria-label="Loading menu"
      className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: 8 }).map((_, index) => (
        <div
          key={index}
          className="animate-pulse rounded-2xl border border-line bg-card p-3 sm:p-4"
        >
          <div className="aspect-[4/3] w-full rounded-xl bg-soft/60" />
          <div className="mt-3 h-5 w-24 rounded-full bg-soft/70" />
          <div className="mt-2 h-5 w-3/4 rounded-lg bg-soft/50" />
          <div className="mt-1.5 h-4 w-1/2 rounded-lg bg-soft/40" />
          <div className="mt-4 h-11 w-full rounded-xl bg-soft/60" />
        </div>
      ))}
    </div>
  );
}
