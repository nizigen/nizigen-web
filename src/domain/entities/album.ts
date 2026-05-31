import { AuditedEntity, ModuleType } from "@/domain/entities/common";

export type AlbumAsset = AuditedEntity & {
  hash: string;
  storageKey: string;
  cloudProvider: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  caption?: string;
  sourceType: "circle_local_upload" | "circle_album_ref" | "detail_capture" | "album_local_upload" | "external_import" | "mine_showcase";
  importedAt: string;
  localFileDeletedAt?: string;
};

export type AlbumFolder = AuditedEntity & {
  name: string;
  folderType: "system" | "custom";
  parentId?: string;
  module?: ModuleType;
  itemId?: string;
  coverAssetId?: string;
};

export type AlbumReference = AuditedEntity & {
  assetId: string;
  folderId: string;
  refType: "system" | "custom";
  module?: ModuleType;
  itemId?: string;
};
