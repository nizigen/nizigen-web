export type NavItem = {
  label: string;
  href: string;
};

export const TOP_LEVEL_NAV: NavItem[] = [
  { label: "首页", href: "/dashboard" },
  { label: "生涯记录", href: "/library/anime" },
  { label: "追番动态", href: "/calendar" },
  { label: "个人名片", href: "/mine" }
];

export const SETTINGS_NAV: NavItem = { label: "设置", href: "/settings" };
