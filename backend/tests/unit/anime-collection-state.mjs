import test from "node:test";
import assert from "node:assert/strict";
import { deriveAnimeCollectionState } from "../../dist/modules/detail/services/anime-collection-state.js";

test("deriveAnimeCollectionState maps airing anime with watched progress to waiting", () => {
  const result = deriveAnimeCollectionState({
    status: "in_progress",
    progressCurrent: 8,
    totalEpisodes: 12,
    hasFutureAiring: true
  });

  assert.deepEqual(result, {
    key: "waiting",
    label: "已看待更新"
  });
});

test("deriveAnimeCollectionState maps completed anime to completed", () => {
  const result = deriveAnimeCollectionState({
    status: "in_progress",
    progressCurrent: 12,
    totalEpisodes: 12,
    hasFutureAiring: false
  });

  assert.deepEqual(result, {
    key: "completed",
    label: "完结"
  });
});
