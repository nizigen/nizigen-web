import type { ModuleType } from "@/domain/entities/common";
import { getAnimeSourceCatalogEntry } from "@/modules/discover/core/anime-source-catalog";
import { getComicSourceCatalogEntry } from "@/modules/discover/core/comic-source-catalog";
import { getNovelSourceCatalogEntry } from "@/modules/discover/core/novel-source-catalog";
import type { DiscoverSourceSettings } from "@/modules/settings/services/settings-service";

type DiscoverModule = Extract<ModuleType, "anime" | "comic" | "novel" | "game" | "goods">;

export type DiscoverSourceGroupKey = "recommended" | "logged-in" | "more" | "advanced";

export type DiscoverSourceGroup = {
  key: DiscoverSourceGroupKey;
  label: string;
  description: string;
  sources: string[];
};

type CatalogEntry = {
  capability?: string;
  enabledByDefault?: boolean;
  requiresLogin?: boolean;
};

const GROUP_META: Record<DiscoverSourceGroupKey, Pick<DiscoverSourceGroup, "label" | "description">> = {
  recommended: { label: "推荐来源", description: "稳定、默认可用的作品来源。" },
  "logged-in": { label: "已登录来源", description: "已经配置账号的来源。" },
  more: { label: "更多来源", description: "可搜索，但不放在默认第一排。" },
  advanced: { label: "高级 / 实验来源", description: "可能需要登录、配置或受网络影响。" }
};

function getCatalogEntry(module: DiscoverModule, source: string): CatalogEntry | undefined {
  if (module === "anime") return getAnimeSourceCatalogEntry(source);
  if (module === "comic") return getComicSourceCatalogEntry(source);
  if (module === "novel") return getNovelSourceCatalogEntry(source);
  return undefined;
}

function isSearchable(entry?: CatalogEntry): boolean {
  return entry?.capability === "aggregate" || entry?.capability === "metadata-search" || entry?.capability === "rss-search";
}

function isLoggedIn(settings: DiscoverSourceSettings, module: DiscoverModule, source: string): boolean {
  return settings[module]?.accounts?.[source]?.status === "logged-in";
}

function unique(items: string[]): string[] {
  return Array.from(new Set(items));
}

export function buildDiscoverSourceGroups(
  module: DiscoverModule,
  sources: string[],
  settings: DiscoverSourceSettings
): DiscoverSourceGroup[] {
  const sourceList = unique(sources);
  const assigned = new Set<string>();

  const pick = (key: DiscoverSourceGroupKey, predicate: (source: string, entry?: CatalogEntry) => boolean): DiscoverSourceGroup => {
    const picked = sourceList.filter((source) => {
      if (assigned.has(source)) return false;
      return predicate(source, getCatalogEntry(module, source));
    });
    picked.forEach((source) => assigned.add(source));
    return { key, ...GROUP_META[key], sources: picked };
  };

  const recommended = pick("recommended", (_, entry) => Boolean(entry?.enabledByDefault && isSearchable(entry)));
  const loggedIn = pick("logged-in", (source) => isLoggedIn(settings, module, source));
  const more = pick("more", (_, entry) => Boolean(isSearchable(entry) && !entry?.requiresLogin));
  const advanced = pick("advanced", () => true);

  return [recommended, loggedIn, more, advanced].filter((group) => group.sources.length > 0);
}

