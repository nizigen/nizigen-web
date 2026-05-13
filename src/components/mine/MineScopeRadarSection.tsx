"use client";

import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineScope } from "@/modules/mine/api/mine-api";
import { InlineField } from "@/components/mine/InlineField";
import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

type RadarScores = Record<"anime" | "comic" | "novel" | "game" | "goods", number>;

type Props = {
  radarScores: RadarScores;
  scopeTags: string[];
};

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

const CATEGORY_LABELS: Record<keyof RadarScores, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

export function MineScopeRadarSection({ radarScores, scopeTags }: Props) {
  const scopeTagsField = useAutoSaveField({
    serverValue: scopeTags.join(", "),
    onSave: async (value) => {
      try {
        await patchMineScope({
          scope: {
            radarScores,
            scopeTags: parseCsv(value)
          }
        });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    }
  });

  useMineSectionStateReporter("scope", scopeTagsField.state);

  return (
    <section className="surface-base rounded-[30px] p-5 md:p-6">
      <div className="max-w-xl">
        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">内容范围</p>
        <h3 className="mt-2 text-xl font-semibold text-white">我主要关注什么</h3>
      </div>

      <div className="mt-5 space-y-3">
        {Object.entries(radarScores).map(([key, score]) => (
          <div key={key} className="space-y-1.5">
            <div className="flex items-center justify-between text-sm text-slate-300">
              <span>{CATEGORY_LABELS[key as keyof RadarScores]}</span>
              <span>{score}</span>
            </div>
            <div className="h-2 rounded-full bg-white/10">
              <div className="h-full rounded-full bg-cyan-400/70" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5">
        <p className="mb-2 text-[11px] uppercase tracking-[0.24em] text-slate-500">范围标签</p>
        <InlineField
          value={scopeTagsField.value}
          onChange={scopeTagsField.setValue}
          onBlur={scopeTagsField.flush}
          state={scopeTagsField.state}
          errorMessage={scopeTagsField.errorMessage}
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300"
          placeholder="例如：剧情党, 角色厨, 收藏向"
        />
      </div>
    </section>
  );
}
