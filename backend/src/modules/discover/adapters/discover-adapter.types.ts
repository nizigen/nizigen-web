import { ModuleType } from "@prisma/client";

export type DiscoverHit = {
  module: ModuleType;
  source: string;
  sourceItemId: string;
  title: string;
  subtitle?: string | null;
  coverUrl?: string | null;
  summary?: string | null;
  tags?: string[];
  score?: number | null;
  releaseDate?: string | null;
  meta?: Record<string, unknown>;
};

export type SourceChapter = {
  id: string;
  sort: number;
  title: string;
  number?: string | null;
  titleNormalized?: {
    number: string | null;
    label: string | null;
    normalizedTitle: string;
    aliases: string[];
  };
  group?: string | null;
  volume?: string | null;
  language?: string | null;
  updatedAt?: string | null;
  externalUrl?: string | null;
};

export type ListChaptersInput = {
  ownerUserId: string;
  module: ModuleType;
  sourceItemId: string;
  page?: number;
  pageSize?: number;
  existingCount?: number;
};

export type ChapterImagePage = {
  index: number;
  url: string;
  headers?: Record<string, string>;
};

export type ChapterImages = {
  pages: ChapterImagePage[];
};

export type DiscoverAdapterQuery = {
  ownerUserId: string;
  module: ModuleType;
  q?: string;
  page?: number;
  pageSize?: number;
  folderId?: string;
  sourceItemId?: string;
  tag?: string;
  year?: string;
  form?: string;
  sort?: string;
};

export type DiscoverAdapterResult = {
  source: string;
  healthy: boolean;
  latencyMs: number;
  hits: DiscoverHit[];
  errorCode?: string;
};

export type SourceFavoriteFolder = {
  id: string;
  name: string;
  itemCount?: number | null;
  containsCurrent?: boolean;
};

export type SourceFavoriteFolderResult = {
  source: string;
  healthy: boolean;
  latencyMs: number;
  folders: SourceFavoriteFolder[];
  errorCode?: string;
};

export type SourceFavoriteMutationAction = "add" | "remove";

export type SourceFavoriteMutationInput = {
  ownerUserId: string;
  module: ModuleType;
  sourceItemId: string;
  folderId?: string;
  action: SourceFavoriteMutationAction;
};

export type SourceFavoriteMutationResult = {
  source: string;
  healthy: boolean;
  latencyMs: number;
  sourceItemId: string;
  favorited: boolean;
  errorCode?: string;
};

export type SourceFavoriteFolderMutationAction = "create" | "delete";

export type SourceFavoriteFolderMutationInput = {
  ownerUserId: string;
  module: ModuleType;
  folderId?: string;
  name?: string;
  action: SourceFavoriteFolderMutationAction;
};

export type SourceFavoriteFolderMutationResult = {
  source: string;
  healthy: boolean;
  latencyMs: number;
  folderId?: string | null;
  folderName?: string | null;
  errorCode?: string;
};

export interface DiscoverSourceAdapter {
  readonly source: string;
  search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult>;
  getBySourceItemId?(input: { ownerUserId: string; module: ModuleType; sourceItemId: string }): Promise<DiscoverHit | null>;
  listChapters?(input: ListChaptersInput): Promise<SourceChapter[]>;
  loadChapterImages?(input: { ownerUserId: string; module: ModuleType; sourceItemId: string; chapterId: string }): Promise<ChapterImages>;
  listFavorites?(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult>;
  listFavoriteFolders?(input: DiscoverAdapterQuery): Promise<SourceFavoriteFolderResult>;
  mutateSourceFavorite?(input: SourceFavoriteMutationInput): Promise<SourceFavoriteMutationResult>;
  mutateSourceFavoriteFolder?(input: SourceFavoriteFolderMutationInput): Promise<SourceFavoriteFolderMutationResult>;
}

