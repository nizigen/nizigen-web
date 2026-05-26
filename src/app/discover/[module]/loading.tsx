export default function DiscoverModuleLoading() {
  return (
    <div className="grid min-h-[520px] place-items-center pb-8">
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="relative h-16 w-16" aria-hidden="true">
          <span className="absolute inset-0 rounded-full border border-sky-300/30" />
          <span className="absolute inset-2 animate-ping rounded-full bg-sky-300/20" />
          <span className="absolute left-1/2 top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-200 shadow-[0_0_28px_rgba(125,211,252,0.8)]" />
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-sky-200" />
        </div>
        <p className="text-sm font-medium text-slate-300">加载中...</p>
      </div>
    </div>
  );
}
