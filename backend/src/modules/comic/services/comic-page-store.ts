import { createHash } from "node:crypto";
import { promises as fs } from "node:fs";
import { dirname, join } from "node:path";

export type StorePageInput = {
  ownerUserId: string;
  itemId: string;
  chapterId: string;
  pageIndex: number;
  bytes: Buffer;
  mimeType: string;
};

export type StoredPage = {
  storageKey: string;
  hash: string;
  skipped: boolean;
};

export type ExistingPageAsset = {
  storageKey: string;
  hash: string;
  localFileDeletedAt: Date | null;
};

export type SavePageAssetInput = {
  ownerUserId: string;
  itemId: string;
  chapterId: string;
  pageIndex: number;
  hash: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
};

/**
 * Persistence surface the page store needs. Implemented by the Prisma-backed
 * ComicPageRepository in production; faked in unit tests.
 */
export interface ComicPageStoreRepo {
  findPageAsset(input: {
    ownerUserId: string;
    itemId: string;
    chapterId: string;
    pageIndex: number;
  }): Promise<ExistingPageAsset | null>;
  savePageAsset(input: SavePageAssetInput): Promise<void>;
}

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif"
};

export function extForMime(mimeType: string): string {
  return MIME_EXT[(mimeType ?? "").toLowerCase()] ?? "bin";
}

/** Content-addressed relative key: `ab/cd/<sha256>.<ext>` (always forward slashes). */
export function contentStorageKey(hash: string, mimeType: string): string {
  return `${hash.slice(0, 2)}/${hash.slice(2, 4)}/${hash}.${extForMime(mimeType)}`;
}

/**
 * Writes downloaded comic page bytes to a content-addressed location on disk and
 * registers a ComicPageAsset. Idempotent: an already-downloaded page (active asset
 * row for the same owner/item/chapter/pageIndex) is skipped, which is exactly the
 * resume/redownload-skip behaviour the download worker relies on.
 */
export class ComicPageStore {
  constructor(private readonly repo: ComicPageStoreRepo, private readonly rootDir: string) {}

  async storePage(input: StorePageInput): Promise<StoredPage> {
    const existing = await this.repo.findPageAsset({
      ownerUserId: input.ownerUserId,
      itemId: input.itemId,
      chapterId: input.chapterId,
      pageIndex: input.pageIndex
    });
    if (existing && existing.localFileDeletedAt === null) {
      return { storageKey: existing.storageKey, hash: existing.hash, skipped: true };
    }

    const hash = createHash("sha256").update(input.bytes).digest("hex");
    const storageKey = contentStorageKey(hash, input.mimeType);
    await this.writeIfAbsent(storageKey, input.bytes);

    await this.repo.savePageAsset({
      ownerUserId: input.ownerUserId,
      itemId: input.itemId,
      chapterId: input.chapterId,
      pageIndex: input.pageIndex,
      hash,
      storageKey,
      mimeType: input.mimeType,
      sizeBytes: input.bytes.length
    });

    return { storageKey, hash, skipped: false };
  }

  /** Reads page bytes from disk by stored key. Returns null when the local file is missing. */
  async readPage(storageKey: string): Promise<Buffer | null> {
    try {
      return await fs.readFile(join(this.rootDir, storageKey));
    } catch {
      return null;
    }
  }

  /** True when an active (not soft-deleted) page asset is already registered — lets the download worker skip re-fetching. */
  async hasPage(coords: { ownerUserId: string; itemId: string; chapterId: string; pageIndex: number }): Promise<boolean> {
    const existing = await this.repo.findPageAsset(coords);
    return existing !== null && existing.localFileDeletedAt === null;
  }

  private async writeIfAbsent(storageKey: string, bytes: Buffer): Promise<void> {
    const absPath = join(this.rootDir, storageKey);
    try {
      await fs.access(absPath);
      return; // content-addressed: identical bytes already on disk, nothing to rewrite
    } catch {
      // not present yet
    }
    await fs.mkdir(dirname(absPath), { recursive: true });
    await fs.writeFile(absPath, bytes);
  }
}
