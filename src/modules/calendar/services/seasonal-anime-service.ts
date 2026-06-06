import { fetchSeasonalAnime } from "@/modules/calendar/api/calendar-api";
import type { DiscoverItem } from "@/modules/discover/core/types";
import type { SeasonalAnimeResponse } from "@/modules/calendar/types/seasonal-anime";

export type SeasonalAnimeDiscoverItem = DiscoverItem & {
  importedItemId?: string;
};

export type SeasonalAnimeVm = Omit<SeasonalAnimeResponse["data"], "items"> & {
  items: SeasonalAnimeDiscoverItem[];
  loaded: boolean;
  errorMessage?: string;
};

function toDiscoverItems(items: SeasonalAnimeResponse["data"]["items"]): SeasonalAnimeDiscoverItem[] {
  return items.map((item) => ({
    module: "anime" as const,
    source: "bgmlist",
    sourceItemId: item.sourceItemId,
    title: item.title,
    subtitle: item.subtitle,
    coverUrl: item.coverUrl,
    summary: item.summary ?? (item.airDate ? `首播 ${item.airDate}` : undefined),
    tags: ["当季新番"],
    releaseDate: item.airDate,
    meta: {
      bgmlistSeasonal: {
        provider: item.provider,
        platform: item.platform ?? null,
        airDate: item.airDate ?? null
      }
    },
    ...(item.importedItemId ? { importedItemId: item.importedItemId } : {})
  }));
}

export async function getSeasonalAnimeVm(): Promise<SeasonalAnimeVm> {
  try {
    const response = await fetchSeasonalAnime();
    return {
      ...response.data,
      items: toDiscoverItems(response.data.items),
      loaded: true
    };
  } catch {
    return {
      source: "bgmlist",
      items: [],
      sourceCandidates: [
        { id: "bgmlist", label: "bgmlist", role: "active", href: "https://bgmlist.com/" },
        { id: "yuc", label: "Yuc 新番表", role: "reference", href: "https://yuc.wiki/" },
        { id: "hazx", label: "Hazx 新番表", role: "reference", href: "https://xf.hmacg.cn/" }
      ],
      loaded: false,
      errorMessage: "当季番剧源暂时连不上，先去发现页按 Bangumi 搜索收进记录。"
    };
  }
}
