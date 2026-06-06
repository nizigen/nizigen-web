import { ReactNode } from "react";
import { SETTINGS_NAV, TOP_LEVEL_NAV } from "@/config/nav";
import { AppNavLink, SettingsNavLink } from "@/components/layout/AppNavLink";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen px-3 py-3 text-ink md:px-6 md:py-5">
      <div className="app-shell-surface mx-auto grid w-full max-w-[1800px] grid-cols-1 overflow-hidden rounded-[18px] border border-white/10 shadow-[0_30px_80px_rgba(0,0,0,0.45)] lg:grid-cols-[250px_1fr]">
        <aside className="app-sidebar-surface hidden min-h-[calc(100vh-2.5rem)] flex-col border-b border-white/10 p-4 lg:flex lg:border-b-0 lg:border-r">
          <div>
            <h1 className="text-lg font-bold tracking-wide">
              <span className="text-gradient">Nizigen</span>
            </h1>
            <p className="mb-1 mt-1 text-[10px] uppercase tracking-[0.22em] text-slate-400">我的记录空间</p>
            <p className="mb-4 text-xs text-slate-500">把想看、在看、看过和这一刻的感想放在一起。</p>
            <nav className="grid gap-1.5" aria-label="主导航">
              {TOP_LEVEL_NAV.map((item) => (
                <AppNavLink key={item.href} item={item} variant="desktop" />
              ))}
            </nav>
          </div>
          <SettingsNavLink item={SETTINGS_NAV}>
            <SettingsIcon />
          </SettingsNavLink>
        </aside>
        <div className="min-w-0">
          <main className="min-h-[82vh] px-4 py-4 pb-28 lg:px-6 lg:py-6 lg:pb-6">{children}</main>
        </div>
      </div>

      <nav className="mobile-nav-surface fixed inset-x-3 bottom-3 z-30 rounded-2xl border border-white/10 px-2 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.45)] backdrop-blur-md lg:hidden">
        <div className="grid grid-cols-4 gap-1">
          {TOP_LEVEL_NAV.map((item) => (
            <AppNavLink key={item.href} item={item} variant="mobile" />
          ))}
        </div>
      </nav>
    </div>
  );
}

function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[18px] w-[18px]">
      <path
        d="M9.6 4.4 10 2.8h4l.4 1.6 1.1.45 1.45-.82 2.8 2.8-.82 1.45.45 1.1 1.6.4v4l-1.6.4-.45 1.1.82 1.45-2.8 2.8-1.45-.82-1.1.45-.4 1.6h-4l-.4-1.6-1.1-.45-1.45.82-2.8-2.8.82-1.45-.45-1.1-1.6-.4v-4l1.6-.4.45-1.1-.82-1.45 2.8-2.8 1.45.82 1.1-.45Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
