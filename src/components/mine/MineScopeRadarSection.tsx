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
    <section className="surface-base rounded-card p-4">
      <h3 className="text-sm font-semibold text-slate-300">Scope</h3>
      <div className="mt-3 space-y-2">
        {Object.entries(radarScores).map(([key, score]) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{key}</span>
              <span>{score}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/10">
              <div className="h-full rounded-full bg-cyan-400/70" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4">
        <p className="mb-1 text-[10px] uppercase tracking-wider text-slate-500">Scope Tags</p>
        <InlineField
          value={scopeTagsField.value}
          onChange={scopeTagsField.setValue}
          onBlur={scopeTagsField.flush}
          state={scopeTagsField.state}
          errorMessage={scopeTagsField.errorMessage}
          className="rounded-lg border border-white/10 px-3 py-2 text-sm"
          placeholder="逗号分隔的范围标签"
        />
      </div>
    </section>
  );
}
