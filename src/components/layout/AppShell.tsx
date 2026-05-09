import Link from "next/link";
import { ReactNode } from "react";
import { TOP_LEVEL_NAV } from "@/config/nav";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen px-3 py-3 text-ink md:px-6 md:py-5">
      <div className="mx-auto grid w-full max-w-[1800px] grid-cols-1 overflow-hidden rounded-[18px] border border-white/10 bg-[#0a0d14]/75 shadow-[0_30px_80px_rgba(0,0,0,0.45)] lg:grid-cols-[250px_1fr]">
        <aside className="border-b border-white/10 bg-white/[0.02] p-4 lg:border-b-0 lg:border-r">
          <h1 className="text-lg font-bold tracking-wide">
            <span className="text-gradient">Nizigen</span>
          </h1>
          <p className="mb-4 mt-1 text-[10px] uppercase tracking-[0.22em] text-slate-400">workspace</p>
          <nav className="grid gap-1.5">
            {TOP_LEVEL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="focus-ring rounded-[10px] px-3 py-2 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">
          <main className="min-h-[82vh] px-4 py-4 lg:px-6 lg:py-6">{children}</main>
        </div>
      </div>
    </div>
  );
}
