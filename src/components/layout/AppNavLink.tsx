"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { NavItem } from "@/config/nav";

type AppNavLinkProps = {
  item: NavItem;
  variant: "desktop" | "mobile";
};

type SettingsNavLinkProps = {
  item: NavItem;
  children: ReactNode;
};

function isMainNavActive(pathname: string, href: string) {
  if (href === "/library/anime") {
    return pathname === "/library" || pathname.startsWith("/library") || pathname.startsWith("/discover");
  }
  if (href === "/mine") {
    return pathname.startsWith("/mine") || pathname.startsWith("/album") || pathname.startsWith("/circle") || pathname.startsWith("/share");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppNavLink({ item, variant }: AppNavLinkProps) {
  const pathname = usePathname();
  const active = isMainNavActive(pathname, item.href);
  const activeClass =
    variant === "desktop"
      ? "bg-white/[0.08] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]"
      : "bg-white/[0.12] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]";
  const baseClass =
    variant === "desktop"
      ? "focus-ring rounded-[10px] px-3 py-2 text-sm text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
      : "focus-ring rounded-xl px-2 py-2 text-center text-xs text-slate-200 transition hover:bg-white/10";

  return (
    <Link href={item.href} aria-current={active ? "page" : undefined} className={`${baseClass} ${active ? activeClass : ""}`}>
      {item.label}
    </Link>
  );
}

export function SettingsNavLink({ item, children }: SettingsNavLinkProps) {
  const pathname = usePathname();
  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      aria-label={item.label}
      title={item.label}
      className={`focus-ring mt-auto grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.035] text-slate-300 transition hover:bg-white/[0.07] hover:text-white ${
        active ? "bg-white/[0.1] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]" : ""
      }`}
    >
      {children}
    </Link>
  );
}
