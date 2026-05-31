const DEFAULT_ALLOWED_HOSTS = [
  "lain.bgm.tv",
  "api.bgm.tv",
  "img.anitabi.cn",
  "s4.anilist.co",
  "img.anilist.co",
  "mangadex.org",
  "uploads.mangadex.org",
  "cdn1.comicknew.pictures",
  "comick.art",
  "static-tw.baozimh.com",
  "as-rsa1-usla.baozicdn.com",
  "ascn-a3.bzcdn.net",
  "asgb-a3.bzcdn.net",
  "s1.baozicdn.com",
  "www.yamibo.com",
  "api.creative-comic.tw",
  "storage.googleapis.com",
  "mobileapp.comic-walker.com",
  "www.copy20.com",
  "api.copy-manga.com",
  "api.copy2000.online",
  "komiic.com",
  "h-comic.link",
  "hitomi.la",
  "a.hitomi.la",
  "atn.hitomi.la",
  "cdn-msp.jmapinodeudzn.net",
  "www.ikmmh.com",
  "www.manhuagui.com",
  "cf.mhgui.com",
  "us.hamreus.com",
  "www.manhuaren.com",
  "www.mhtmh.org",
  "tu.mhttu.cc",
  "gmh1234.wszwhg.net",
  "www.mxshm.top",
  "www.jjmhw1.top",
  "www.jjmh.top",
  "www.jjmh.cc",
  "www.wzd1.cc",
  "www.wzdhm1.cc",
  "www.ikanwzd.cc",
  "nhentai.net",
  "i3.nhentai.net",
  "t3.nhentai.net",
  "picaapi.picacomic.com",
  "shonenjumpplus.com",
  "www.ykmh.net",
  "m.ykmh.net",
  "v4api.zaimanhua.com",
  "i.zaimanhua.com",
  "images.unsplash.com",
  "placehold.co",
  "i1.wp.com",
  "i2.wp.com"
];

const DIRECT_IMAGE_HOSTS = new Set(["lain.bgm.tv"]);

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
    if (DIRECT_IMAGE_HOSTS.has(parsed.hostname)) {
      return false;
    }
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
