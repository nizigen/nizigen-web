import { DiscoverItem, DiscoverQuery } from "@/modules/discover/core/types";

export interface SourceAdapter {
  readonly source: string;
  search(query: DiscoverQuery): Promise<DiscoverItem[]>;
}
