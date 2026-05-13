"use client";

import { ApiClientError } from "@/lib/api/client";
import { fileToAvatarDataUrl } from "@/lib/image/avatar-data-url";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineProfile } from "@/modules/mine/api/mine-api";
import { MineAvatarUploadField } from "@/components/mine/MineAvatarUploadField";
import { InlineField } from "@/components/mine/InlineField";
import { useMineSectionStateReporter } from "@/components/mine/MinePageShell";
import { pickSectionState } from "@/components/mine/section-state";

type Props = {
  displayName: string;
  avatarUrl?: string;
  headline: string;
  bio: string;
};

function toSaveError(error: unknown): string {
  if (error instanceof ApiClientError) {
    return error.code ?? error.message;
  }
  return "UNKNOWN_ERROR";
}

export function MineHeroSection({ displayName, avatarUrl, headline, bio }: Props) {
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

  const avatarField = useAutoSaveField({
    serverValue: avatarUrl ?? "",
    onSave: async (value) => {
      try {
        await patchMineProfile({ avatarUrl: value || undefined });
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

  const sectionState = pickSectionState([nameField.state, avatarField.state, headlineField.state, bioField.state]);
  useMineSectionStateReporter("hero", sectionState);

  async function handleAvatarSelect(file: File) {
    const dataUrl = await fileToAvatarDataUrl(file);
    avatarField.setValue(dataUrl);
    setTimeout(() => {
      avatarField.flush();
    }, 0);
  }

  return (
    <section className="surface-base rounded-[30px] p-5 md:p-6">
      <div className="grid gap-6 xl:grid-cols-[auto_minmax(0,1fr)]">
        <MineAvatarUploadField
          displayName={nameField.value}
          avatarUrl={avatarField.value}
          state={avatarField.state}
          errorMessage={avatarField.errorMessage}
          onSelectFile={handleAvatarSelect}
        />

        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">昵称</p>
              <InlineField
                value={nameField.value}
                onChange={nameField.setValue}
                onBlur={nameField.flush}
                state={nameField.state}
                errorMessage={nameField.errorMessage}
                className="text-[2rem] font-semibold tracking-tight text-white"
                placeholder="显示名称"
              />
            </div>
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">一句话介绍</p>
              <InlineField
                value={headlineField.value}
                onChange={headlineField.setValue}
                onBlur={headlineField.flush}
                state={headlineField.state}
                errorMessage={headlineField.errorMessage}
                className="text-base text-slate-200"
                placeholder="一句话介绍"
              />
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">简介</p>
            <InlineField
              value={bioField.value}
              onChange={bioField.setValue}
              onBlur={bioField.flush}
              state={bioField.state}
              errorMessage={bioField.errorMessage}
              className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm leading-7 text-slate-300"
              placeholder="写一句你想让别人记住的介绍"
              multiline
            />
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-slate-300">同步到朋友圈头像</span>
            <span className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-slate-300">同步到公开资料</span>
          </div>
        </div>
      </div>
    </section>
  );
}
