import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@/styles/globals.css";
import "@fontsource/noto-sans-sc/400.css";
import "@fontsource/noto-sans-sc/500.css";
import "@fontsource/noto-sans-sc/700.css";
import { AppShell } from "@/components/layout/AppShell";

export const metadata: Metadata = {
  title: "Nizigen Rebuild",
  description: "Web MVP",
  icons: {
    icon: "/icon.svg",
    shortcut: "/icon.svg",
    apple: "/icon.svg"
  }
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
