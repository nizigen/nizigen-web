"use client";

import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

export function MinePersonaSection({ tags }: { tags: string[] }) {
  useMineSectionStateReporter("persona", "idle");

  return (
    <section className="surface-base rounded-card p-4">
      <h3 className="text-sm font-semibold text-slate-300">Persona Highlights</h3>
      <div className="mt-2 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <span key={tag} className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">
            {tag}
          </span>
        ))}
      </div>
    </section>
  );
}
