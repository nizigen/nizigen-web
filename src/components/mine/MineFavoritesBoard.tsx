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
    <section className="surface-base rounded-[30px] p-5 md:p-6">
      <div className="max-w-xl">
        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">偏好信息</p>
        <h3 className="mt-2 text-xl font-semibold text-white">我偏爱的内容</h3>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.24em] text-slate-500">喜欢的角色</span>
          <input
            value={charactersText}
            onChange={(event) => {
              const next = event.target.value;
              setCharactersText(next);
              updateDraft(next, ipsText, genresText);
            }}
            onBlur={field.flush}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-200 outline-none focus:border-white/25"
            placeholder="逗号分隔的角色名"
          />
        </label>
        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.24em] text-slate-500">喜欢的作品 / IP</span>
          <input
            value={ipsText}
            onChange={(event) => {
              const next = event.target.value;
              setIpsText(next);
              updateDraft(charactersText, next, genresText);
            }}
            onBlur={field.flush}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-200 outline-none focus:border-white/25"
            placeholder="逗号分隔的作品名"
          />
        </label>
        <label className="block">
          <span className="text-[11px] uppercase tracking-[0.24em] text-slate-500">喜欢的类型 / 风格</span>
          <input
            value={genresText}
            onChange={(event) => {
              const next = event.target.value;
              setGenresText(next);
              updateDraft(charactersText, ipsText, next);
            }}
            onBlur={field.flush}
            className="mt-2 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-200 outline-none focus:border-white/25"
            placeholder="逗号分隔的风格标签"
          />
        </label>
      </div>
      {field.state !== "idle" && (
        <p className={`mt-2 text-[10px] ${field.state === "error" ? "text-rose-400" : "text-slate-400"}`}>
          {field.state === "saving" && "保存中..."}
          {field.state === "retrying" && "重试中..."}
          {field.state === "saved" && "已保存"}
          {field.state === "dirty" && "还没写入"}
          {field.state === "error" && (field.errorMessage ?? "保存失败")}
        </p>
      )}
    </section>
  );
}
