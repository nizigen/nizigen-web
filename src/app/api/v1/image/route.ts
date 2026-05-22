import { NextRequest, NextResponse } from "next/server";

const DEFAULT_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";
const BANGUMI_REFERERS = ["https://bgm.tv/", "https://bangumi.tv/"];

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
    : ["lain.bgm.tv", "api.bgm.tv", "img.anitabi.cn", "s4.anilist.co", "img.anilist.co", "images.unsplash.com", "placehold.co", "i1.wp.com", "i2.wp.com"];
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

export async function GET(request: NextRequest) {
  const target = safeUrl(request.nextUrl.searchParams.get("url"));
  if (!target || !isAllowedHost(target.hostname)) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const referers = target.hostname.endsWith("bgm.tv")
    ? [...BANGUMI_REFERERS, `${request.nextUrl.origin}/`, null]
    : [`${request.nextUrl.origin}/`, null];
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
