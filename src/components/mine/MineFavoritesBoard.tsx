"use client";

import { useState } from "react";
import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineFavorites } from "@/modules/mine/api/mine-api";
import { useMinePreviewUpdater, useMineSectionStateReporter } from "@/components/mine/MinePageShell";
import type { MineFavoriteItem } from "@/modules/mine/services/mine-service";

type Props = {
  characters: MineFavoriteItem[];
  ips: MineFavoriteItem[];
};

type FavoritesValue = {
  characters: MineFavoriteItem[];
  ips: MineFavoriteItem[];
};

type SearchItem = MineFavoriteItem;

function favoriteItemsEqual(left: MineFavoriteItem[], right: MineFavoriteItem[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((value, index) => {
    const other = right[index];
    return value.id === other.id && value.name === other.name && value.subtitle === other.subtitle && value.imageUrl === other.imageUrl;
  });
}

function favoritesEqual(left: FavoritesValue, right: FavoritesValue): boolean {
  return favoriteItemsEqual(left.characters, right.characters) && favoriteItemsEqual(left.ips, right.ips);
}

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

function getHue(index: number) {
  return index % 3 === 0 ? "purple" : index % 3 === 1 ? "blue" : "pink";
}

function characterArt(hue = "purple") {
  const palette =
    hue === "blue"
      ? ["#B8DDFF", "#6C88FF"]
      : hue === "pink"
        ? ["#FFD0EE", "#BA7FFF"]
        : ["#C8CCFF", "#7A82FF"];

  return (
    <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-[84%] w-[84%] opacity-95 drop-shadow-[0_18px_24px_rgba(0,0,0,0.28)]">
      <defs>
        <linearGradient id={`character-${hue}`} x1="48" y1="34" x2="154" y2="176" gradientUnits="userSpaceOnUse">
          <stop stopColor={palette[0]} />
          <stop offset="1" stopColor={palette[1]} />
        </linearGradient>
      </defs>
      <circle cx="100" cy="100" r="86" fill="rgba(255,255,255,.04)" />
      <path d="M60 90C60 65 76 49 100 49C124 49 140 65 140 90V102C140 127 124 143 100 143C76 143 60 127 60 102V90Z" fill={`url(#character-${hue})`} />
      <path d="M48 166C57 141 75 131 100 131C125 131 143 141 152 166" fill={`url(#character-${hue})`} />
      <path d="M81 86C87 80 93 77 100 77C107 77 113 80 119 86" stroke="#10131B" strokeWidth="5" strokeLinecap="round" />
      <circle cx="86" cy="99" r="4.5" fill="#10131B" />
      <circle cx="114" cy="99" r="4.5" fill="#10131B" />
      <path d="M89 116C94 121 106 121 111 116" stroke="#10131B" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

function workArt(hue = "blue") {
  const palette =
    hue === "purple"
      ? ["rgba(113,112,255,.24)", "rgba(210,155,255,.12)"]
      : hue === "pink"
        ? ["rgba(210,155,255,.22)", "rgba(121,182,255,.12)"]
        : ["rgba(121,182,255,.26)", "rgba(113,112,255,.12)"];

  return (
    <svg viewBox="0 0 200 260" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-[84%] w-[84%] opacity-95 drop-shadow-[0_18px_24px_rgba(0,0,0,0.28)]">
      <rect width="200" height="260" rx="24" fill="rgba(255,255,255,.02)" />
      <rect x="20" y="20" width="160" height="220" rx="18" fill={palette[0]} />
      <rect x="34" y="36" width="132" height="76" rx="14" fill={palette[1]} />
      <rect x="34" y="128" width="100" height="12" rx="6" fill="rgba(255,255,255,.7)" />
      <rect x="34" y="148" width="122" height="12" rx="6" fill="rgba(255,255,255,.46)" />
      <rect x="34" y="170" width="84" height="12" rx="6" fill="rgba(255,255,255,.34)" />
    </svg>
  );
}

function SearchRail({
  title,
  hint,
  count,
  searchPlaceholder,
  searchValue,
  onSearchChange,
  onSearchSubmit,
  results,
  picked,
  kind,
  onPick,
  onRemove
}: {
  title: string;
  hint: string;
  count: number;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  results: SearchItem[];
  picked: MineFavoriteItem[];
  kind: "character" | "work";
  onPick: (item: SearchItem) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <div className="rounded-[22px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-[18px]">
      <div className="mb-4 flex items-start justify-between gap-4 text-[13px] text-[#8a8f98]">
        <div>
          <div className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#62666d]">{title}</div>
          {hint ? <div className="mt-1 text-[14px] leading-[1.6] text-[#8a8f98]">{hint}</div> : null}
        </div>
        <div className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-[#d0d6e0]">{count} / 10</div>
      </div>

      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
        <input
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              onSearchSubmit();
            }
          }}
          className="h-11 rounded-[14px] border border-white/10 bg-white/[0.025] px-4 text-[14px] text-[#d0d6e0] outline-none transition focus:border-white/20"
          placeholder={searchPlaceholder}
        />
        <button type="button" onClick={onSearchSubmit} className="focus-ring inline-flex min-h-11 items-center justify-center rounded-[12px] border border-white/10 bg-[rgba(8,9,10,0.26)] px-4 text-[14px] font-medium text-[#f7f8f8] transition hover:bg-white/10">
          搜索
        </button>
      </div>

      {results.length > 0 ? (
        <div className="mt-4 max-h-[560px] overflow-y-auto pr-2 [scrollbar-color:rgba(210,214,224,0.44)_rgba(255,255,255,0.08)] [scrollbar-width:thin]">
          <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
            {results.map((item, index) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.03] text-left transition hover:-translate-y-0.5 hover:border-white/16"
              >
                <div className={`relative ${kind === "work" ? "aspect-[3/4]" : "aspect-[4/5]"} overflow-hidden bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.16),transparent_20%),linear-gradient(160deg,rgba(113,112,255,0.22),rgba(210,155,255,0.15)_45%,rgba(255,255,255,0.05))]`}>
                  <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.06)_42%,rgba(0,0,0,0.34)_100%)]" />
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="absolute inset-0 h-full w-full object-cover object-top" />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center">{kind === "work" ? workArt(getHue(index)) : characterArt(getHue(index))}</div>
                  )}
                </div>
                <div className="flex flex-col gap-1 px-3 py-3">
                  <div className="text-[13px] font-medium leading-[1.35] text-[#f7f8f8]">{item.name}</div>
                  <div className="text-[11px] leading-[1.4] text-[#62666d]">{item.subtitle ?? "Bangumi 条目"}</div>
                  <button
                    type="button"
                    onClick={() => onPick(item)}
                    className="focus-ring mt-2 inline-flex min-h-9 items-center justify-center rounded-[10px] border border-white/10 bg-white/[0.06] px-3 text-[12px] font-medium text-[#f7f8f8] transition hover:bg-white/[0.1]"
                  >
                    添加到摘要
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="relative mt-4 overflow-hidden">
        <div className="flex gap-3 overflow-x-auto whitespace-nowrap pb-2 pr-2">
          {picked.map((item, index) => (
            <div key={item.id} className={`relative min-w-[160px] max-w-[160px] flex-[0_0_160px] overflow-hidden rounded-[18px] border border-white/10 bg-white/[0.03] ${kind === "work" ? "min-w-[150px] max-w-[150px] flex-[0_0_150px]" : ""}`}>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                className="focus-ring absolute right-2 top-2 z-10 grid h-[22px] w-[22px] place-items-center rounded-full bg-[rgba(8,9,10,0.58)] text-[11px] text-white"
                aria-label={`移除 ${item.name}`}
              >
                ×
              </button>
              <div className={`${kind === "work" ? "aspect-[3/4]" : "aspect-[4/5]"} relative overflow-hidden`}>
                <div className={`h-full w-full ${kind === "work" ? "aspect-[3/4]" : "aspect-[4/5]"} bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.16),transparent_20%),linear-gradient(160deg,rgba(113,112,255,0.22),rgba(210,155,255,0.15)_45%,rgba(255,255,255,0.05))]`}>
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.name} className="absolute inset-0 h-full w-full object-cover object-top" />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center">{kind === "work" ? workArt(getHue(index)) : characterArt(getHue(index))}</div>
                  )}
                </div>
              </div>
              <div className="truncate px-3 py-3 text-[12px] leading-[1.35] text-[#d0d6e0]">{item.name}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MineFavoritesBoard({ characters, ips }: Props) {
  const setPreview = useMinePreviewUpdater();
  const field = useAutoSaveField<FavoritesValue>({
    serverValue: { characters, ips },
    onSave: async (value) => {
      try {
        await patchMineFavorites({ favorites: { ...value, genres: [] } });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    },
    debounceMs: 800,
    isEqual: favoritesEqual
  });

  const [characterQuery, setCharacterQuery] = useState("");
  const [workQuery, setWorkQuery] = useState("");
  const [characterResults, setCharacterResults] = useState<SearchItem[]>([]);
  const [workResults, setWorkResults] = useState<SearchItem[]>([]);

  useMineSectionStateReporter("favorites", field.state);

  async function search(kind: "character" | "work", query: string) {
    const keyword = query.trim();
    if (!keyword) {
      if (kind === "character") {
        setCharacterResults([]);
      } else {
        setWorkResults([]);
      }
      return;
    }

    const response = await fetch(`/api/mine/bangumi-search?kind=${kind}&q=${encodeURIComponent(keyword)}`);
    const payload = (await response.json()) as { items?: SearchItem[] };
    if (kind === "character") {
      setCharacterResults(payload.items ?? []);
      return;
    }
    setWorkResults(payload.items ?? []);
  }

  function addPicked(kind: "character" | "work", item: SearchItem) {
    const current = kind === "character" ? field.value.characters : field.value.ips;
    if (current.some((entry) => entry.id === item.id || entry.name === item.name) || current.length >= 10) {
      return;
    }

    field.setValue({
      ...field.value,
      characters: kind === "character" ? [...field.value.characters, item] : field.value.characters,
      ips: kind === "work" ? [...field.value.ips, item] : field.value.ips
    });
    setPreview?.((prev) => ({
      ...prev,
      favorites: {
        ...prev.favorites,
        characters: kind === "character" ? [...field.value.characters, item] : prev.favorites.characters,
        ips: kind === "work" ? [...field.value.ips, item] : prev.favorites.ips
      }
    }));
  }

  function removePicked(kind: "character" | "work", id: string) {
    const nextCharacters = kind === "character" ? field.value.characters.filter((item) => item.id !== id) : field.value.characters;
    const nextIps = kind === "work" ? field.value.ips.filter((item) => item.id !== id) : field.value.ips;
    field.setValue({
      ...field.value,
      characters: nextCharacters,
      ips: nextIps
    });
    setPreview?.((prev) => ({
      ...prev,
      favorites: {
        ...prev.favorites,
        characters: nextCharacters,
        ips: nextIps
      }
    }));
  }

  return (
    <section className="rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-7 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.34)] backdrop-blur-[18px]">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#f7f8ff] drop-shadow-[0_8px_24px_rgba(0,0,0,0.28)]">口味摘要</h3>
        </div>
      </div>

      <div className="space-y-4">
        <SearchRail
          title="Characters / 喜欢的角色"
          hint="角色会单独成一组横向卡带，公开页里不会再和作品混在一起。"
          count={field.value.characters.length}
          searchPlaceholder="搜索 Bangumi 人物，例如：芙莉莲 / 晓美焰 / 雷姆"
          searchValue={characterQuery}
          onSearchChange={setCharacterQuery}
          onSearchSubmit={() => void search("character", characterQuery)}
          results={characterResults}
          picked={field.value.characters}
          kind="character"
          onPick={(item) => addPicked("character", item)}
          onRemove={(id) => removePicked("character", id)}
        />

        <SearchRail
          title="Works / 喜欢的作品 IP"
          hint="IP 和角色分开放，适合一行横滑浏览，也更像成果页里的收藏带。"
          count={field.value.ips.length}
          searchPlaceholder="搜索 Bangumi 作品，例如：EVA / MyGO!!!!! / 芙莉莲"
          searchValue={workQuery}
          onSearchChange={setWorkQuery}
          onSearchSubmit={() => void search("work", workQuery)}
          results={workResults}
          picked={field.value.ips}
          kind="work"
          onPick={(item) => addPicked("work", item)}
          onRemove={(id) => removePicked("work", id)}
        />
      </div>
    </section>
  );
}
