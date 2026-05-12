"use client";

import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineProfile } from "@/modules/mine/api/mine-api";
import { InlineField } from "@/components/mine/InlineField";
import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";
import { pickSectionState } from "@/components/mine/section-state";

type Props = {
  displayName: string;
  headline: string;
  bio: string;
};

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

export function MineHeroSection({ displayName, headline, bio }: Props) {
  const nameField = useAutoSaveField({
    serverValue: displayName,
    onSave: async (value) => {
      try {
        await patchMineProfile({ displayName: value });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    }
  });

  const headlineField = useAutoSaveField({
    serverValue: headline,
    onSave: async (value) => {
      try {
        await patchMineProfile({ headline: value });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    }
  });

  const bioField = useAutoSaveField({
    serverValue: bio,
    onSave: async (value) => {
      try {
        await patchMineProfile({ bio: value });
        return { ok: true };
      } catch (error) {
        return { ok: false, message: toSaveError(error) };
      }
    }
  });

  const sectionState = pickSectionState([nameField.state, headlineField.state, bioField.state]);
  useMineSectionStateReporter("hero", sectionState);

  return (
    <section className="surface-base rounded-card p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/10 text-2xl">
          {(nameField.value.trim().charAt(0) || "我").toUpperCase()}
        </div>
        <div className="flex-1 space-y-1">
          <InlineField
            value={nameField.value}
            onChange={nameField.setValue}
            onBlur={nameField.flush}
            state={nameField.state}
            errorMessage={nameField.errorMessage}
            className="text-lg font-semibold"
            placeholder="显示名称"
          />
          <InlineField
            value={headlineField.value}
            onChange={headlineField.setValue}
            onBlur={headlineField.flush}
            state={headlineField.state}
            errorMessage={headlineField.errorMessage}
            className="text-sm text-slate-400"
            placeholder="一句话介绍"
          />
        </div>
      </div>
      <div className="mt-3">
        <InlineField
          value={bioField.value}
          onChange={bioField.setValue}
          onBlur={bioField.flush}
          state={bioField.state}
          errorMessage={bioField.errorMessage}
          className="text-sm text-slate-500"
          placeholder="个人简介"
          multiline
        />
      </div>
    </section>
  );
}
