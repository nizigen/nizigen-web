import Link from "next/link";
import { ReactNode } from "react";
import { TOP_LEVEL_NAV } from "@/config/nav";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen px-3 py-3 text-ink md:px-6 md:py-5">
      <div className="app-shell-surface mx-auto grid w-full max-w-[1800px] grid-cols-1 overflow-hidden rounded-[18px] border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.45)] lg:grid-cols-[250px_1fr]">
        <aside className="app-sidebar-surface hidden border-b border-white/10 p-4 lg:block lg:border-b-0 lg:border-r">
          <h1 className="text-lg font-bold tracking-wide">
            <span className="text-gradient">Nizigen</span>
          </h1>
          <p className="mb-1 mt-1 text-[10px] uppercase tracking-[0.22em] text-slate-400">我的记录空间</p>
          <p className="mb-4 text-xs text-slate-500">把想看、在看、看过和这一刻的感想放在一起。</p>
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
          <main className="min-h-[82vh] px-4 py-4 pb-28 lg:px-6 lg:py-6 lg:pb-6">{children}</main>
        </div>
      </div>

      <nav className="mobile-nav-surface fixed inset-x-3 bottom-3 z-30 rounded-2xl border border-white/10 px-2 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-4 gap-1">
          {[
            TOP_LEVEL_NAV[0], // dashboard
            TOP_LEVEL_NAV[3], // calendar
            TOP_LEVEL_NAV[2], // discover
            TOP_LEVEL_NAV[6] // mine
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="focus-ring rounded-xl px-2 py-2 text-center text-xs text-slate-200 transition hover:bg-white/10"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
