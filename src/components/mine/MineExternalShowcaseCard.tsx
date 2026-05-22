"use client";

import { useMemo, useState } from "react";
import { patchMineShowcase } from "@/modules/mine/api/mine-api";
import type { MineShowcaseCard } from "@/modules/mine/services/mine-service";
import { useMinePreviewUpdater, useMineSectionStateReporter } from "@/components/mine/MinePageShell";

type Props = {
  cards: MineShowcaseCard[];
};

type UploadedResult = {
  assetId: string;
  name: string;
  previewUrl: string;
};

function getIcon(card: MineShowcaseCard) {
  if (card.kind === "persona_test") {
    return (
      <svg viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
        <rect width="72" height="72" rx="20" fill="#191425" />
        <circle cx="36" cy="36" r="24" fill="url(#g2)" />
        <defs>
          <linearGradient id="g2" x1="18" y1="18" x2="54" y2="54" gradientUnits="userSpaceOnUse">
            <stop stopColor="#D29BFF" />
            <stop offset="1" stopColor="#7CA8FF" />
          </linearGradient>
        </defs>
        <circle cx="36" cy="36" r="11" fill="white" opacity=".18" />
        <circle cx="36" cy="36" r="4" fill="white" />
      </svg>
    );
  }

  if (card.kind === "challenge_score") {
    return (
      <svg viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
        <rect width="72" height="72" rx="20" fill="#111a24" />
        <rect x="14" y="14" width="44" height="44" rx="14" fill="url(#g3)" />
        <defs>
          <linearGradient id="g3" x1="14" y1="14" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop stopColor="#7DB4FF" />
            <stop offset="1" stopColor="#5D6BD2" />
          </linearGradient>
        </defs>
        <path d="M24 45H48" stroke="white" strokeWidth="4" strokeLinecap="round" />
        <path d="M24 36H42" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".92" />
        <path d="M24 27H46" stroke="white" strokeWidth="4" strokeLinecap="round" opacity=".8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" className="h-full w-full">
      <rect width="72" height="72" rx="20" fill="#14182A" />
      <rect x="12" y="12" width="48" height="48" rx="14" fill="url(#g1)" />
      <defs>
        <linearGradient id="g1" x1="16" y1="12" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8C92FF" />
          <stop offset="1" stopColor="#656EFF" />
        </linearGradient>
      </defs>
      <g fill="white" opacity=".92">
        <circle cx="25" cy="24" r="5" />
        <circle cx="47" cy="24" r="5" />
        <circle cx="25" cy="46" r="5" />
        <circle cx="47" cy="46" r="5" />
      </g>
    </svg>
  );
}

function getGallery(uploaded: UploadedResult[], expanded: boolean, onRemove: (assetId: string) => void) {
  const baseClass = expanded ? "grid" : "hidden";
  return (
    <div className={`${baseClass} col-span-2 mt-2 grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-3`}>
      {Array.from({ length: 3 }, (_, index) => {
        const item = uploaded[index];
        if (item) {
          return (
            <div key={item.assetId} className="group relative aspect-[4/5] overflow-hidden rounded-[18px] border border-white/10 bg-black/10">
              <img src={item.previewUrl} alt={item.name} className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.06)_58%,rgba(0,0,0,0.38)_100%)]" />
              <button
                type="button"
                onClick={() => onRemove(item.assetId)}
                className="focus-ring absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full border border-white/16 bg-[rgba(5,6,8,0.68)] text-[18px] leading-none text-white opacity-90 shadow-[0_10px_22px_rgba(0,0,0,0.28)] transition hover:bg-rose-500/85"
                aria-label={`删除第 ${index + 1} 张结果图`}
              >
                ×
              </button>
            </div>
          );
        }

        return (
          <div key={`empty-${index}`} className="grid aspect-[4/5] place-items-center rounded-[18px] border border-dashed border-white/12 bg-white/[0.02] p-4 text-center text-[13px] text-[#62666d]">
            上传结果图 0{index + 1}
          </div>
        );
      })}
    </div>
  );
}

