"use client";

import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineSharePolicy } from "@/modules/mine/api/mine-api";
import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

const SECTION_OPTIONS = ["hero", "persona", "external", "favorites", "scope"] as const;

type ShareSection = (typeof SECTION_OPTIONS)[number];

type SharePolicyValue = {
  enabled: boolean;
  publicSections: ShareSection[];
};

function sharePolicyEqual(left: SharePolicyValue, right: SharePolicyValue): boolean {
  if (left.enabled !== right.enabled) {
    return false;
  }
  if (left.publicSections.length !== right.publicSections.length) {
    return false;
  }
  return left.publicSections.every((section, index) => section === right.publicSections[index]);
}

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

function mapSectionsToApi(sections: ShareSection[]): string[] {
  return sections.map((section) => (section === "hero" ? "profile" : section));
}

export function MineSharePolicyPanel({ enabled, publicSections }: { enabled: boolean; publicSections: string[] }) {
  const initialSections = SECTION_OPTIONS.filter((section) => publicSections.includes(section));
  const field = useAutoSaveField<SharePolicyValue>({
    serverValue: {
      enabled,
      publicSections: initialSections
    },
    onSave: async (value) => {
      try {
        await patchMineSharePolicy({
          enabled: value.enabled,
          publicSections: mapSectionsToApi(value.publicSections)
        });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    },
    isEqual: sharePolicyEqual
  });

  useMineSectionStateReporter("share", field.state);

  const toggleEnabled = () => {
    field.setValue({
      ...field.value,
      enabled: !field.value.enabled
    });
  };

  const toggleSection = (section: ShareSection) => {
    const nextSet = new Set(field.value.publicSections);
    if (nextSet.has(section)) {
      nextSet.delete(section);
    } else {
      nextSet.add(section);
    }
    field.setValue({
      ...field.value,
      publicSections: SECTION_OPTIONS.filter((option) => nextSet.has(option))
    });
  };

  return (
    <section className="surface-base rounded-card p-4">
      <h3 className="text-sm font-semibold text-slate-300">Share Policy</h3>
      <label className="mt-3 flex items-center gap-2 text-sm text-slate-300">
        <input type="checkbox" checked={field.value.enabled} onChange={toggleEnabled} onBlur={field.flush} />
        启用公开页
      </label>

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {SECTION_OPTIONS.map((section) => (
          <label key={section} className="flex items-center gap-2 rounded border border-white/10 px-2 py-1.5 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={field.value.publicSections.includes(section)}
              onChange={() => toggleSection(section)}
              onBlur={field.flush}
            />
            {section}
          </label>
        ))}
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
