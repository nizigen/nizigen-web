const BASE_URL = process.env.NIZIGEN_AUDIT_BASE_URL || "http://127.0.0.1:4000/api/v1";
const USER_ID = process.env.NIZIGEN_AUDIT_USER_ID || `probe-source-audit-${Date.now()}`;
const PAGE_SIZE = Number.parseInt(process.env.NIZIGEN_AUDIT_PAGE_SIZE || "3", 10);
const SOURCE_TIMEOUT_MS = Number.parseInt(process.env.NIZIGEN_AUDIT_SOURCE_TIMEOUT_MS || "25000", 10);

const animeSources = [
  { source: "bangumi", mode: "public", queries: ["frieren", "one piece", ""] },
  { source: "anilist", mode: "public", queries: ["frieren", "one piece", ""] },
  { source: "mikan", mode: "feed", queries: ["葬送的芙莉莲", "one piece", ""] },
  { source: "dmhy", mode: "feed", queries: ["葬送的芙莉莲", "one piece", ""] },
  { source: "bangumi-moe", mode: "feed", queries: ["葬送的芙莉莲", "one piece", ""] },
  { source: "nyaa", mode: "feed", queries: ["frieren", "one piece", ""] },
  { source: "acg-rip", mode: "feed", queries: ["葬送的芙莉莲", "one piece", ""] },
  { source: "gogoanime", mode: "public", queries: ["frieren", "one piece", ""] },
  { source: "animepahe", mode: "public", queries: ["frieren", "one piece", ""] },
  { source: "hianime", mode: "public", queries: ["frieren", "one piece", ""] },
  { source: "allanime", mode: "public", queries: ["frieren", "one piece", ""] },
  { source: "jellyfin", mode: "configured", queries: ["frieren"] },
  { source: "emby", mode: "configured", queries: ["frieren"] }
];

const comicSources = [
  { source: "bangumi", mode: "public", queries: ["one piece", "海贼王", ""] },
  { source: "anilist", mode: "public", queries: ["one piece", "naruto", ""] },
  { source: "mangadex", mode: "public", queries: ["one piece", "naruto", ""] },
  { source: "comick", mode: "public", queries: ["one piece", "naruto"] },
  { source: "comic-walker", mode: "public", queries: ["異世界", "ガンダム", "one"] },
  { source: "shonen-jump-plus", mode: "public", queries: ["one piece", "spy", "チェンソー"] },
  { source: "copy-manga", mode: "public", queries: ["海贼王", "火影忍者"], extra: { tag: "ranking" } },
  { source: "komiic", mode: "public", queries: ["海賊王", "one piece"] },
  { source: "baozi", mode: "public", queries: ["死灵法师", "海贼王", ""] },
  { source: "picacg", mode: "login", queries: ["one piece", ""] },
  { source: "nhentai", mode: "public", queries: ["one piece"] },
  { source: "wnacg", mode: "public", queries: ["one piece", "原神"] },
  { source: "ehentai", mode: "public", queries: ["one piece"] },
  { source: "jm", mode: "public", queries: ["one piece"] },
  { source: "ikmmh", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "hitomi", mode: "public", queries: ["one piece"] },
  { source: "ykmh", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "zaimanhua", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "manhuagui", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "manwaba", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "lanraragi", mode: "configured", queries: ["one piece"] },
  { source: "komga", mode: "configured", queries: ["one piece"] },
  { source: "mh1234", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "ccc", mode: "public", queries: ["one piece", ""] },
  { source: "goda", mode: "public", queries: ["one piece"] },
  { source: "mh18", mode: "public", queries: ["one piece"] },
  { source: "mxs", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "manhuaren", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "hcomic", mode: "public", queries: ["one piece"] },
  { source: "jcomic", mode: "public", queries: ["one piece"] },
  { source: "hot-manga", mode: "public", queries: ["海贼王", "one piece"] },
  { source: "kavita", mode: "configured", queries: ["one piece"] },
  { source: "happy", mode: "public", queries: ["海贼王", "one piece"] }
];

