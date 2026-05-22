import { promises as fs } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

const DEFAULT_PHOTOS_ROOT = "C:\\Users\\l1234\\Desktop\\Docs\\photos";
const WORKSPACE_PHOTOS_ROOT = path.join(process.cwd(), ".local-photos");

function contentTypeByExt(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".gif") return "image/gif";
  if (ext === ".svg") return "image/svg+xml";
  return "image/jpeg";
}

async function readThumbnailFile(storageKey: string): Promise<{ bytes: Buffer; mime: string } | null> {
  const roots = [process.env.LOCAL_PHOTOS_DIR?.trim(), WORKSPACE_PHOTOS_ROOT, DEFAULT_PHOTOS_ROOT].filter(
    (entry): entry is string => Boolean(entry)
  );
  const normalizedKey = storageKey.replaceAll("\\", "/");
  for (const root of roots) {
    const candidateA = path.resolve(root, normalizedKey);
    const candidateB = path.resolve(root, path.basename(normalizedKey));
    const safeRoot = path.resolve(root);
    const candidates = [candidateA, candidateB].filter((file) => file.startsWith(safeRoot));
    for (const candidate of candidates) {
      try {
        const stat = await fs.stat(candidate);
        if (!stat.isFile()) continue;
        const bytes = await fs.readFile(candidate);
        return { bytes, mime: contentTypeByExt(candidate) };
      } catch {
        continue;
      }
    }
  }
  return null;
}

function placeholderSvg(text: string): string {
  const safeText = text.slice(0, 42).replace(/[<>&"]/g, "");
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 720 720">`,
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">`,
    `<stop offset="0%" stop-color="#1f2937"/><stop offset="100%" stop-color="#111827"/>`,
    `</linearGradient></defs>`,
    `<rect width="720" height="720" fill="url(#g)"/>`,
    `<text x="50%" y="48%" dominant-baseline="middle" text-anchor="middle" fill="#d1d5db" font-size="34" font-family="sans-serif">No Thumbnail</text>`,
    `<text x="50%" y="56%" dominant-baseline="middle" text-anchor="middle" fill="#9ca3af" font-size="20" font-family="sans-serif">${safeText}</text>`,
    `</svg>`
  ].join("");
}

export async function GET(_request: NextRequest, context: { params: Promise<{ parts: string[] }> }) {
  const { parts } = await context.params;
  if (!parts || parts.length < 2 || parts[parts.length - 1] !== "thumbnail") {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const storageKey = parts.slice(0, -1).join("/");
  const file = await readThumbnailFile(storageKey);
  if (file) {
    return new NextResponse(new Uint8Array(file.bytes), {
      status: 200,
      headers: {
        "content-type": file.mime,
        "cache-control": "public, max-age=60"
      }
    });
  }

  return new NextResponse(placeholderSvg(path.basename(storageKey)), {
    status: 200,
    headers: {
      "content-type": "image/svg+xml; charset=utf-8",
      "cache-control": "no-store"
    }
  });
}
