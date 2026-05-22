const DEFAULT_ALLOWED_HOSTS = [
  "lain.bgm.tv",
  "api.bgm.tv",
  "img.anitabi.cn",
  "s4.anilist.co",
  "img.anilist.co",
  "images.unsplash.com",
  "placehold.co",
  "i1.wp.com",
  "i2.wp.com"
];

function getAllowedHosts(): Set<string> {
  const configured = process.env.NEXT_PUBLIC_IMAGE_PROXY_HOSTS?.trim();
  const hosts = configured ? configured.split(",").map((entry) => entry.trim()).filter(Boolean) : DEFAULT_ALLOWED_HOSTS;
  return new Set(hosts);
}

export function shouldProxyImageUrl(url?: string | null): boolean {
  if (!url) {
    return false;
  }
  if (url.startsWith("/")) {
    return false;
  }
  try {
    const parsed = new URL(url);
    return getAllowedHosts().has(parsed.hostname);
  } catch {
    return false;
  }
}

export function buildImageProxyUrl(url?: string | null): string | undefined {
  if (!shouldProxyImageUrl(url)) {
    return url ?? undefined;
  }
  return `/api/v1/image?url=${encodeURIComponent(url as string)}`;
}
