"use client";

import { ApiClientError } from "@/lib/api/client";
import { fileToAvatarDataUrl } from "@/lib/image/avatar-data-url";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { patchMineProfile } from "@/modules/mine/api/mine-api";
import { MineAvatarUploadField } from "@/components/mine/MineAvatarUploadField";
import { InlineField } from "@/components/mine/InlineField";
import { useMinePreviewUpdater, useMineSectionStateReporter } from "@/components/mine/MinePageShell";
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
  const setPreview = useMinePreviewUpdater();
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
    setPreview?.((prev) => ({ ...prev, avatarUrl: dataUrl }));
    setTimeout(() => {
      avatarField.flush();
    }, 0);
  }

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.018))] px-5 py-10 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.34)] backdrop-blur-[18px] md:min-h-[500px] md:px-8 md:py-12">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_12%,rgba(130,143,255,0.18),transparent_22%),radial-gradient(circle_at_32%_22%,rgba(113,112,255,0.10),transparent_18%),radial-gradient(circle_at_70%_20%,rgba(121,182,255,0.08),transparent_18%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))]" />
      <div className="relative mx-auto flex w-full max-w-[1280px] flex-col items-center gap-4 text-center">
        <MineAvatarUploadField
          displayName={nameField.value}
          avatarUrl={avatarField.value}
          state={avatarField.state}
          errorMessage={avatarField.errorMessage}
          onSelectFile={handleAvatarSelect}
        />

        <div className="flex flex-wrap items-center justify-center gap-2 text-[12px] text-[#d0d6e0]">
          <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">同步到朋友圈身份</span>
          <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5">同步到公开资料页</span>
        </div>

        <InlineField
          value={nameField.value}
          onChange={(value) => {
            nameField.setValue(value);
            setPreview?.((prev) => ({ ...prev, displayName: value }));
          }}
          onBlur={nameField.flush}
          state={nameField.state}
          errorMessage={nameField.errorMessage}
          className="mx-auto max-w-[780px] text-center text-[2.8rem] font-semibold tracking-[-0.05em] text-[#f7f8ff] drop-shadow-[0_8px_26px_rgba(0,0,0,0.38)] md:text-[4.3rem]"
          placeholder="显示名称"
        />

        <InlineField
          value={headlineField.value}
          onChange={(value) => {
            headlineField.setValue(value);
            setPreview?.((prev) => ({ ...prev, headline: value }));
          }}
          onBlur={headlineField.flush}
          state={headlineField.state}
          errorMessage={headlineField.errorMessage}
          containerClassName="mx-auto w-full md:w-[80%]"
          className="text-center text-[1.2rem] font-medium leading-[1.35] tracking-[-0.02em] text-[#d9deea] md:text-[1.75rem]"
          placeholder="把爱和审美都投给会发光的角色，也认真记录每一次心动结果。"
        />

        <InlineField
          value={bioField.value}
          onChange={(value) => {
            bioField.setValue(value);
            setPreview?.((prev) => ({ ...prev, bio: value }));
          }}
          onBlur={bioField.flush}
          state={bioField.state}
          errorMessage={bioField.errorMessage}
          containerClassName="mx-auto w-full md:w-[80%]"
          className="min-h-[112px] px-2 py-2 text-center text-[15px] leading-[1.85] text-[#b8c0ce] md:px-4"
          placeholder="主追角色关系感、成长型主角和有明确美术风格的作品。"
          multiline
        />
      </div>
    </section>
  );
}
