export const DEFAULT_APP_ICON_URL = "/icon.png";

type AppIconProps = {
  alt?: string;
  className?: string;
  size?: number;
};

export function AppIcon({ alt = "默认头像", className = "h-full w-full object-cover", size }: AppIconProps) {
  const style = typeof size === "number" ? { width: size, height: size } : undefined;
  return <img src={DEFAULT_APP_ICON_URL} alt={alt} className={className} style={style} />;
}
