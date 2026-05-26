import { ModuleType } from "@/domain/entities/common";

export type DiscoverState =
  | "idle"
  | "loading"
  | "ready"
  | "empty"
  | "error"
  | "paging"
  | "previewing"
  | "importing"
  | "import_success"
  | "import_error";

export type DiscoverItem = {
  module: ModuleType;
  source: string;
  sourceItemId: string;
  title: string;
  subtitle?: string;
  coverUrl?: string;
  summary?: string;
  tags: string[];
  score?: number;
  releaseDate?: string;
  meta: Record<string, unknown>;
};

export type DiscoverBangumiSort = "rank" | "heat" | "score";

export type DiscoverFilters = {
  tag?: string;
  year?: string;
  form?: string;
  sort?: string;
  page?: number;
  pageSize?: number;
};

export type DiscoverQuery = {
  module: ModuleType;
  source: string;
  keyword?: string;
  filters?: DiscoverFilters;
};
