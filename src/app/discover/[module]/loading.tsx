function SkeletonCard() {
  return (
    <div className="overflow-hidden rounded-[28px] bg-[#09101d]" aria-hidden="true">
      <div className="aspect-[3/4] animate-pulse bg-slate-800/70" />
      <div className="space-y-2 p-3.5">
        <div className="h-4 animate-pulse rounded bg-slate-800/70" />
        <div className="h-3 w-2/3 animate-pulse rounded bg-slate-800/70" />
        <div className="h-3 animate-pulse rounded bg-slate-800/70" />
      </div>
    </div>
  );
}

export default function DiscoverModuleLoading() {
  return (
    <div className="space-y-6 pb-8" aria-hidden="true">
      <section className="bg-[#09101d]/96">
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <div className="h-4 w-24 animate-pulse rounded bg-slate-800/70" />
              <div className="h-10 w-44 animate-pulse rounded-xl bg-slate-800/70" />
              <div className="h-4 w-72 max-w-full animate-pulse rounded bg-slate-800/70" />
            </div>
            <div className="h-16 w-32 animate-pulse rounded-full bg-slate-800/70" />
          </div>
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-8 w-16 shrink-0 animate-pulse rounded-full bg-slate-800/70" />
            ))}
          </div>
          <div className="h-12 animate-pulse rounded-full bg-slate-800/70" />
          <div className="space-y-2 border-t border-white/8 pt-4">
            <div className="h-8 animate-pulse rounded-full bg-slate-800/70" />
            <div className="h-8 w-3/4 animate-pulse rounded-full bg-slate-800/70" />
          </div>
        </div>
      </section>

      <div className="flex items-end justify-between px-1">
        <div className="h-8 w-44 animate-pulse rounded-lg bg-slate-800/70" />
        <div className="h-5 w-16 animate-pulse rounded bg-slate-800/70" />
      </div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
        {Array.from({ length: 12 }, (_, index) => (
          <SkeletonCard key={index} />
        ))}
      </section>
    </div>
  );
}
