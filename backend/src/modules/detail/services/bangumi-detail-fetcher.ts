// Lightweight Bangumi v0 client used by DetailService to enrich a content item
// with the upstream subject summary + episode list. Kept dependency-free
// so we don't have to wire BangumiAdapter into a different module's DI graph.
//
// All endpoints documented at https://bangumi.github.io/api/

import { fetchWithProxyFallback } from "@/modules/discover/adapters/proxy-fetch";

type BangumiSubject = {
  id: number;
  name?: string;
  name_cn?: string;
  summary?: string | null;
  total_episodes?: number | null;
  eps?: number | null;
};

type BangumiEpisode = {
  id: number;
  type?: number; // 0=正篇 1=OP 2=ED 3=SP …
  name?: string;
  name_cn?: string;
  ep?: number;
  sort?: number;
  airdate?: string;
  duration?: string;
  comment?: number | null;
};

type BangumiEpisodesResponse = {
  data?: BangumiEpisode[];
  total?: number;
};

type BangumiCharacterActor = {
  id?: number;
  name?: string;
  name_cn?: string;
};

type BangumiCharacter = {
  id: number;
  name?: string;
  name_cn?: string;
  images?: { grid?: string; medium?: string; small?: string } | null;
  relation?: string;
  actors?: BangumiCharacterActor[];
};

type BangumiRelatedSubject = {
  id: number;
  name?: string;
  name_cn?: string;
  summary?: string | null;
  date?: string | null;
  images?: {
    large?: string;
    common?: string;
    medium?: string;
    small?: string;
    grid?: string;
  } | null;
  relation?: string;
};

export type DetailEpisodeRow = {
  id: number;
  type: number;
  sort: number;
  title: string;
  airdate: string | null;
  sourceChapterId: string | null;
};

export type DetailCharacterRow = {
  id: number;
  name: string;
  role: string;
  cv: string | null;
  avatarUrl: string | null;
};

export type DetailRelationItemRow = {
  id: number;
  title: string;
  subtitle: string | null;
  releaseDate: string | null;
  coverUrl: string | null;
};

export type DetailRelationGroupRow = {
  relation: string;
  items: DetailRelationItemRow[];
};

export type BangumiSubjectExtract = {
  summary: string | null;
  totalEpisodes: number | null;
  episodes: DetailEpisodeRow[];
  characters: DetailCharacterRow[];
  relations: DetailRelationGroupRow[];
};

export type BangumiDetailCache = {
  fetchedAt: string;
  summary: string | null;
  totalEpisodes: number | null;
  episodes: DetailEpisodeRow[];
  characters: DetailCharacterRow[];
  relations: DetailRelationGroupRow[];
};

function getBangumiBaseUrl(): string {
  return process.env.BANGUMI_API_BASE_URL?.trim() || "https://api.bgm.tv";
}

function getBangumiTimeoutMs(): number {
  const configured = Number.parseInt(process.env.BANGUMI_TIMEOUT_MS ?? "20000", 10);
  return Number.isFinite(configured) && configured > 0 ? Math.max(20000, configured) : 20000;
}

function userAgent(): string {
  return process.env.BANGUMI_USER_AGENT?.trim() || "nizigen-web/1.0";
}

// stripped form: `bangumi-12345` → `12345`. Returns null if input doesn't match.
export function parseBangumiSubjectId(sourceItemId: string | null | undefined): string | null {
  if (!sourceItemId) return null;
  const raw = sourceItemId.startsWith("bangumi-") ? sourceItemId.slice("bangumi-".length) : sourceItemId;
  return /^\d+$/.test(raw) ? raw : null;
}

async function fetchJson<T>(url: string, signal: AbortSignal): Promise<T | null> {
  try {
    const r = await fetchWithProxyFallback(url, {
      method: "GET",
      headers: { accept: "application/json", "user-agent": userAgent() },
      signal
    }, getBangumiTimeoutMs());
    if (!r.ok) return null;
    return (await r.json()) as T;
  } catch {
    return null;
  }
}

function pickCharacterAvatar(images: BangumiCharacter["images"]): string | null {
  if (!images) return null;
  return images.medium || images.grid || images.small || null;
}

function pickSubjectCover(images: BangumiRelatedSubject["images"]): string | null {
  if (!images) return null;
  return images.large || images.common || images.medium || images.grid || images.small || null;
}

function extractCharacterRows(raw: BangumiCharacter[] | null): DetailCharacterRow[] {
  if (!Array.isArray(raw)) return [];
  const mains = raw.filter((c) => (c.relation ?? "").trim() === "主角");
  const pool = mains.length > 0 ? mains : raw;
  return pool.slice(0, 12).map((c) => ({
    id: c.id,
    name: c.name_cn?.trim() || c.name?.trim() || `角色 ${c.id}`,
    role: c.relation?.trim() || "角色",
    cv: c.actors?.[0]?.name_cn?.trim() || c.actors?.[0]?.name?.trim() || null,
    avatarUrl: pickCharacterAvatar(c.images)
  }));
}

