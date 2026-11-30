export function OrderTrackingSkeleton() {
  return (
    <div className="mx-auto max-w-2xl space-y-5" aria-busy="true" aria-label="Loading order details">
      <div className="rounded-2xl border border-line bg-card p-6 text-center shadow-sm">
        <div className="mx-auto h-4 w-32 animate-pulse rounded bg-soft" />
        <div className="mx-auto mt-4 h-16 w-40 animate-pulse rounded-2xl bg-soft" />
        <div className="mx-auto mt-3 h-4 w-36 animate-pulse rounded bg-soft" />
      </div>

      <div className="rounded-2xl border border-line bg-card p-5 shadow-sm">
        <div className="grid grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((step) => (
            <div key={step} className="flex flex-col items-center gap-2">
              <div className="h-9 w-9 animate-pulse rounded-full bg-soft" />
              <div className="h-3 w-14 animate-pulse rounded bg-soft" />
            </div>
          ))}
        </div>
        <div className="mt-5 h-12 w-full animate-pulse rounded-xl bg-soft" />
      </div>

      <div className="rounded-2xl border border-line bg-card p-5 shadow-sm">
        <div className="h-5 w-32 animate-pulse rounded bg-soft" />
        <div className="mt-4 space-y-3">
          <div className="h-10 w-full animate-pulse rounded-xl bg-soft" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-soft" />
        </div>
        <div className="mt-4 h-6 w-full animate-pulse rounded bg-soft" />
      </div>
    </div>
  );
}
