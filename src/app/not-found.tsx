import Link from "next/link";

export default function NotFound() {
  return (
    <div className="surface-base mx-auto mt-20 max-w-xl rounded-[28px] p-6 md:p-7">
      <p className="text-[11px] uppercase tracking-[0.22em] text-slate-400">没有找到这条路径</p>
      <h1 className="mt-2 text-xl font-semibold text-white">这页可能已经失效，或者还没有对外开放</h1>
      <p className="mt-2 text-sm leading-7 text-slate-300">可以回到首页继续看最近更新，或者去内容库、发现页重新进入。</p>
      <Link href="/dashboard" className="focus-ring btn-secondary mt-5 inline-block px-4 py-2 text-sm">
        回到首页
      </Link>
    </div>
  );
}
