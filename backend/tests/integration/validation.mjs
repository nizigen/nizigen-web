import { log } from "./helpers.mjs";

export async function runValidationScenario({ req }) {
  const bad = "manga"; // any non-ModuleType
  const routes = [
    { path: `/library/${bad}`, method: "GET" },
    { path: `/discover/${bad}`, method: "GET" },
    { path: `/discover/${bad}/imported-item?source=bangumi&sourceItemId=1`, method: "GET" },
    { path: `/album/assets/system/${bad}`, method: "GET" },
    { path: `/detail/${bad}/some-id`, method: "GET" }
  ];

  for (const r of routes) {
    const res = await req(r.path, { method: r.method, userId: "alice" });
    if (res.status !== 400) {
      throw new Error(`Expected 400 for ${r.method} ${r.path}, got ${res.status} ${res.text}`);
    }
    const code = res.json?.error?.code ?? "";
    const message = res.json?.error?.message ?? "";
    if (!/INVALID_MODULE|VALIDATION_FAILED/.test(code + " " + message)) {
      throw new Error(`Expected code matching /INVALID_MODULE|VALIDATION_FAILED/, got code="${code}" message="${message}"`);
    }
  }

  // Bad-body POST should also be 400, not 500.
  const importBad = await req("/discover/import", {
    method: "POST",
    userId: "alice",
    body: { module: bad, source: "bangumi", sourceItemId: "x", payload: { title: "y" } }
  });
  if (importBad.status !== 400) {
    throw new Error(`Expected 400 for bad-body discover-import, got ${importBad.status} ${importBad.text}`);
  }

  // "circle" — rejected by Library / Discover / Detail (content-only) but accepted by Album.
  const circleRejected = [
    "/library/circle",
    "/discover/circle",
    "/discover/circle/imported-item?source=bangumi&sourceItemId=1",
    "/detail/circle/some-id"
  ];
  for (const path of circleRejected) {
    const res = await req(path, { userId: "alice" });
    if (res.status !== 400) {
      throw new Error(`Expected 400 for circle on ${path}, got ${res.status} ${res.text}`);
    }
    const blob = (res.json?.error?.code ?? "") + " " + (res.json?.error?.message ?? "");
    if (!/UNSUPPORTED_MODULE_FOR_DISCOVERY/.test(blob)) {
      throw new Error(`Expected UNSUPPORTED_MODULE_FOR_DISCOVERY on ${path}, got "${blob}"`);
    }
  }

  // POST /discover/import with module=circle must also 400.
  const circleImport = await req("/discover/import", {
    method: "POST",
    userId: "alice",
    body: { module: "circle", source: "bangumi", sourceItemId: "x", payload: { title: "y" } }
  });
  if (circleImport.status !== 400) {
    throw new Error(`Expected 400 for circle discover-import, got ${circleImport.status} ${circleImport.text}`);
  }
  const cblob =
    (circleImport.json?.error?.code ?? "") + " " + (circleImport.json?.error?.message ?? "");
  if (!/UNSUPPORTED_MODULE_FOR_DISCOVERY/.test(cblob)) {
    throw new Error(`Expected UNSUPPORTED_MODULE_FOR_DISCOVERY on import body, got "${cblob}"`);
  }

  // Album-system MUST still accept circle (album↔post FK linkage).
  const albumCircle = await req("/album/assets/system/circle", { userId: "alice" });
  if (albumCircle.status !== 200) {
    throw new Error(`Expected 200 for /album/assets/system/circle, got ${albumCircle.status} ${albumCircle.text}`);
  }

  // Policy A: every supported content module returns ≥1 row when no keyword is given
  // (image-search stub baseline). Avoids the "0 rows on anime, 30 rows on novel" lottery.
  const baselineModules = ["anime", "comic", "novel", "game", "goods", "vn"];
  for (const m of baselineModules) {
    const res = await req(`/discover/${m}`, { userId: "alice" });
    if (res.status !== 200) {
      throw new Error(`Expected 200 for /discover/${m} (no q), got ${res.status} ${res.text}`);
    }
    if (!Array.isArray(res.json?.data) || res.json.data.length < 1) {
      throw new Error(`Expected ≥1 baseline row for /discover/${m} (no q), got ${JSON.stringify(res.json).slice(0,200)}`);
    }
  }

  log("[OK] validation scenario: invalid :module → 400; circle rejected by Library/Discover/Detail/Import; Album/system/circle accepted; every content module returns ≥1 baseline row on empty discover");
}
