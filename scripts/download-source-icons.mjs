import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sourceIconTargets } from "./source-icon-targets.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDir = path.join(root, "public", "source-icons");
const timeoutMs = 7000;

const headers = {
  "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
  "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"
};

function withTimeout(signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  if (signal) signal.addEventListener("abort", () => controller.abort(), { once: true });
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

async function fetchBuffer(url, options = {}) {
  const timeout = withTimeout(options.signal);
  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: { ...headers, ...(options.headers ?? {}) },
      signal: timeout.signal
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    return { response, bytes };
  } finally {
    timeout.done();
  }
}

function extensionFromContentType(contentType) {
  const lower = contentType.toLowerCase();
  if (lower.includes("svg")) return ".svg";
  if (lower.includes("png")) return ".png";
  if (lower.includes("webp")) return ".webp";
  if (lower.includes("jpeg") || lower.includes("jpg")) return ".jpg";
  if (lower.includes("x-icon") || lower.includes("icon")) return ".ico";
  return "";
}

function extensionFromUrl(url) {
  const pathname = new URL(url).pathname.toLowerCase();
  const ext = path.extname(pathname);
  return [".svg", ".png", ".webp", ".jpg", ".jpeg", ".ico"].includes(ext) ? ext : "";
}

function resolveUrl(homepage, href) {
  if (!href || href.startsWith("data:")) return null;
  try {
    return new URL(href.replace(/&amp;/g, "&"), homepage).toString();
  } catch {
    return null;
  }
}

function findIconCandidates(homepage, html) {
  const candidates = [];
  const linkPattern = /<link\b[^>]*>/gi;
  const attrPattern = /([a-zA-Z:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g;
  const relScores = [
    { test: /apple-touch-icon/i, score: 5 },
    { test: /mask-icon/i, score: 4 },
    { test: /shortcut icon/i, score: 3 },
    { test: /\bicon\b/i, score: 2 }
  ];

  for (const [tag] of html.matchAll(linkPattern)) {
    const attrs = {};
    for (const match of tag.matchAll(attrPattern)) {
      attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
    }
    const rel = attrs.rel ?? "";
    const href = attrs.href ?? "";
    const matched = relScores.find((entry) => entry.test.test(rel));
    const url = resolveUrl(homepage, href);
    if (matched && url) {
      const sizeMatch = /(\d+)x(\d+)/i.exec(attrs.sizes ?? "");
      const sizeScore = sizeMatch ? Number(sizeMatch[1]) / 32 : 0;
      candidates.push({ url, score: matched.score + sizeScore });
    }
  }

  candidates.sort((a, b) => b.score - a.score);
  return [...new Set(candidates.map((candidate) => candidate.url))];
}

async function downloadIcon(target) {
  const homepage = target.homepage.replace(/\/$/, "");
  const iconUrls = [...(target.iconCandidates ?? [])];
  let homepageError = "";

  try {
    const pageResult = await fetchBuffer(homepage);
    if (pageResult.response.ok) {
      const contentType = pageResult.response.headers.get("content-type") ?? "";
      if (contentType.includes("text/html")) {
        iconUrls.push(...findIconCandidates(homepage, pageResult.bytes.toString("utf8")));
      }
    } else {
      homepageError = `homepage ${pageResult.response.status}`;
    }
  } catch (error) {
    homepageError = error instanceof Error ? error.message : String(error);
  }

  for (const fallback of ["/favicon.ico", "/favicon.png", "/apple-touch-icon.png"]) {
    const url = new URL(fallback, homepage).toString();
    if (!iconUrls.includes(url)) iconUrls.push(url);
  }

  let lastError = homepageError || "no icon candidates";
  for (const iconUrl of iconUrls) {
    try {
      const iconResult = await fetchBuffer(iconUrl, { headers: { referer: `${homepage}/` } });
      const iconType = iconResult.response.headers.get("content-type") ?? "";
      if (!iconResult.response.ok) {
        lastError = `icon ${iconResult.response.status} ${iconUrl}`;
        continue;
      }
      if (iconResult.bytes.length < 64) {
        lastError = `icon too small ${iconUrl}`;
        continue;
      }
      const ext = extensionFromUrl(iconUrl) || extensionFromContentType(iconType) || ".ico";
      const fileName = `${target.id}${ext === ".jpeg" ? ".jpg" : ext}`;
      await writeFile(path.join(outputDir, fileName), iconResult.bytes);
      return { ...target, iconUrl, file: `/source-icons/${fileName}`, bytes: iconResult.bytes.length };
    } catch (error) {
      lastError = `${iconUrl}: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  throw new Error(lastError);
}

async function main() {
  await mkdir(outputDir, { recursive: true });
  const manifest = {};

  for (const target of sourceIconTargets) {
    try {
      const result = await downloadIcon(target);
      manifest[target.id] = {
        label: result.label,
        homepage: result.homepage,
        iconUrl: result.iconUrl,
        file: result.file,
        bytes: result.bytes,
        status: "downloaded"
      };
      console.log(`ok ${target.id} ${result.file}`);
    } catch (error) {
      manifest[target.id] = {
        label: target.label,
        homepage: target.homepage,
        status: "failed",
        error: error instanceof Error ? error.message : String(error)
      };
      console.warn(`fail ${target.id} ${manifest[target.id].error}`);
    }
  }

  await writeFile(path.join(outputDir, "manifest.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