function withTimeout(promise, label, ms = SOURCE_TIMEOUT_MS) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`TIMEOUT:${label}`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function request(path, options = {}) {
  const response = await withTimeout(fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      "content-type": "application/json",
      "x-user-id": USER_ID,
      ...(options.headers || {})
    }
  }), path);
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { raw: text };
  }
  if (!response.ok) {
    const error = new Error(`HTTP_${response.status}`);
    error.status = response.status;
    error.body = body;
    throw error;
  }
  return body?.data ?? body;
}

function compactError(error) {
  const blob = JSON.stringify(error.body || error.message || error);
  const match = blob.match(/(LOGIN_REQUIRED|COOKIE_REQUIRED|SOURCE_FAVORITES_NOT_SUPPORTED|CHAPTER_SYNC_NOT_SUPPORTED|CHAPTER_SOURCE_NOT_FOUND|NETWORK_ERROR|TIMEOUT|HTTP_\d+|AUTH_TOKEN_UNAVAILABLE|SEARCH_NOT_IMPLEMENTED|UNSUPPORTED_MODULE|UNCONFIGURED)/);
  return match?.[1] || error.message || "ERROR";
}

function hasUsefulField(item) {
  return Boolean(item?.title && (item.coverUrl || item.summary || item.subtitle || item.tags?.length || item.score || item.releaseDate));
}

function totalFromDetail(detail, module) {
  if (module === "anime") {
    return detail?.animeDetail?.progressState?.total ?? detail?.totalEpisodes ?? null;
  }
  return detail?.totalEpisodes ?? null;
}

function updateFieldFromDetail(detail, module) {
  if (module === "anime") {
    return detail?.nextAiringEpisode ?? detail?.animeDetail?.airing ?? null;
  }
  return detail?.episodes?.length ? { chapters: detail.episodes.length } : null;
}

function buildImportPayload(hit) {
  return {
    module: hit.module,
    source: hit.source,
    sourceItemId: hit.sourceItemId,
    payload: {
      title: hit.title,
      subtitle: hit.subtitle ?? undefined,
      coverUrl: hit.coverUrl ?? undefined,
      tags: hit.tags ?? [],
      summary: hit.summary ?? undefined,
      meta: hit.meta ?? {}
    }
  };
}

async function discoverFirst(module, sourceSpec) {
  const attempts = [];
  for (const query of sourceSpec.queries) {
    const params = new URLSearchParams({
      source: sourceSpec.source,
      pageSize: String(PAGE_SIZE)
    });
    if (query) params.set("q", query);
    if (!query && sourceSpec.extra?.tag) params.set("tag", sourceSpec.extra.tag);
    const path = `/discover/${module}?${params.toString()}`;
    try {
      const rows = await request(path);
      attempts.push({ query, count: rows.length });
      const hit = rows.find((item) => item?.source === sourceSpec.source && item?.sourceItemId) ?? rows[0];
      if (hit) return { hit, attempts };
    } catch (error) {
      attempts.push({ query, error: compactError(error) });
    }
  }
  return { hit: null, attempts };
}

