import { NextRequest, NextResponse } from "next/server";

type SearchKind = "character" | "work";

type BangumiCharacterHit = {
  id: number;
  name?: string;
  images?: {
    medium?: string;
    large?: string;
    grid?: string;
    small?: string;
  };
  infobox?: Array<{ key?: string; value?: unknown }>;
};

type BangumiSubjectHit = {
  id: number;
  name?: string;
  name_cn?: string;
  images?: {
    medium?: string;
    large?: string;
    grid?: string;
    small?: string;
  };
  date?: string;
};

function getBaseUrl() {
  return process.env.BANGUMI_BASE_URL?.trim() || "https://api.bgm.tv";
}

function decodeLatin1AsUtf8(value: string): string {
  try {
    if (!/[\u00c3\u00c2\u00e3]/.test(value)) {
      return value;
    }
    const bytes = Uint8Array.from(value, (char) => char.charCodeAt(0));
    return new TextDecoder("utf-8").decode(bytes);
  } catch {
    return value;
  }
}

function getText(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return decodeLatin1AsUtf8(value.trim());
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      const next = getText(item);
      if (next) {
        return next;
      }
    }
  }
  if (value && typeof value === "object" && "v" in value) {
    return getText((value as { v?: unknown }).v);
  }
  return null;
}

function extractCharacterSeries(hit: BangumiCharacterHit): string {
  const infobox = Array.isArray(hit.infobox) ? hit.infobox : [];
  const target = infobox.find((entry) => {
    const key = typeof entry?.key === "string" ? entry.key : "";
    return key.includes("作品") || key.includes("出处") || key.includes("登场");
  });
  return getText(target?.value) || "Bangumi 人物";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawKind = searchParams.get("kind");
  const query = searchParams.get("q")?.trim();
  const kind: SearchKind = rawKind === "character" ? "character" : "work";

  if (!query) {
    return NextResponse.json({ items: [] });
  }

  try {
    if (kind === "character") {
      const response = await fetch(`${getBaseUrl()}/v0/search/characters`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "user-agent": "nizigen-web"
        },
        body: JSON.stringify({ keyword: query })
      });

      if (!response.ok) {
        return NextResponse.json({ items: [] }, { status: 200 });
      }

      const payload = (await response.json()) as { data?: BangumiCharacterHit[] };
      const items = (payload.data ?? []).slice(0, 24).map((hit, index) => ({
        id: `bangumi-character-${hit.id}`,
        name: (hit.name ? decodeLatin1AsUtf8(hit.name.trim()) : "") || `角色 ${index + 1}`,
        subtitle: extractCharacterSeries(hit),
        imageUrl: hit.images?.medium || hit.images?.large || hit.images?.grid || hit.images?.small || null
      }));

      return NextResponse.json({ items });
    }

    const response = await fetch(`${getBaseUrl()}/v0/search/subjects`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "user-agent": "nizigen-web"
      },
      body: JSON.stringify({
        keyword: query,
        sort: "rank"
      })
    });

    if (!response.ok) {
      return NextResponse.json({ items: [] }, { status: 200 });
    }

    const payload = (await response.json()) as { data?: BangumiSubjectHit[] };
    const items = (payload.data ?? []).slice(0, 24).map((hit, index) => ({
      id: `bangumi-subject-${hit.id}`,
      name:
        (hit.name_cn ? decodeLatin1AsUtf8(hit.name_cn.trim()) : "") ||
        (hit.name ? decodeLatin1AsUtf8(hit.name.trim()) : "") ||
        `作品 ${index + 1}`,
      subtitle: hit.date?.trim() || "Bangumi 条目",
      imageUrl: hit.images?.medium || hit.images?.large || hit.images?.grid || hit.images?.small || null
    }));

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] }, { status: 200 });
  }
}
