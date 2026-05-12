"use client";

import { useState } from "react";
import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineFavorites } from "@/modules/mine/api/mine-api";
import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

type Props = {
  characters: string[];
  ips: string[];
  genres: string[];
};

type FavoritesValue = {
  characters: string[];
  ips: string[];
  genres: string[];
};

function arraysEqual(left: string[], right: string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  return left.every((value, index) => value === right[index]);
}

function favoritesEqual(left: FavoritesValue, right: FavoritesValue): boolean {
  return arraysEqual(left.characters, right.characters) && arraysEqual(left.ips, right.ips) && arraysEqual(left.genres, right.genres);
}

function parseCsv(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

export function MineFavoritesBoard({ characters, ips, genres }: Props) {
  const [charactersText, setCharactersText] = useState(characters.join(", "));
  const [ipsText, setIpsText] = useState(ips.join(", "));
  const [genresText, setGenresText] = useState(genres.join(", "));
  const field = useAutoSaveField<FavoritesValue>({
    serverValue: { characters, ips, genres },
    onSave: async (value) => {
      try {
        await patchMineFavorites({ favorites: value });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    },
    debounceMs: 800,
    isEqual: favoritesEqual
  });

  useMineSectionStateReporter("favorites", field.state);

  const updateDraft = (nextCharacters: string, nextIps: string, nextGenres: string) => {
    field.setValue({
      characters: parseCsv(nextCharacters),
      ips: parseCsv(nextIps),
      genres: parseCsv(nextGenres)
    });
  };

  return (
    <section className="surface-base rounded-card p-4">
      <h3 className="text-sm font-semibold text-slate-300">Favorites</h3>
      <div className="mt-3 space-y-3">
        <label className="block">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">Characters</span>
          <input
            value={charactersText}
            onChange={(event) => {
              const next = event.target.value;
              setCharactersText(next);
              updateDraft(next, ipsText, genresText);
            }}
            onBlur={field.flush}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
            placeholder="逗号分隔的角色名"
          />
        </label>
        <label className="block">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">IPs</span>
          <input
            value={ipsText}
            onChange={(event) => {
              const next = event.target.value;
              setIpsText(next);
              updateDraft(charactersText, next, genresText);
            }}
            onBlur={field.flush}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
            placeholder="逗号分隔的作品名"
          />
        </label>
        <label className="block">
          <span className="text-[10px] uppercase tracking-wider text-slate-500">Genres</span>
          <input
            value={genresText}
            onChange={(event) => {
              const next = event.target.value;
              setGenresText(next);
              updateDraft(charactersText, ipsText, next);
            }}
            onBlur={field.flush}
            className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none focus:border-white/25"
            placeholder="逗号分隔的风格标签"
          />
        </label>
      </div>
      {field.state !== "idle" && (
        <p className={`mt-2 text-[10px] ${field.state === "error" ? "text-rose-400" : "text-slate-400"}`}>
          {field.state === "saving" && "保存中..."}
          {field.state === "retrying" && "重试中..."}
          {field.state === "saved" && "已保存"}
          {field.state === "dirty" && "未保存"}
          {field.state === "error" && (field.errorMessage ?? "保存失败")}
        </p>
      )}
    </section>
  );
}
