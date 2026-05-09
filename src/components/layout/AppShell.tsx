import Link from "next/link";
import { ReactNode } from "react";
import { TOP_LEVEL_NAV } from "@/config/nav";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-shellBg text-ink">
      <div className="mx-auto flex w-full max-w-[1280px] gap-6 px-4 py-4 md:px-6 lg:px-8">
        <aside className="hidden w-56 shrink-0 rounded-card bg-cardBg p-4 shadow-card lg:block">
          <h1 className="mb-4 text-lg font-semibold">Nizigen</h1>
          <nav className="space-y-2">
            {TOP_LEVEL_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="focus-ring block rounded-lg px-3 py-2 text-sm hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className="min-h-[80vh] flex-1 rounded-card bg-cardBg p-4 shadow-card md:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
