import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { createAlbumAsset } from "@/modules/album/api/album-api";

const LOCAL_PHOTOS_DIR = path.join(process.cwd(), ".local-photos");

function sanitizeFilename(name: string): string {
  const safe = name.replace(/[^a-zA-Z0-9._-]/g, "-");
  return safe || `upload-${Date.now()}.jpg`;
}

function guessExtension(filename: string, mimeType: string): string {
  const original = path.extname(filename).toLowerCase();
  if (original) {
    return original;
  }
  if (mimeType === "image/png") return ".png";
  if (mimeType === "image/webp") return ".webp";
  if (mimeType === "image/gif") return ".gif";
  return ".jpg";
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const module = formData.get("module");
  const itemId = formData.get("itemId");
  const file = formData.get("file");

  if (typeof module !== "string" || typeof itemId !== "string" || !(file instanceof File) || file.size <= 0) {
    return NextResponse.json({ error: "INVALID_UPLOAD_PAYLOAD" }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const hash = createHash("sha256").update(bytes).digest("hex");
  const ext = guessExtension(file.name, file.type);
  const basename = sanitizeFilename(path.basename(file.name, path.extname(file.name)));
  const storedFilename = `${Date.now()}-${basename}${ext}`;
  const storageKey = `uploads/${storedFilename}`;
  const absolutePath = path.join(LOCAL_PHOTOS_DIR, storageKey);

  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, bytes);

  const asset = await createAlbumAsset({
    hash,
    storageKey,
    cloudProvider: "local",
    originalFilename: file.name || storedFilename,
    mimeType: file.type || "image/jpeg",
    sizeBytes: bytes.byteLength,
    sourceType: "detail_capture",
    module: module as "anime" | "comic" | "novel" | "game" | "goods" | "circle",
    itemId
  });

  return NextResponse.json({
    data: {
      id: asset.id,
      thumbnailUrl: `/api/v1/storage/${storageKey}/thumbnail`,
      title: file.name || storedFilename
    }
  });
}
