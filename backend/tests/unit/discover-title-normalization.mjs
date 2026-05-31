import test from "node:test";
import assert from "node:assert/strict";
import { normalizeImportTitleMetadata } from "../../dist/modules/discover/services/title-normalization.js";

test("discover import title normalization stores aliases without changing title", () => {
  const payload = normalizeImportTitleMetadata({
    title: "cn-title",
    subtitle: "ja-title",
    meta: {
      titleCandidates: {
        zh: "cn-title",
        ja: "ja-title",
        en: "en-title"
      },
      aliases: ["en-title", "cn-title"]
    }
  });

  assert.equal(payload.title, "cn-title");
  assert.deepEqual(payload.meta?.titleCandidates, {
    zh: "cn-title",
    ja: "ja-title",
    en: "en-title"
  });
  assert.deepEqual(payload.meta?.aliases, ["ja-title", "en-title"]);
});
