import test from "node:test";
import assert from "node:assert/strict";
import { suggestMomentTags } from "../../dist/modules/detail/services/moment-suggestions.js";

test("moment suggestions derive mood and tags without writing user fields", () => {
  const suggestions = suggestMomentTags({
    contentText: "This music cue made me cry, and the character turn was sharp.",
    attachments: [{ assetId: "asset-1" }]
  });

  assert.equal(suggestions.mood, "sad");
  assert.deepEqual(suggestions.tags, ["配乐", "角色", "截图"]);
});

test("moment suggestions default to calm with no forced tags", () => {
  const suggestions = suggestMomentTags({ contentText: "quiet note" });

  assert.equal(suggestions.mood, "calm");
  assert.deepEqual(suggestions.tags, []);
});