function extractRelationGroups(raw: BangumiRelatedSubject[] | null): DetailRelationGroupRow[] {
  if (!Array.isArray(raw)) return [];

  const groups = new Map<string, DetailRelationItemRow[]>();
  for (const entry of raw) {
    if (typeof entry.id !== "number") {
      continue;
    }
    const relation = entry.relation?.trim() || "相关";
    const bucket = groups.get(relation) ?? [];
    bucket.push({
      id: entry.id,
      title: entry.name_cn?.trim() || entry.name?.trim() || `条目 ${entry.id}`,
      subtitle: entry.name_cn && entry.name && entry.name_cn !== entry.name ? entry.name : null,
      releaseDate: entry.date?.trim() || null,
      coverUrl: pickSubjectCover(entry.images)
    });
    groups.set(relation, bucket);
  }

  return Array.from(groups.entries()).map(([relation, items]) => ({
    relation,
    items: items.slice(0, 8)
  }));
}

export function buildBangumiDetailCache(extract: BangumiSubjectExtract, fetchedAt = new Date().toISOString()): BangumiDetailCache {
  return {
    fetchedAt,
    summary: extract.summary,
    totalEpisodes: extract.totalEpisodes,
    episodes: extract.episodes,
    characters: extract.characters,
    relations: extract.relations
  };
}

export function readBangumiDetailCache(metadata: unknown): BangumiDetailCache | null {
  if (!metadata || typeof metadata !== "object") {
    return null;
  }

  const bangumi = (metadata as { bangumi?: unknown }).bangumi;
  if (!bangumi || typeof bangumi !== "object") {
    return null;
  }

  const raw = bangumi as Partial<BangumiDetailCache>;
  if (typeof raw.fetchedAt !== "string") {
    return null;
  }

  return {
    fetchedAt: raw.fetchedAt,
    summary: typeof raw.summary === "string" || raw.summary === null ? raw.summary : null,
    totalEpisodes: typeof raw.totalEpisodes === "number" ? raw.totalEpisodes : null,
    episodes: Array.isArray(raw.episodes) ? raw.episodes : [],
    characters: Array.isArray(raw.characters) ? raw.characters : [],
    relations: Array.isArray(raw.relations) ? raw.relations : []
  };
}

export function isBangumiDetailCacheFresh(fetchedAt: string, maxAgeDays = 7): boolean {
  const parsed = Date.parse(fetchedAt);
  if (!Number.isFinite(parsed)) {
    return false;
  }

  const ageMs = Date.now() - parsed;
  return ageMs >= 0 && ageMs < maxAgeDays * 24 * 60 * 60 * 1000;
}

export async function fetchBangumiCharacters(subjectId: string): Promise<DetailCharacterRow[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), getBangumiTimeoutMs());
  try {
    const base = getBangumiBaseUrl();
    const raw = await fetchJson<BangumiCharacter[]>(`${base}/v0/subjects/${subjectId}/characters`, controller.signal);
    return extractCharacterRows(raw);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchBangumiSubjectExtract(subjectId: string): Promise<BangumiSubjectExtract | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), getBangumiTimeoutMs());

  try {
    const base = getBangumiBaseUrl();
    const [subject, episodes, characters, relations] = await Promise.all([
      fetchJson<BangumiSubject>(`${base}/v0/subjects/${subjectId}`, controller.signal),
      fetchJson<BangumiEpisodesResponse>(`${base}/v0/episodes?subject_id=${subjectId}&type=0&limit=100`, controller.signal),
      fetchJson<BangumiCharacter[]>(`${base}/v0/subjects/${subjectId}/characters`, controller.signal),
      fetchJson<BangumiRelatedSubject[]>(`${base}/v0/subjects/${subjectId}/subjects`, controller.signal)
    ]);

    if (!subject) return null;

    const rows: DetailEpisodeRow[] = (episodes?.data ?? [])
      .filter((e) => typeof e.id === "number")
      .map((e) => ({
        id: e.id,
        type: typeof e.type === "number" ? e.type : 0,
        sort: typeof e.sort === "number" ? e.sort : (e.ep ?? 0),
        title: (e.name_cn?.trim() || e.name?.trim() || `第 ${e.sort ?? e.ep ?? "?"} 话`),
        airdate: e.airdate || null,
        sourceChapterId: null
      }))
      .sort((a, b) => a.sort - b.sort);

    return {
      summary: subject.summary ?? null,
      totalEpisodes: subject.total_episodes ?? subject.eps ?? null,
      episodes: rows,
      characters: extractCharacterRows(characters),
      relations: extractRelationGroups(relations)
    };
  } finally {
    clearTimeout(timer);
  }
}
