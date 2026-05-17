"use client";
import { DEFAULT_APP_ICON_URL } from "@/components/ui/AppIcon";

type CircleIdentityAvatarProps = {
  displayName: string;
  avatarUrl?: string | null;
  size?: "md" | "lg";
};

const sizeClassMap = {
  md: "h-12 w-12 rounded-[18px] text-sm",
  lg: "h-20 w-20 rounded-[26px] text-lg"
} as const;

export function CircleIdentityAvatar({ displayName, avatarUrl, size = "md" }: CircleIdentityAvatarProps) {
  const label = displayName.trim() || "我";
  const resolvedAvatarUrl = avatarUrl || DEFAULT_APP_ICON_URL;

  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-blue-400/70 via-indigo-400/65 to-cyan-300/70 font-semibold text-white shadow-[0_10px_24px_rgba(19,48,108,0.32)] ${sizeClassMap[size]}`}
    >
      <img src={resolvedAvatarUrl} alt={`${label} 的头像`} className="h-full w-full object-cover" />
    </div>
  );
}
