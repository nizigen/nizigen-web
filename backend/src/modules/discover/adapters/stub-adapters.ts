import { Injectable } from "@nestjs/common";
import { ModuleType } from "@prisma/client";
import {
  DiscoverAdapterQuery,
  DiscoverAdapterResult,
  DiscoverHit,
  DiscoverSourceAdapter
} from "@/modules/discover/adapters/discover-adapter.types";

function buildStubHits(source: string, input: DiscoverAdapterQuery): DiscoverHit[] {
  const keyword = input.q?.trim() || "trending";
  const seed = `${source}-${input.module}-${keyword}`;
  return Array.from({ length: 6 }).map((_, i) => ({
    module: input.module,
    source,
    sourceItemId: `${seed}-${i + 1}`,
    title: `${keyword} #${i + 1}`,
    subtitle: `${source.toUpperCase()} ${input.module}`,
    coverUrl: null,
    summary: `Stub result from ${source}`,
    tags: [input.module, source],
    score: null,
    releaseDate: null,
    meta: { stub: true }
  }));
}

abstract class BaseStubDiscoverAdapter implements DiscoverSourceAdapter {
  abstract readonly source: string;

  async search(input: DiscoverAdapterQuery): Promise<DiscoverAdapterResult> {
    const start = Date.now();
    if (!input.module) {
      return { source: this.source, healthy: false, latencyMs: Date.now() - start, hits: [], errorCode: "BAD_REQUEST" };
    }

    return {
      source: this.source,
      healthy: true,
      latencyMs: Date.now() - start,
      hits: buildStubHits(this.source, input)
    };
  }
}

@Injectable()
export class SteamAdapter extends BaseStubDiscoverAdapter {
  readonly source = "steam";
}

@Injectable()
export class IgdbAdapter extends BaseStubDiscoverAdapter {
  readonly source = "igdb";
}

@Injectable()
export class ImageSearchAdapter extends BaseStubDiscoverAdapter {
  readonly source = "image-search";
}

export function defaultSourceForModule(module: ModuleType): string {
  switch (module) {
    case "anime":
    case "comic":
    case "novel":
      return "bangumi";
    case "game":
      return "steam";
    case "goods":
      return "image-search";
    case "vn":
      return "vndb";
    case "circle":
      // circle isn't a discoverable content module; service-layer guards reject
      // it before this function is consulted. Return a safe stub source.
      return "image-search";
    default:
      return "bangumi";
  }
}

