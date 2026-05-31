import test from "node:test";
import assert from "node:assert/strict";
import { readAnimeTotalEpisodes } from "../../dist/modules/detail/services/anime-metadata.js";

test("readAnimeTotalEpisodes reads normalized and source-specific episode totals", () => {
  assert.equal(readAnimeTotalEpisodes({ totalEpisodes: 28 }), 28);
  assert.equal(readAnimeTotalEpisodes({ episodeCount: 12 }), 12);
  assert.equal(readAnimeTotalEpisodes({ episodes: 24 }), 24);
  assert.equal(readAnimeTotalEpisodes({ bangumi: { totalEpisodes: 13 } }), 13);
});

test("readAnimeTotalEpisodes ignores missing or invalid totals", () => {
  assert.equal(readAnimeTotalEpisodes(null), null);
  assert.equal(readAnimeTotalEpisodes({ totalEpisodes: 0 }), null);
  assert.equal(readAnimeTotalEpisodes({ totalEpisodes: "12" }), null);
});
