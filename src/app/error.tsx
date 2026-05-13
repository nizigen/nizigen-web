"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="surface-base mx-auto mt-20 max-w-xl rounded-[28px] border border-rose-400/20 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.35)]">
      <p className="text-[11px] uppercase tracking-[0.22em] text-rose-300">发生了一点问题</p>
      <h2 className="mt-2 text-xl font-semibold text-white">这一页暂时没能打开</h2>
      <p className="mt-2 text-sm leading-7 text-slate-300">{error.message || "请稍后再试，或者重新回到上一条主路径。"}</p>
      <button
        type="button"
        onClick={reset}
        className="focus-ring btn-secondary mt-5 px-4 py-2 text-sm"
      >
        重新加载这一页
      </button>
    </div>
  );
}