async function auditSource(module, sourceSpec) {
  const result = {
    module,
    source: sourceSpec.source,
    mode: sourceSpec.mode,
    discovered: false,
    preview: false,
    imported: false,
    library: false,
    detail: false,
    progress: false,
    update: false,
    total: null,
    chapterSync: module === "comic" ? "not-run" : "n/a",
    title: null,
    notes: []
  };

  const { hit, attempts } = await discoverFirst(module, sourceSpec);
  result.attempts = attempts;
  if (!hit) {
    result.notes.push(sourceSpec.mode === "configured" ? "CONFIG_REQUIRED_OR_NO_ACCOUNT" : "NO_DISCOVER_HIT");
    return result;
  }

  result.discovered = true;
  result.title = hit.title;
  result.sourceItemId = hit.sourceItemId;
  if (!hasUsefulField(hit)) {
    result.notes.push("DISCOVER_FIELDS_SPARSE");
  }

  let preview = null;
  try {
    preview = await request(`/discover/${module}/preview-item?${new URLSearchParams({
      source: sourceSpec.source,
      sourceItemId: hit.sourceItemId
    }).toString()}`);
    result.preview = Boolean(preview?.title);
    if (preview && !hasUsefulField(preview)) {
      result.notes.push("PREVIEW_FIELDS_SPARSE");
    }
  } catch (error) {
    result.notes.push(`PREVIEW_${compactError(error)}`);
  }

  const payloadHit = preview?.title ? preview : hit;
  let itemId = null;
  try {
    const imported = await request("/discover/import", {
      method: "POST",
      body: JSON.stringify(buildImportPayload(payloadHit))
    });
    itemId = imported.importedItemId;
    result.imported = Boolean(itemId);
  } catch (error) {
    result.notes.push(`IMPORT_${compactError(error)}`);
    return result;
  }

  if (module === "comic") {
    try {
      const sync = await request(`/detail/comic/${itemId}/chapters/sync?page=1&pageSize=30`, { method: "POST" });
      result.chapterSync = sync.fetched > 0 || sync.total > 0 ? "ok" : "empty";
      if (sync.fetched === 0 && sync.total === 0) result.notes.push("CHAPTER_SYNC_EMPTY");
    } catch (error) {
      result.chapterSync = compactError(error);
      if (result.chapterSync !== "CHAPTER_SYNC_NOT_SUPPORTED") {
        result.notes.push(`CHAPTER_SYNC_${result.chapterSync}`);
      }
    }
  }

  let libraryItem = null;
  try {
    const libraryRows = await request(`/library/${module}`);
    libraryItem = libraryRows.find((item) => item.id === itemId);
    result.library = Boolean(libraryItem?.title);
    result.libraryProgressTotal = libraryItem?.progressTotal ?? null;
  } catch (error) {
    result.notes.push(`LIBRARY_${compactError(error)}`);
  }

  let detail = null;
  try {
    detail = await request(`/detail/${module}/${itemId}`);
    result.detail = Boolean(detail?.title);
    result.total = totalFromDetail(detail, module);
    result.update = Boolean(updateFieldFromDetail(detail, module) || payloadHit?.meta?.nextAiringEpisode || payloadHit?.meta?.updatedAt || payloadHit?.meta?.uploadedAt || payloadHit?.meta?.sourceUrl);
    result.episodesCount = Array.isArray(detail?.episodes) ? detail.episodes.length : null;
  } catch (error) {
    result.notes.push(`DETAIL_${compactError(error)}`);
  }

  try {
    await request(`/detail/${module}/${itemId}/progress`, {
      method: "PATCH",
      body: JSON.stringify({
        current: 1,
        total: result.total ?? undefined,
        unit: module === "anime" ? "episode" : "chapter",
        status: "in_progress",
        expectedUpdatedAt: detail?.progressUpdatedAt ?? new Date().toISOString()
      })
    });
    result.progress = true;
  } catch (error) {
    result.notes.push(`PROGRESS_${compactError(error)}`);
  }

  return result;
}

async function runGroup(module, sources) {
  const results = [];
  for (const source of sources) {
    console.error(`[audit] ${module}/${source.source}`);
    results.push(await auditSource(module, source));
  }
  return results;
}

function summarize(results) {
  return results.map((item) => ({
    module: item.module,
    source: item.source,
    mode: item.mode,
    discovered: item.discovered,
    preview: item.preview,
    imported: item.imported,
    library: item.library,
    detail: item.detail,
    progress: item.progress,
    update: item.update,
    total: item.total,
    chapterSync: item.chapterSync,
    title: item.title,
    notes: item.notes.join("|")
  }));
}

const results = [
  ...(await runGroup("anime", animeSources)),
  ...(await runGroup("comic", comicSources))
];

console.log(JSON.stringify({
  baseUrl: BASE_URL,
  userId: USER_ID,
  generatedAt: new Date().toISOString(),
  summary: summarize(results),
  results
}, null, 2));
