import test from "node:test";
import assert from "node:assert/strict";
import { buildAnimeDetailLayers } from "../../dist/modules/detail/services/anime-detail-view-model.js";
import { readAnimeTotalEpisodes } from "../../dist/modules/detail/services/anime-metadata.js";

test("buildAnimeDetailLayers groups anime detail into subject collection progress airing layers", () => {
  const layers = buildAnimeDetailLayers({
    item: {
      id: "11111111-1111-4111-8111-111111111111",
      module: "anime",
      title: "Layered Anime",
      subtitle: "Subtitle",
      coverUrl: "https://example.test/cover.jpg",
      source: "bangumi",
      sourceItemId: "bangumi-1",
      status: "in_progress",
      favorite: true
    },
    progress: {
      current: 8,
      total: 12,
      unit: "episode",
      status: "in_progress",
      updatedAt: new Date("2026-05-22T00:00:00.000Z")
    },
    summary: "summary",
    totalEpisodes: 12,
    episodes: [{ id: 1, type: 0, sort: 1, title: "第 1 话", airdate: "2026-04-03" }],
    characters: [{ id: 1, name: "角色", role: "主角", cv: "声优", avatarUrl: null }],
    relations: [{ relation: "前传", items: [] }],
    collectionState: { key: "waiting", label: "已看待更新" },
    nextAiringEpisode: {
      occurAt: "2026-05-22T14:30:00.000Z",
      provider: "bgmlist:gamer"
    }
  });

  assert.equal(layers.subject.title, "Layered Anime");
  assert.equal(layers.collection.state.label, "已看待更新");
  assert.equal(layers.progressState.current, 8);
  assert.equal(layers.airing.recurrence, "R/2026-05-22T14:30:00.000Z/P7D");
  assert.equal(layers.episodeList.items.length, 1);
  assert.equal(layers.characters.length, 1);
  assert.equal(layers.relations.length, 1);
});

test("readAnimeTotalEpisodes provides imported AniList totals to detail layers", () => {
  const totalEpisodes = readAnimeTotalEpisodes({ totalEpisodes: 28, aniListId: 154587 });
  const layers = buildAnimeDetailLayers({
    item: {
      id: "11111111-1111-4111-8111-111111111111",
      module: "anime",
      title: "Frieren",
      subtitle: null,
      coverUrl: null,
      source: "anilist",
      sourceItemId: "anilist-154587",
      status: "planned",
      favorite: false
    },
    progress: null,
    summary: null,
    totalEpisodes,
    episodes: [],
    characters: [],
    relations: [],
    collectionState: { key: "planned", label: "想看" },
    nextAiringEpisode: null
  });

  assert.equal(layers.subject.totalEpisodes, 28);
  assert.equal(layers.progressState.total, 28);
  assert.equal(layers.episodeList.total, 28);
});
