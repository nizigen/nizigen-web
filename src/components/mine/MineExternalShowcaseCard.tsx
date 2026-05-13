"use client";

import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

export function MineExternalShowcaseCard({ title, url, note }: { title: string; url: string; note: string }) {
  useMineSectionStateReporter("external", "idle");

  return (
    <section className="surface-base rounded-[30px] p-5 md:p-6">
      <div className="max-w-xl">
        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">补充资料</p>
        <h3 className="mt-2 text-xl font-semibold text-white">外部展示链接</h3>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-4 block rounded-2xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-white/20"
      >
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs text-slate-500">{note}</p>
      </a>
    </section>
  );
}
