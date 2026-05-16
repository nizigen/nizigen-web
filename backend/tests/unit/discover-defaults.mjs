import test from "node:test";
import assert from "node:assert/strict";
import { defaultSourceForModule } from "../../dist/modules/discover/adapters/stub-adapters.js";

test("defaultSourceForModule resolves every supported content module", () => {
  assert.equal(defaultSourceForModule("anime"), "bangumi");
  assert.equal(defaultSourceForModule("comic"), "bangumi");
  assert.equal(defaultSourceForModule("novel"), "bangumi");
  assert.equal(defaultSourceForModule("game"), "steam");
  assert.equal(defaultSourceForModule("goods"), "image-search");
  // 'novel' defaults to Bangumi; pass --source vndb to discover visual novels.
});
