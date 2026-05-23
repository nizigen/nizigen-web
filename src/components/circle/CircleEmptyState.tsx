import Link from "next/link";

export function CircleEmptyState() {
  return (
    <section className="px-4 py-20 text-center md:px-6">
      <div className="mx-auto max-w-sm space-y-3">
        <p className="text-sm text-slate-300">当前还没有动态哦</p>
      </div>
    </section>
  );
}
