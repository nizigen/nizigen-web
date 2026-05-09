"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-20 max-w-xl rounded-card border border-red-200 bg-gradient-to-br from-red-50 to-rose-100 p-6 shadow-lg shadow-rose-200/60">
      <h2 className="text-xl font-semibold text-red-700">页面出现错误</h2>
      <p className="mt-2 text-sm text-red-700">{error.message || "未知错误"}</p>
      <button
        type="button"
        onClick={reset}
        className="focus-ring mt-4 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
      >
        重试
      </button>
    </div>
  );
}
