import test from "node:test";
import assert from "node:assert/strict";
import { buildScreenshotOcrSuggestion, mergeScreenshotOcrIntoAnchor } from "../../dist/modules/detail/services/screenshot-ocr.js";

test("screenshot OCR reports unavailable without fabricating text", () => {
  const suggestion = buildScreenshotOcrSuggestion({
    anchor: { type: "manual-note", episode: 3 },
    attachments: [{ assetId: "asset-1", thumbnailUrl: "/api/v1/storage/a.jpg/thumbnail" }]
  });

  assert.equal(suggestion.status, "not_available");
  assert.equal(suggestion.text, null);
  assert.equal(suggestion.boundEpisode, 3);
  assert.equal(suggestion.reason, "OCR_ENGINE_NOT_CONFIGURED");
});

test("screenshot OCR preserves provided text and binds it to the anchor", () => {
  const suggestion = buildScreenshotOcrSuggestion({
    anchor: { type: "manual-note", episode: 7 },
    attachments: [{ assetId: "asset-1", thumbnailUrl: "/api/v1/storage/a.jpg/thumbnail", ocrText: "Line one\n\nLine two" }]
  });
  const anchor = mergeScreenshotOcrIntoAnchor({ type: "manual-note", episode: 7 }, suggestion);

  assert.equal(suggestion.status, "text_detected");
  assert.equal(suggestion.text, "Line one\nLine two");
  assert.deepEqual(anchor?.screenshotOcr, {
    text: "Line one\nLine two",
    attachmentCount: 1,
    boundEpisode: 7,
    source: "provided-metadata"
  });
});
