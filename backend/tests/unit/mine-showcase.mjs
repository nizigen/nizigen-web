import test from "node:test";
import assert from "node:assert/strict";
import { mergeMineShowcase } from "../../dist/modules/mine/services/mine.service.js";

test("mergeMineShowcase preserves existing cards when another showcase key is patched", () => {
  const result = mergeMineShowcase(
    {
      enabled: true,
      showcase: {
        oshigrid: [{ assetId: "oshi-1", thumbnailUrl: "/oshi.jpg", title: "oshi.jpg" }],
        acgti: [{ assetId: "acgti-1", thumbnailUrl: "/acgti.jpg", title: "acgti.jpg" }]
      }
    },
    {
      "circle-hero": [{ assetId: "hero-1", thumbnailUrl: "/hero.jpg", title: "hero.jpg" }]
    }
  );

  assert.deepEqual(result, {
    oshigrid: [{ assetId: "oshi-1", thumbnailUrl: "/oshi.jpg", title: "oshi.jpg" }],
    acgti: [{ assetId: "acgti-1", thumbnailUrl: "/acgti.jpg", title: "acgti.jpg" }],
    "circle-hero": [{ assetId: "hero-1", thumbnailUrl: "/hero.jpg", title: "hero.jpg" }]
  });
});

