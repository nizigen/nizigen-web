export type NavItem = {
  label: string;
  href: string;
};

export const TOP_LEVEL_NAV: NavItem[] = [
  { label: "首页", href: "/dashboard" },
  { label: "内容库", href: "/library" },
  { label: "发现", href: "/discover" },
  { label: "日历", href: "/calendar" },
  { label: "朋友圈", href: "/circle" },
  { label: "相册", href: "/album" },
  { label: "我的", href: "/mine" },
  { label: "设置", href: "/settings" }
];
