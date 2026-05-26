import { NextRequest, NextResponse } from "next/server";

const DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const BANGUMI_REFERERS = ["https://bgm.tv/", "https://bangumi.tv/"];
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

function safeUrl(input: string | null): URL | null {
  if (!input) {
    return null;
  }
  try {
    const parsed = new URL(input);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function contentTypeFromHeader(value: string | null): string {
  if (!value) {
    return "application/octet-stream";
  }
  return value.split(";")[0]?.trim() || "application/octet-stream";
}

function placeholderSvg(text: string): string {
  const safeText = text.slice(0, 48).replace(/[<>&\"]/g, "");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960">`,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="#121a2a"/><stop offset="100%" stop-color="#050914"/>`,
    `</linearGradient></defs>`,
    `<rect width="720" height="960" fill="url(#g)"/>`,
    `<text x="50%" y="46%" dominant-baseline="middle" text-anchor="middle" fill="#94a3b8" font-size="34" font-family="sans-serif">No Image</text>`,
    `<text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#64748b" font-size="20" font-family="sans-serif">${safeText}</text>`,
    `</svg>`
  ].join("");
}

function isAllowedHost(hostname: string): boolean {
  const configured = process.env.NEXT_PUBLIC_IMAGE_PROXY_HOSTS?.trim();
  const hosts = configured
    ? configured.split(",").map((entry) => entry.trim()).filter(Boolean)
    : DEFAULT_ALLOWED_HOSTS;
  return hosts.includes(hostname);
}

function isImageContentType(value: string | null): boolean {
  if (!value) {
    return false;
  }
  return value.startsWith("image/") || value === "application/octet-stream";
}

function getBangumiSubjectImageFallback(target: URL): URL | null {
  if (target.hostname !== "lain.bgm.tv") {
    return null;
  }
  const match = target.pathname.match(/\/pic\/cover\/[a-z]\/[0-9a-f]{2}\/[0-9a-f]{2}\/(\d+)_/i);
  if (!match?.[1]) {
    return null;
  }
  return new URL(`https://api.bgm.tv/v0/subjects/${match[1]}/image?type=large`);
}

async function fetchImage(target: URL, referer: string | null) {
  return fetch(target.toString(), {
    headers: {
      accept: "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
      ...(referer ? { referer } : {}),
      "user-agent": DEFAULT_UA
    },
    cache: "no-store",
    redirect: "follow"
  });
}

function getReferers(target: URL, origin: string): Array<string | null> {
  if (target.hostname.endsWith("bgm.tv")) {
    return [...BANGUMI_REFERERS, `${origin}/`, null];
  }

  const sourceReferers: Record<string, string> = {
    "cdn1.comicknew.pictures": "https://comick.art/",
    "static-tw.baozimh.com": "https://tw.baozimh.com/",
    "as-rsa1-usla.baozicdn.com": "https://tw.baozimh.com/",
    "ascn-a3.bzcdn.net": "https://cn.baozimh.com/",
    "asgb-a3.bzcdn.net": "https://www.baozimh.com/",
    "s1.baozicdn.com": "https://www.baozimh.com/",
    "www.yamibo.com": "https://www.yamibo.com/",
    "mobileapp.comic-walker.com": "https://comic-walker.com/",
    "api.copy-manga.com": "https://www.copy20.com/",
    "api.copy2000.online": "https://www.copy20.com/",
    "komiic.com": "https://komiic.com/",
    "h-comic.link": "https://h-comic.com/",
    "a.hitomi.la": "https://hitomi.la/",
    "atn.hitomi.la": "https://hitomi.la/",
    "www.manhuagui.com": "https://www.manhuagui.com/",
    "cf.mhgui.com": "https://www.manhuagui.com/",
    "us.hamreus.com": "https://www.manhuagui.com/",
    "www.manhuaren.com": "https://www.manhuaren.com/",
    "tu.mhttu.cc": "https://www.mhtmh.org/",
    "i3.nhentai.net": "https://nhentai.net/",
    "t3.nhentai.net": "https://nhentai.net/",
    "picaapi.picacomic.com": "https://manhuabika.com/",
    "shonenjumpplus.com": "https://shonenjumpplus.com/",
    "www.ykmh.net": "https://www.ykmh.net/",
    "m.ykmh.net": "https://m.ykmh.net/"
  };
  const referer = sourceReferers[target.hostname];
  return referer ? [referer, `${origin}/`, null] : [`${origin}/`, null];
}

export async function GET(request: NextRequest) {
  const target = safeUrl(request.nextUrl.searchParams.get("url"));
  if (!target || !isAllowedHost(target.hostname)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const referers = getReferers(target, request.nextUrl.origin);
  const bangumiFallback = getBangumiSubjectImageFallback(target);
  const candidates = [
    target,
    ...(target.protocol === "http:" ? [new URL(target.toString().replace(/^http:/, "https:"))] : []),
    ...(bangumiFallback ? [bangumiFallback] : [])
  ];

  let response: Response | null = null;
  for (const candidate of candidates) {
    for (const referer of referers) {
      try {
        const nextResponse = await fetchImage(candidate, referer);
        if (nextResponse.ok) {
          response = nextResponse;
          break;
        }
      } catch {
        continue;
      }
    }
    if (response) {
      break;
    }
  }

  if (!response || !response.ok) {
    return new NextResponse(placeholderSvg(target.pathname.split("/").pop() ?? "image"), {
      status: 200,
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "cache-control": "no-store"
      }
    });
  }

  const contentType = contentTypeFromHeader(response.headers.get("content-type"));
  if (!isImageContentType(contentType)) {
    return new NextResponse(placeholderSvg(target.pathname.split("/").pop() ?? "image"), {
      status: 200,
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "cache-control": "no-store"
      }
    });
  }

  const bytes = await response.arrayBuffer();
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "content-type": contentType,
      "cache-control": "public, max-age=86400, stale-while-revalidate=604800"
    }
  });
}
