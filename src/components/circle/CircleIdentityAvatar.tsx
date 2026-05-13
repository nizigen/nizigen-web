"use client";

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
  const fallback = label.charAt(0).toUpperCase() || "我";
  const resolvedAvatarUrl = avatarUrl || "/icon.svg";

  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden bg-gradient-to-br from-blue-400/70 via-indigo-400/65 to-cyan-300/70 font-semibold text-white shadow-[0_10px_24px_rgba(19,48,108,0.32)] ${sizeClassMap[size]}`}
    >
      {resolvedAvatarUrl ? <img src={resolvedAvatarUrl} alt={`${label} 的头像`} className="h-full w-full object-cover" /> : fallback}
    </div>
  );
}
