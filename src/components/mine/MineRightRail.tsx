"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ApiClientError } from "@/lib/api/client";
import { useAutoSaveField } from "@/hooks/useAutoSaveField";
import { SETTINGS_NAV } from "@/config/nav";
import { patchMineSharePolicy } from "@/modules/mine/api/mine-api";
import type { MineFavoriteItem, MineShowcaseCard } from "@/modules/mine/services/mine-service";
import { useMinePreviewState, useMineSectionStateReporter } from "@/components/mine/MinePageShell";

const SECTION_OPTIONS = ["hero", "persona", "external", "favorites", "scope"] as const;

type ShareSection = (typeof SECTION_OPTIONS)[number];

type SharePolicyValue = {
  enabled: boolean;
  publicSections: ShareSection[];
};

type Props = {
  displayName: string;
  avatarUrl?: string;
  headline: string;
  bio: string;
  identityTags: string[];
  showcaseCards: MineShowcaseCard[];
  favorites: {
    characters: MineFavoriteItem[];
    ips: MineFavoriteItem[];
    genres: string[];
  };
  scope: {
    radarScores: Record<"anime" | "comic" | "novel" | "game" | "goods", number>;
    scopeTags: string[];
  };
  share: {
    enabled: boolean;
    publicSections: string[];
    shareId: string;
  };
};

const CATEGORY_LABELS: Record<keyof Props["scope"]["radarScores"], string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

const POLICY_META: Record<
  ShareSection,
  {
    label: string;
  }
