export type ScreenshotOcrStatus = "no_screenshot" | "not_available" | "text_detected";

export type ScreenshotOcrSuggestion = {
  status: ScreenshotOcrStatus;
  attachmentCount: number;
  text: string | null;
  boundEpisode?: number | null;
  reason?: "OCR_ENGINE_NOT_CONFIGURED";
  source?: "provided-metadata";
};

type ScreenshotOcrAttachment = {
  assetId?: string;
  thumbnailUrl?: string;
  caption?: string;
  ocrText?: string | null;
};

type ScreenshotOcrInput = {
  attachments?: ScreenshotOcrAttachment[] | null;
  anchor?: Record<string, unknown> | null;
};

function normalizeOcrText(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const lines = value
    .split(/\r?\n/g)
    .map((line) => line.trim())
    .filter(Boolean);
  const normalized = lines.join("\n").trim();
  return normalized ? normalized.slice(0, 1200) : null;
}

function readBoundEpisode(anchor: ScreenshotOcrInput["anchor"]): number | null {
  if (!anchor || typeof anchor !== "object" || Array.isArray(anchor)) {
    return null;
  }
  const episode = anchor.episode;
  return typeof episode === "number" && Number.isFinite(episode) ? episode : null;
}

export function buildScreenshotOcrSuggestion(input: ScreenshotOcrInput): ScreenshotOcrSuggestion {
  const attachments = input.attachments ?? [];
  if (attachments.length === 0) {
    return {
      status: "no_screenshot",
      attachmentCount: 0,
      text: null,
      boundEpisode: readBoundEpisode(input.anchor)
    };
  }

  const text = attachments
    .map((attachment) => normalizeOcrText(attachment.ocrText))
    .filter((value): value is string => Boolean(value))
    .join("\n")
    .trim();

  if (text) {
    return {
      status: "text_detected",
      attachmentCount: attachments.length,
      text: text.slice(0, 1200),
      boundEpisode: readBoundEpisode(input.anchor),
      source: "provided-metadata"
    };
  }

  return {
    status: "not_available",
    attachmentCount: attachments.length,
    text: null,
    boundEpisode: readBoundEpisode(input.anchor),
    reason: "OCR_ENGINE_NOT_CONFIGURED"
  };
}

export function mergeScreenshotOcrIntoAnchor(
  anchor: Record<string, unknown> | undefined,
  suggestion: ScreenshotOcrSuggestion
): Record<string, unknown> | undefined {
  if (suggestion.status !== "text_detected" || !suggestion.text) {
    return anchor;
  }

  return {
    ...(anchor ?? {}),
    screenshotOcr: {
      text: suggestion.text,
      attachmentCount: suggestion.attachmentCount,
      boundEpisode: suggestion.boundEpisode ?? null,
      source: suggestion.source ?? "provided-metadata"
    }
  };
}
