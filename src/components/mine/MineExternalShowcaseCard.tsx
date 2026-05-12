"use client";

import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

export function MineExternalShowcaseCard({ title, url, note }: { title: string; url: string; note: string }) {
  useMineSectionStateReporter("external", "idle");

  return (
    <section className="surface-base rounded-card p-4">
      <h3 className="text-sm font-semibold text-slate-300">External Showcase</h3>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-2 block rounded-lg border border-white/10 p-3 transition hover:border-white/20"
      >
        <p className="text-sm font-medium">{title}</p>
        <p className="mt-1 text-xs text-slate-500">{note}</p>
      </a>
    </section>
  );
}
