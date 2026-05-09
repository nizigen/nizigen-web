import Link from "next/link";

export default function NotFound() {
  return (
    <div className="surface-base mx-auto mt-20 max-w-xl rounded-card p-6">
      <h1 className="text-xl font-semibold">页面不存在</h1>
      <p className="mt-2 text-sm text-slate-600">请检查地址或返回首页。</p>
      <Link href="/dashboard" className="focus-ring btn-secondary mt-4 inline-block px-3 py-2 text-sm">
        返回首页
      </Link>
    </div>
  );
}
