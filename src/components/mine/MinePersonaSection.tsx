"use client";

import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineProfile } from "@/modules/mine/api/mine-api";
import { InlineField } from "@/components/mine/InlineField";
import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

function parseCsv(value: string): string[] {
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function MinePersonaSection({ tags }: { tags: string[] }) {
  const field = useAutoSaveField({
    serverValue: tags.join(", "),
    onSave: async (value) => {
      try {
        await patchMineProfile({ identityTags: parseCsv(value) });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    }
  });

  useMineSectionStateReporter("persona", field.state);

  return (
    <section className="surface-base rounded-[30px] p-5 md:p-6">
      <div className="max-w-lg">
        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">身份标签</p>
        <h3 className="mt-2 text-xl font-semibold text-white">别人会怎么认识你</h3>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {parseCsv(field.value).map((tag) => (
          <span key={tag} className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs text-slate-200">
            {tag}
          </span>
        ))}
      </div>

      <div className="mt-4">
        <InlineField
          value={field.value}
          onChange={field.setValue}
          onBlur={field.flush}
          state={field.state}
          errorMessage={field.errorMessage}
          className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-slate-300"
          placeholder="例如：追番, 截图, 收藏"
        />
      </div>
    </section>
  );
}
