import Link from "next/link";

type LibraryFilterLink = {
  href: string;
  label: string;
  active: boolean;
};

type Props = {
  stateLinks: LibraryFilterLink[];
  sortLinks: LibraryFilterLink[];
  scoreLink: LibraryFilterLink;
  clearHref?: string;
  activeSummary: string;
};

function FilterPill({ href, label, active, tone = "default" }: LibraryFilterLink & { tone?: "default" | "score" }) {
  const activeClass = tone === "score" ? "bg-amber-300 text-slate-950" : "bg-white text-slate-950";
  return (
    <Link
      href={href}
      className={`focus-ring inline-flex min-h-9 items-center rounded-full px-3 text-xs transition ${
        active ? activeClass : "bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]"
      }`}
    >
      {label}
    </Link>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-slate-500">{label}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function FilterContent({ stateLinks, sortLinks, scoreLink, clearHref }: Omit<Props, "activeSummary">) {
  return (
    <>
      <FilterGroup label="状态">
        {stateLinks.map((link) => (
          <FilterPill key={link.label} {...link} />
        ))}
      </FilterGroup>
      <FilterGroup label="排序">
        {sortLinks.map((link) => (
          <FilterPill key={link.label} {...link} />
        ))}
        <FilterPill {...scoreLink} tone="score" />
        {clearHref ? (
          <Link href={clearHref} className="focus-ring inline-flex min-h-9 items-center rounded-full px-3 text-xs text-slate-400 hover:bg-white/[0.06]">
            清空筛选
          </Link>
        ) : null}
      </FilterGroup>
    </>
  );
}

export function LibraryFilterControls({ stateLinks, sortLinks, scoreLink, clearHref, activeSummary }: Props) {
  return (
    <>
      <details className="rounded-2xl bg-white/[0.04] sm:hidden">
        <summary className="focus-ring flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-3 text-sm text-slate-100">
          <span>筛选与排序</span>
          <span className="min-w-0 truncate text-xs text-slate-500">{activeSummary}</span>
        </summary>
        <div className="space-y-4 border-t border-white/8 px-3 py-4">
          <FilterContent stateLinks={stateLinks} sortLinks={sortLinks} scoreLink={scoreLink} clearHref={clearHref} />
        </div>
      </details>

      <div className="hidden space-y-4 border-t border-white/8 pt-4 sm:block">
        <FilterContent stateLinks={stateLinks} sortLinks={sortLinks} scoreLink={scoreLink} clearHref={clearHref} />
      </div>
    </>
  );
}
