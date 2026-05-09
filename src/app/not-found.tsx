import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto mt-20 max-w-xl rounded-card border border-slate-200 bg-white p-6">
      <h1 className="text-xl font-semibold">页面不存在</h1>
      <p className="mt-2 text-sm text-slate-600">请检查地址或返回首页。</p>
      <Link href="/dashboard" className="focus-ring mt-4 inline-block rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-100">
        返回首页
      </Link>
    </div>
  );
}
