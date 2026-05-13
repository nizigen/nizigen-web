"use client";

import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineSharePolicy } from "@/modules/mine/api/mine-api";
import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";

const SECTION_OPTIONS = ["hero", "persona", "favorites", "scope"] as const;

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
    <section className="surface-base rounded-[30px] p-5 md:p-6">
      <div className="max-w-xl">
        <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">对外展示与同步</p>
        <h3 className="mt-2 text-xl font-semibold text-white">公开设置</h3>
      </div>

      <label className="mt-5 flex min-h-12 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-200">
        <input type="checkbox" checked={field.value.enabled} onChange={toggleEnabled} onBlur={field.flush} />
        启用公开资料页
      </label>

      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {SECTION_OPTIONS.map((section) => (
          <label key={section} className="flex min-h-12 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-300">
            <input
              type="checkbox"
              checked={field.value.publicSections.includes(section)}
              onChange={() => toggleSection(section)}
              onBlur={field.flush}
            />
            {section === "hero" ? "身份资料" : section === "persona" ? "身份标签" : section === "favorites" ? "偏好信息" : "内容范围"}
          </label>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-slate-400">
        <p className="text-slate-200">朋友圈头像、昵称和公开资料会一起跟着这里更新。</p>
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
