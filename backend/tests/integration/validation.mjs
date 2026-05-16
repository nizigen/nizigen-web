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

  log("[OK] validation scenario: invalid :module returns 400 across library/discover/album-system/detail and import body");
}