> = {
  hero: {
    label: "身份资料"
  },
  persona: {
    label: "身份标签"
  },
  external: {
    label: "测试结果橱窗"
  },
  favorites: {
    label: "偏好信息"
  },
  scope: {
    label: "内容范围"
  }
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

function pickTop(items: string[], count: number) {
  return items.filter(Boolean).slice(0, count);
}

function getShowcaseUploads(card: MineShowcaseCard) {
  return card.uploadedResults.slice(0, 3).map((entry, index) => ({
    key: `${card.id}-${entry.assetId}-${index}`,
    title: entry.title,
    thumbnailUrl: entry.thumbnailUrl,
    tone: getTone(card)
  }));
}

function getTone(card: MineShowcaseCard) {
  if (card.kind === "persona_test") {
    return "from-[#ffd8ea]/18 via-[#c8ddff]/10 to-transparent";
  }
  if (card.kind === "challenge_score") {
    return "from-[#7dd3fc]/16 via-[#60a5fa]/8 to-transparent";
  }
  return "from-[#c4b5fd]/18 via-[#93c5fd]/10 to-transparent";
}

function getSectionLine(section: ShareSection) {
  return POLICY_META[section].label;
}

function SharePreviewModal({
  open,
  onClose,
  shareId,
  displayName,
  avatarUrl,
  headline,
  bio,
  identityTags,
  showcaseCards,
  favorites,
  scope,
  sharePolicy
}: {
  open: boolean;
  onClose: () => void;
  shareId: string;
  displayName: string;
  avatarUrl?: string;
  headline: string;
  bio: string;
  identityTags: string[];
  showcaseCards: MineShowcaseCard[];
  favorites: Props["favorites"];
  scope: Props["scope"];
  sharePolicy: SharePolicyValue;
}) {
  const visibleSections = useMemo(() => new Set(sharePolicy.publicSections), [sharePolicy.publicSections]);
  const shareChips = pickTop(identityTags, 8);
  const hasVisibleSections = sharePolicy.enabled && sharePolicy.publicSections.length > 0;

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, open]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[rgba(3,4,5,0.62)] px-4 py-5 backdrop-blur-[10px]" onClick={onClose}>
      <div
        className="flex max-h-[90vh] w-full max-w-[1320px] flex-col overflow-auto rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(13,15,20,0.98),rgba(10,11,15,0.98))] shadow-[0_32px_120px_rgba(0,0,0,0.46)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/8 bg-[rgba(13,15,20,0.98)] px-5 py-4">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#62666d]">Public Preview</p>
            <h3 className="mt-1 text-[18px] font-medium text-[#f7f8f8]">完整公开预览页</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="focus-ring inline-flex min-h-10 items-center justify-center rounded-[12px] border border-white/10 bg-[rgba(8,9,10,0.26)] px-4 text-sm text-[#f7f8f8] transition hover:bg-white/10"
            aria-label="关闭完整预览"
          >
            关闭
          </button>
        </div>

        <div className="px-5 py-5">
          {!hasVisibleSections ? (
            <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-6 text-sm leading-7 text-slate-300">
              当前公开资料页未启用，或还没有选择任何公开模块。
            </div>
          ) : (
            <div className="space-y-5">
              {visibleSections.has("hero") && (
                <section className="relative overflow-hidden rounded-[30px] border border-white/10 bg-[linear-gradient(180deg,rgba(10,12,18,0.08),rgba(10,12,18,0.34)),radial-gradient(circle_at_22%_18%,rgba(159,164,255,0.34),transparent_22%),radial-gradient(circle_at_76%_18%,rgba(136,198,255,0.26),transparent_24%),radial-gradient(circle_at_58%_78%,rgba(229,183,255,0.18),transparent_18%),linear-gradient(145deg,#171B2A_0%,#111725_42%,#0C1118_100%)] p-5">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(255,255,255,0.12),transparent_12%),linear-gradient(180deg,rgba(255,255,255,0.04),transparent_16%)]" />
                  <div className="absolute -bottom-[10px] -right-[10px] h-[280px] w-[240px] rotate-[-8deg] rounded-[40px_0_0_0] bg-[linear-gradient(180deg,rgba(215,219,255,0.24),rgba(122,130,255,0.12))] opacity-35 blur-[10px]" />
                  <div className="relative flex h-full flex-col justify-between gap-5">
                    <div className="mt-auto flex flex-col gap-4">
                      <div className="flex items-center gap-4">
                        <div className="h-16 w-16 overflow-hidden rounded-full border border-white/12 bg-white/10 shadow-[0_16px_36px_rgba(0,0,0,0.22)]">
                          <img src={avatarUrl || "/icon.png"} alt={`${displayName} 的公开头像`} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[28px] font-medium leading-none tracking-[-0.03em] text-[#f7f8f8]">{displayName}</div>
                          <div className="mt-1 line-clamp-2 text-[14px] leading-[1.58] text-[#d0d6e0]">{headline}</div>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {shareChips.map((chip) => (
                          <span key={chip} className="rounded-full border border-white/10 bg-white/[0.08] px-3 py-2 text-[12px] text-[#d0d6e0]">
                            {chip}
                          </span>
                        ))}
                      </div>
                      <p className="max-w-2xl text-sm leading-7 text-[#d0d6e0]">{bio}</p>
                    </div>
                  </div>
                </section>
              )}

              <div className="space-y-5">
                {visibleSections.has("external") && (
                  <section className="rounded-[24px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-5">
                    <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#62666d]">Showcase / 测评结果</p>
                    <div className="mt-4 space-y-4">
                      {showcaseCards.map((card) => {
                        const uploads = getShowcaseUploads(card);
                        return (
                          <article key={card.id} className="rounded-[22px] border border-white/10 bg-white/[0.03] p-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <div className="text-[16px] font-medium text-[#f7f8f8]">{card.title}</div>
                                <div className="mt-1 text-[13px] text-[#8a8f98]">{card.subtitle}</div>
                              </div>
                              <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-[#d0d6e0]">{uploads.length} / 3</span>
                            </div>
                            {uploads.length === 0 ? (
                              <div className="mt-4 rounded-[18px] border border-dashed border-white/12 bg-white/[0.02] p-4 text-xs text-[#8a8f98]">这个测试还没有上传结果图。</div>
                            ) : (
                              <div className="mt-4 flex gap-3 overflow-x-auto pb-2">
                                {uploads.map((entry) => (
                                  <div key={entry.key} className={`relative aspect-[4/5] min-w-[180px] flex-[0_0_180px] overflow-hidden rounded-[18px] border border-white/10 bg-[rgba(255,255,255,0.03)] ${entry.tone}`}>
                                    <img src={entry.thumbnailUrl} alt={entry.title} className="absolute inset-0 h-full w-full object-cover object-top" />
                                    <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.12)_42%,rgba(0,0,0,0.44)_100%)]" />
                                    <div className="absolute bottom-3 left-3 right-3 truncate rounded-full border border-white/10 bg-[rgba(8,9,10,0.42)] px-3 py-1 text-[11px] text-[#d0d6e0]">
                                      {entry.title}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  </section>
                )}

                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  {visibleSections.has("persona") && (
                    <section className="rounded-[24px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-5">
                      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#62666d]">Persona / 身份标签</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {identityTags.map((tag) => (
                          <span key={tag} className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-[12px] text-[#d0d6e0]">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </section>
                  )}

                  {visibleSections.has("favorites") && (
                    <section className="rounded-[24px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-5 lg:col-span-2">
                      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#62666d]">Taste / 喜欢的角色与作品</p>
                      <div className="mt-4 space-y-4">
                        <div>
                          <div className="mb-3 text-[13px] text-[#8a8f98]">角色</div>
                          <div className="flex gap-3 overflow-x-auto pb-2">
                            {favorites.characters.slice(0, 6).map((item, index) => (
                              <div key={`${item.id}-${index}`} className="relative aspect-[4/5] min-w-[168px] flex-[0_0_168px] overflow-hidden rounded-[18px] border border-white/10 bg-[linear-gradient(160deg,rgba(113,112,255,0.22),rgba(210,155,255,0.15)_45%,rgba(255,255,255,0.05))]">
                                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="absolute inset-0 h-full w-full object-cover object-top" /> : null}
                                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.12)_60%,rgba(0,0,0,0.44)_100%)]" />
                                <div className="absolute bottom-3 left-3 right-3 truncate rounded-full border border-white/10 bg-[rgba(8,9,10,0.42)] px-3 py-1 text-[11px] text-[#d0d6e0]">
                                  {item.name}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div>
                          <div className="mb-3 text-[13px] text-[#8a8f98]">IP / 作品</div>
                          <div className="flex gap-3 overflow-x-auto pb-2">
                            {favorites.ips.slice(0, 6).map((item, index) => (
                              <div key={`${item.id}-${index}`} className="relative aspect-[3/4] min-w-[158px] flex-[0_0_158px] overflow-hidden rounded-[18px] border border-white/10 bg-[linear-gradient(160deg,rgba(113,112,255,0.22),rgba(210,155,255,0.15)_45%,rgba(255,255,255,0.05))]">
                                {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="absolute inset-0 h-full w-full object-cover object-top" /> : null}
                                <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.12)_60%,rgba(0,0,0,0.44)_100%)]" />
                                <div className="absolute bottom-3 left-3 right-3 truncate rounded-full border border-white/10 bg-[rgba(8,9,10,0.42)] px-3 py-1 text-[11px] text-[#d0d6e0]">
                                  {item.name}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </section>
                  )}

                  {visibleSections.has("scope") && (
                    <section className="rounded-[24px] border border-white/8 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-5">
                      <p className="text-[12px] font-medium uppercase tracking-[0.12em] text-[#62666d]">Heatmap / 内容范围</p>
                      <div className="mt-4 space-y-2">
                        <div className="text-[14px] leading-7 text-[#d0d6e0]">
                          {Object.entries(scope.radarScores)
                            .map(([key, score]) => `${CATEGORY_LABELS[key as keyof Props["scope"]["radarScores"]]} ${score}`)
                            .join(" · ")}
                        </div>
                        <div className="text-[14px] leading-7 text-[#8a8f98]">内容关注浓度会跟随当前编辑状态同步更新。</div>
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/8 px-5 py-4">
          <p className="text-xs text-[#8a8f98]">这是右侧配置驱动的完整公开预览，不影响当前私有编辑页。</p>
          <Link href="/mine/share" className="focus-ring btn-secondary inline-flex min-h-11 items-center px-4 py-2 text-sm">
            打开真实公开页
          </Link>
        </div>
      </div>
    </div>
  );
}

export function MineRightRail({
  displayName,
  avatarUrl,
  headline,
  bio,
  identityTags,
  showcaseCards,
  favorites,
  scope,
  share
}: Props) {
  const preview = useMinePreviewState();
  const initialSections = SECTION_OPTIONS.filter((section) => share.publicSections.includes(section));
  const field = useAutoSaveField<SharePolicyValue>({
    serverValue: {
      enabled: share.enabled,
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
  const [previewOpen, setPreviewOpen] = useState(false);
  const visibleSections = useMemo(() => new Set(field.value.publicSections), [field.value.publicSections]);
  const liveDisplayName = preview?.displayName ?? displayName;
  const liveAvatarUrl = preview?.avatarUrl ?? avatarUrl;
  const liveHeadline = preview?.headline ?? headline;
  const liveBio = preview?.bio ?? bio;
  const liveIdentityTags = preview?.identityTags ?? identityTags;
  const liveFavorites = preview?.favorites ?? favorites;
  const liveScope = preview?.scope ?? scope;
  const liveShowcaseCards = preview?.showcaseCards ?? showcaseCards;
  const shareChips = pickTop(liveIdentityTags, 5);
  const policySummary = field.value.publicSections.map((section) => POLICY_META[section].label);

  useMineSectionStateReporter("share", field.state);

  function toggleEnabled() {
    field.setValue({
      ...field.value,
      enabled: !field.value.enabled
    });
  }

  function toggleSection(section: ShareSection) {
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
  }

  const stateText =
    field.state === "saving"
      ? "公开设置保存中..."
      : field.state === "retrying"
        ? "正在重试..."
        : field.state === "saved"
          ? "公开设置已保存"
          : field.state === "dirty"
            ? "公开设置待保存"
            : field.state === "error"
              ? field.errorMessage ?? "公开设置保存失败"
              : "";

  return (
    <>
      <section className="rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.018))] p-[18px] shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.34)] backdrop-blur-[18px]">
        <div className="mb-3">
          <h3 className="text-[20px] font-semibold tracking-[-0.02em] text-[#f7f8ff]">公开身份预览</h3>
          <p className="mt-1 text-[12px] leading-5 text-[#8a8f98]">头像、昵称和简介会同步到朋友圈与公开资料页。</p>
        </div>

        <div className="overflow-hidden rounded-[28px] border border-white/10 bg-[linear-gradient(180deg,rgba(10,12,18,0.08),rgba(10,12,18,0.34)),radial-gradient(circle_at_22%_18%,rgba(159,164,255,0.34),transparent_22%),radial-gradient(circle_at_76%_18%,rgba(136,198,255,0.26),transparent_24%),radial-gradient(circle_at_58%_78%,rgba(229,183,255,0.18),transparent_18%),linear-gradient(145deg,#171B2A_0%,#111725_42%,#0C1118_100%)] p-4">
          <div className="flex h-full flex-col gap-5">
            <div className="mt-auto flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 overflow-hidden rounded-full border border-white/12 bg-white/10 shadow-[0_16px_36px_rgba(0,0,0,0.22)]">
                  <img src={liveAvatarUrl || "/icon.png"} alt={`${liveDisplayName} 的分享卡头像`} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="text-[24px] font-medium leading-none tracking-[-0.03em] text-[#f7f8f8]">{liveDisplayName}</div>
                  <div className="mt-1 line-clamp-2 text-[13px] leading-[1.58] text-[#d0d6e0]">{liveHeadline}</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {shareChips.map((chip) => (
                  <span key={chip} className="rounded-full border border-white/10 bg-white/[0.08] px-3 py-2 text-[12px] text-[#d0d6e0]">
                    {chip}
                  </span>
                ))}
              </div>

              <button type="button" onClick={() => setPreviewOpen(true)} className="focus-ring btn-primary inline-flex min-h-10 items-center justify-center px-4 text-sm">
                打开完整预览
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link
            href="/album"
            className="focus-ring rounded-[16px] border border-white/10 bg-white/[0.035] px-3 py-3 text-sm text-[#d0d6e0] transition hover:bg-white/[0.07]"
          >
            <span className="block font-medium text-[#f7f8f8]">身份素材</span>
            <span className="mt-1 block text-[11px] leading-4 text-[#8a8f98]">进入相册整理</span>
          </Link>
          <Link
            href="/circle"
            className="focus-ring rounded-[16px] border border-white/10 bg-white/[0.035] px-3 py-3 text-sm text-[#d0d6e0] transition hover:bg-white/[0.07]"
          >
            <span className="block font-medium text-[#f7f8f8]">公开动态</span>
            <span className="mt-1 block text-[11px] leading-4 text-[#8a8f98]">进入朋友圈</span>
          </Link>
        </div>
      </section>

      <section className="rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.018))] p-[18px] shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.34)] backdrop-blur-[18px]">
        <div>
          <h3 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.02em] text-[#f7f8ff]">公开展示设置</h3>
          <p className="mt-1 text-[12px] leading-5 text-[#8a8f98]">控制公开资料页展示哪些身份片段，不影响私人记录。</p>
        </div>

        <div className="mt-5 flex items-center justify-between gap-4 rounded-[16px] border border-white/10 bg-white/[0.03] px-4 py-3">
          <div>
            <div className="text-[15px] font-medium text-[#f7f8f8]">启用公开资料页</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={field.value.enabled}
            onClick={toggleEnabled}
            onBlur={field.flush}
            className={`focus-ring inline-flex h-[30px] w-[52px] items-center rounded-full p-[3px] transition ${
              field.value.enabled ? "justify-end bg-[rgba(113,112,255,0.28)]" : "justify-start bg-white/[0.08]"
            }`}
          >
            <span className="h-6 w-6 rounded-full bg-white shadow-[0_4px_12px_rgba(0,0,0,0.24)]" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {SECTION_OPTIONS.map((section) => {
            const active = visibleSections.has(section);
            return (
              <button
                key={section}
                type="button"
                onClick={() => toggleSection(section)}
                onBlur={field.flush}
                className={`focus-ring inline-flex items-center gap-2 rounded-full border px-3 py-2 text-[12px] text-[#d0d6e0] transition ${
                  active
                    ? "border-[rgba(113,112,255,0.34)] bg-[rgba(113,112,255,0.16)] text-[#dfe2ff]"
                    : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                }`}
                aria-pressed={active}
              >
                {POLICY_META[section].label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 rounded-[16px] border border-white/10 bg-white/[0.03] p-4 text-sm leading-6 text-[#8a8f98]">
          <p className="text-[#d0d6e0]">
            {field.value.enabled
              ? `当前公开：${policySummary.length > 0 ? policySummary.join("、") : "暂未选择任何模块"}`
              : "当前未启用公开资料页"}
          </p>
          {field.value.publicSections.length > 0 ? <p className="mt-2 text-xs text-[#62666d]">{field.value.publicSections.map(getSectionLine).join(" · ")}</p> : null}
        </div>

        {stateText ? <div className={`mt-3 text-[11px] ${field.state === "error" ? "text-rose-400" : "text-[#62666d]"}`}>{stateText}</div> : null}
      </section>

      <section className="rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.015))] p-[18px] shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.28)] backdrop-blur-[18px]">
        <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[#f7f8ff]">偏好与备份</h3>
        <p className="mt-1 text-[12px] leading-5 text-[#8a8f98]">通知、备份和高级能力边界放在这里，不占用底部主入口。</p>
        <Link
          href={SETTINGS_NAV.href}
          className="focus-ring mt-4 inline-flex min-h-10 w-full items-center justify-center rounded-[14px] border border-white/10 bg-white/[0.045] px-4 text-sm font-medium text-[#f7f8f8] transition hover:bg-white/[0.08]"
        >
          打开设置
        </Link>
      </section>

      <SharePreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        shareId={share.shareId}
        displayName={liveDisplayName}
        avatarUrl={liveAvatarUrl}
        headline={liveHeadline}
        bio={liveBio}
        identityTags={liveIdentityTags}
        showcaseCards={liveShowcaseCards}
        favorites={liveFavorites}
        scope={liveScope}
        sharePolicy={field.value}
      />
    </>
  );
}
