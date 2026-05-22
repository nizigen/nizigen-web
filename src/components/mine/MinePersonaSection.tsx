"use client";

import { useState } from "react";
import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineProfile } from "@/modules/mine/api/mine-api";
import { useMinePreviewUpdater, useMineSectionStateReporter } from "@/components/mine/MinePageShell";

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

function normalizeTags(items: string[]) {
  return items.map((entry) => entry.trim()).filter(Boolean);
}

export function MinePersonaSection({ tags }: { tags: string[] }) {
  const setPreview = useMinePreviewUpdater();
  const field = useAutoSaveField<string[]>({
    serverValue: normalizeTags(tags),
    onSave: async (value) => {
      try {
        await patchMineProfile({ identityTags: normalizeTags(value) });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    },
    isEqual: (left, right) => left.length === right.length && left.every((item, index) => item === right[index])
  });

  const [input, setInput] = useState("");
  useMineSectionStateReporter("persona", field.state);

  function addTag() {
    const value = input.trim();
    if (!value || field.value.includes(value)) {
      return;
    }
    const next = [...field.value, value];
    field.setValue(next);
    setPreview?.((prev) => ({ ...prev, identityTags: next }));
    setInput("");
  }

  function removeTag(tag: string) {
    const next = field.value.filter((item) => item !== tag);
    field.setValue(next);
    setPreview?.((prev) => ({ ...prev, identityTags: next }));
  }

  return (
    <section className="rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-7 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.34)] backdrop-blur-[18px]">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#f7f8ff] drop-shadow-[0_8px_24px_rgba(0,0,0,0.28)]">身份标签</h3>
        </div>
      </div>

      <div className="mb-6 flex flex-wrap gap-3">
        {field.value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.05),rgba(255,255,255,0.02))] px-4 py-2 text-[14px] text-[#d0d6e0]">
            {tag}
            <button
              type="button"
              onClick={() => removeTag(tag)}
              className="focus-ring grid h-[18px] w-[18px] place-items-center rounded-full bg-white/[0.08] text-[11px] text-[#d0d6e0]"
              aria-label={`删除 ${tag}`}
            >
              ×
            </button>
          </span>
        ))}
      </div>

      <input
        value={input}
        onChange={(event) => setInput(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            addTag();
            setTimeout(() => field.flush(), 0);
          }
        }}
        onBlur={() => {
          if (input.trim()) {
            addTag();
          }
          field.flush();
        }}
        className="h-[46px] w-full rounded-[16px] border border-white/10 bg-white/[0.022] px-4 text-[14px] text-[#d0d6e0] outline-none transition focus:border-white/20"
        placeholder="输入身份标签，回车添加，例如：角色关系控 / 结果图整理党"
      />
    </section>
  );
}