export function MineExternalShowcaseCard({ cards }: Props) {
  const setPreview = useMinePreviewUpdater();
  const [sectionState, setSectionState] = useState<"idle" | "saving" | "error">("idle");
  useMineSectionStateReporter("external", sectionState === "saving" ? "saving" : sectionState === "error" ? "error" : "idle");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [uploadsByCard, setUploadsByCard] = useState<Record<string, UploadedResult[]>>(
    () =>
      Object.fromEntries(
        cards.map((card) => [
          card.id,
          card.uploadedResults.map((entry) => ({
            assetId: entry.assetId,
            name: entry.title,
            previewUrl: entry.thumbnailUrl
          }))
        ])
      )
  );

  const countsByCard = useMemo(
    () =>
      Object.fromEntries(
        cards.map((card) => {
          const count = uploadsByCard[card.id]?.length ?? 0;
          return [card.id, count];
        })
      ),
    [cards, uploadsByCard]
  );

  function openPicker(cardId: string) {
    const input = document.getElementById(`showcase-upload-${cardId}`) as HTMLInputElement | null;
    input?.click();
  }

  async function persistShowcase(nextState: Record<string, UploadedResult[]>) {
    setSectionState("saving");
    try {
      await patchMineShowcase({
        showcase: Object.fromEntries(
          Object.entries(nextState).map(([cardId, entries]) => [
            cardId,
            entries.map((entry) => ({
              assetId: entry.assetId,
              thumbnailUrl: entry.previewUrl,
              title: entry.name
            }))
          ])
        )
      });
      setSectionState("idle");
    } catch {
      setSectionState("error");
    }
  }

  async function handleFileChange(cardId: string, event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []).slice(0, 3);
    if (files.length === 0) {
      event.target.value = "";
      return;
    }

    const nextUploads: UploadedResult[] = [];
    for (const file of files) {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/mine/showcase-upload", {
        method: "POST",
        body
      });
      const payload = (await response.json()) as {
        data?: { assetId?: string; thumbnailUrl?: string; title?: string };
      };
      if (!response.ok || !payload.data?.assetId || !payload.data.thumbnailUrl || !payload.data.title) {
        setSectionState("error");
        event.target.value = "";
        return;
      }
      nextUploads.push({
        assetId: payload.data.assetId,
        name: payload.data.title,
        previewUrl: payload.data.thumbnailUrl
      });
    }

    const nextState = {
      ...uploadsByCard,
      [cardId]: nextUploads
    };
    setUploadsByCard(nextState);
    setPreview?.((prev) => ({
      ...prev,
      showcaseCards: prev.showcaseCards.map((card) =>
        card.id === cardId
          ? {
              ...card,
              uploadedResults: nextUploads.map((entry) => ({
                assetId: entry.assetId,
                thumbnailUrl: entry.previewUrl,
                title: entry.name
              }))
            }
          : card
      )
    }));
    await persistShowcase(nextState);
    event.target.value = "";
  }

  async function removeUploadedResult(cardId: string, assetId: string) {
    const nextUploads = (uploadsByCard[cardId] ?? []).filter((entry) => entry.assetId !== assetId);
    const nextState = {
      ...uploadsByCard,
      [cardId]: nextUploads
    };
    setUploadsByCard(nextState);
    setPreview?.((prev) => ({
      ...prev,
      showcaseCards: prev.showcaseCards.map((card) =>
        card.id === cardId
          ? {
              ...card,
              uploadedResults: nextUploads.map((entry) => ({
                assetId: entry.assetId,
                thumbnailUrl: entry.previewUrl,
                title: entry.name
              }))
            }
          : card
      )
    }));
    await persistShowcase(nextState);
  }

  return (
    <section className="rounded-[28px] border border-white/[0.055] bg-[linear-gradient(180deg,rgba(255,255,255,0.035),rgba(255,255,255,0.018))] p-7 shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_80px_rgba(0,0,0,0.34)] backdrop-blur-[18px]">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h3 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.03em] text-[#f7f8ff] drop-shadow-[0_8px_24px_rgba(0,0,0,0.28)]">测试结果橱窗</h3>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {cards.map((card, index) => {
          const expanded = expandedId === card.id;
          return (
            <article
              key={card.id}
              className="grid gap-4 rounded-[22px] border border-white/10 bg-[linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.018))] p-[18px] lg:grid-cols-[72px_minmax(0,1fr)_132px]"
            >
              <div className="h-[72px] w-[72px] overflow-hidden rounded-[20px] border border-white/10 bg-white/[0.03]">{getIcon(card)}</div>
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-[20px] font-semibold tracking-[-0.02em] text-[#f7f8f8]">{card.title}</h4>
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-[#d0d6e0]">{card.subtitle}</span>
                </div>
                <div className="inline-flex rounded-full border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-[#d0d6e0]">{countsByCard[card.id] ?? 0} / 3</div>
              </div>
              <div className="flex min-w-[132px] flex-col gap-2">
                <a
                  href={card.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring inline-flex min-h-10 items-center justify-center rounded-[12px] border border-white/10 bg-[rgba(8,9,10,0.26)] px-4 text-[14px] font-medium text-[#f7f8f8] transition hover:bg-white/10"
                >
                  打开站点
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setExpandedId(expanded ? null : card.id);
                    openPicker(card.id);
                  }}
                  className="focus-ring inline-flex min-h-10 items-center justify-center rounded-[12px] border border-transparent bg-[var(--brand-0)] px-4 text-[14px] font-medium text-white transition hover:brightness-110"
                >
                  上传结果
                </button>
                <input
                  id={`showcase-upload-${card.id}`}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  multiple
                  className="hidden"
                  onChange={(event) => handleFileChange(card.id, event)}
                />
              </div>
              {getGallery(uploadsByCard[card.id] ?? [], expanded, (assetId) => void removeUploadedResult(card.id, assetId))}
            </article>
          );
        })}
      </div>
    </section>
  );
}
