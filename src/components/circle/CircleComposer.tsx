"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CircleCreateForm } from "@/app/circle/CircleWriteForms";
import { CircleIdentityAvatar } from "@/components/circle/CircleIdentityAvatar";
import { fetchAlbumAssetsPaginated } from "@/modules/album/api/album-api";
import { patchMineShowcase } from "@/modules/mine/api/mine-api";
import { ModuleType } from "@/domain/entities/common";

function PlusIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`h-6 w-6 transition duration-200 ${open ? "rotate-45" : ""}`}>
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.9" />
    </svg>
  );
}

function PhotoIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h3.35a2 2 0 0 1 1.41.59l.3.29a2 2 0 0 0 1.41.59H17.5A2.5 2.5 0 0 1 20 8v9.5A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-11Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="9" cy="10" r="1.25" fill="currentColor" />
      <path d="m6.8 17 3.4-3.9a1 1 0 0 1 1.5-.03L14 15.5l1.75-1.9a1 1 0 0 1 1.5.03L19 15.7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function TextIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M5 7.5h14M8.5 7.5V18M15.5 7.5V18M7 18h10" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path
        d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11Z"
        fill="none"
        stroke="currentColor"
        strokeLinejoin="round"
        strokeWidth="1.8"
      />
      <circle cx="9" cy="10" r="1.25" fill="currentColor" />
      <path d="m7 16 3.25-3.5a1 1 0 0 1 1.49-.02L14 14.8l1.8-1.96a1 1 0 0 1 1.49.03L19 14.7" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M6 6 18 18M18 6 6 18" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

type CircleBindTarget = {
  module: ModuleType;
  itemId: string;
  title: string;
};

type HeroAsset = {
  assetId?: string;
  thumbnailUrl?: string;
  title?: string;
};

function ComposeModeButton({
  label,
  icon,
  onClick
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-ring flex h-12 w-12 items-center justify-center rounded-full bg-[rgba(20,20,20,0.92)] text-white shadow-[0_14px_30px_rgba(0,0,0,0.32)] transition hover:scale-[1.04]"
      aria-label={label}
      title={label}
    >
      {icon}
    </button>
  );
}

export function CircleComposer({
  actionMessage,
  identity,
  bindTargets = []
}: {
  actionMessage: string | null;
  postCount: number;
  identity: {
    displayName: string;
    avatarUrl?: string | null;
    bio?: string | null;
    heroImage?: string | null;
  };
  bindTargets?: CircleBindTarget[];
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"text" | "image" | null>(null);
  const [albumOpenSignal, setAlbumOpenSignal] = useState(0);
  const [heroPickerOpen, setHeroPickerOpen] = useState(false);
  const [heroAssets, setHeroAssets] = useState<HeroAsset[]>([]);
  const [heroLoading, setHeroLoading] = useState(false);
  const [heroImage, setHeroImage] = useState<HeroAsset | null>(
    identity.heroImage
      ? {
          thumbnailUrl: identity.heroImage,
          title: "circle-hero"
        }
      : null
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroUploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setDialogMode(null);
        setHeroPickerOpen(false);
      }
    }

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function openComposer(mode: "text" | "image") {
    setMenuOpen(false);
    setDialogMode(mode);
    if (mode === "image") {
      setAlbumOpenSignal((current) => current + 1);
    }
  }

  async function persistHero(nextHero: HeroAsset | null) {
    await patchMineShowcase({
      showcase: {
        "circle-hero": nextHero ? [nextHero] : []
      }
    });
  }

  async function handleHeroLocalUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const body = new FormData();
    body.set("file", file);
    const response = await fetch("/api/mine/showcase-upload", {
      method: "POST",
      body
    });
    const payload = (await response.json()) as { data?: { assetId?: string; thumbnailUrl?: string; title?: string } };
    if (!response.ok || !payload.data?.thumbnailUrl) {
      return;
    }
    const nextHero = {
      assetId: payload.data.assetId,
      thumbnailUrl: payload.data.thumbnailUrl,
      title: payload.data.title ?? file.name
    };
    setHeroImage(nextHero);
    await persistHero(nextHero);
    event.target.value = "";
  }

  async function openHeroPicker() {
    setHeroPickerOpen(true);
    if (heroAssets.length > 0 || heroLoading) {
      return;
    }
    setHeroLoading(true);
    try {
      const res = await fetchAlbumAssetsPaginated({
        scope: "active",
        page: 1,
        pageSize: 18,
        sort: "importedAt_desc"
      });
      setHeroAssets(
        res.items
          .filter((asset) => Boolean(asset.thumbnailUrl))
          .map((asset) => ({
            assetId: asset.id,
            thumbnailUrl: asset.thumbnailUrl ?? "",
            title: asset.originalFilename ?? asset.id
          }))
      );
    } finally {
      setHeroLoading(false);
    }
  }

  const currentHeroUrl = heroImage?.thumbnailUrl || identity.heroImage || "/hero.jpg";
  const heroTiles = useMemo(() => heroAssets.slice(0, 18), [heroAssets]);

  return (
    <>
      {actionMessage ? (
        <div className="px-4 pt-2 md:px-6">
          <p data-testid="circle-action-feedback" className={`text-center text-xs ${actionMessage.includes("失败") ? "text-rose-300" : "text-emerald-300"}`}>{actionMessage}</p>
        </div>
      ) : null}

      <section className="relative mx-4 overflow-hidden rounded-[14px] md:mx-6">
        <div
          className="h-[180px] w-full bg-cover bg-center md:h-[220px]"
          style={{ backgroundImage: `linear-gradient(180deg, rgba(7,8,11,0.06), rgba(7,8,11,0.72)), url('${currentHeroUrl}')` }}
        />
        <div className="absolute inset-x-0 bottom-0 flex items-end gap-3 px-4 pb-7 md:px-5 md:pb-8">
          <CircleIdentityAvatar displayName={identity.displayName} avatarUrl={identity.avatarUrl} size="lg" />
          <div className="min-w-0 text-white">
            <p className="text-lg font-semibold">{identity.displayName}</p>
            {identity.bio ? <p className="mt-1 max-w-md text-xs leading-5 text-white/78">{identity.bio}</p> : null}
          </div>
        </div>
        <div className="absolute bottom-4 right-4 pointer-events-auto">
          <button
            type="button"
            onClick={() => void openHeroPicker()}
            className="focus-ring grid h-11 w-11 place-items-center rounded-full bg-[rgba(20,20,20,0.82)] text-white shadow-[0_14px_30px_rgba(0,0,0,0.32)] transition hover:scale-[1.04]"
            aria-label="自选 Hero 图片"
            title="自选 Hero 图片"
          >
            <ImageIcon />
          </button>
          <input
            ref={heroUploadInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={handleHeroLocalUpload}
          />
        </div>
      </section>

      <div className="pointer-events-none fixed bottom-24 right-5 z-30 flex flex-col items-end gap-3 md:bottom-8 md:right-8">
        <div ref={rootRef} className="pointer-events-auto relative flex flex-col items-end gap-3">
          {menuOpen ? (
            <div className="flex items-center gap-3 rounded-full bg-transparent">
              <div className="rounded-full bg-[rgba(16,16,16,0.78)] px-3 py-1 text-xs text-white/88 backdrop-blur-md">图片</div>
              <ComposeModeButton label="发布图片动态" icon={<PhotoIcon />} onClick={() => openComposer("image")} />
            </div>
          ) : null}

          {menuOpen ? (
            <div className="flex items-center gap-3 rounded-full bg-transparent">
              <div className="rounded-full bg-[rgba(16,16,16,0.78)] px-3 py-1 text-xs text-white/88 backdrop-blur-md">文字</div>
              <ComposeModeButton label="发布文字动态" icon={<TextIcon />} onClick={() => openComposer("text")} />
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            className="focus-ring grid h-14 w-14 place-items-center rounded-full bg-[linear-gradient(180deg,#1d1d1f,#09090b)] text-white shadow-[0_18px_40px_rgba(0,0,0,0.4)] transition hover:scale-[1.03]"
            aria-label={menuOpen ? "关闭发布菜单" : "打开发布菜单"}
            aria-expanded={menuOpen}
          >
            <PlusIcon open={menuOpen} />
          </button>
        </div>
      </div>

      {heroPickerOpen ? (
        <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-6">
          <div className="flex max-h-[82vh] w-full max-w-4xl flex-col bg-[#0b1120] p-4 sm:rounded-[18px] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-white">为朋友圈选择封面图</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => heroUploadInputRef.current?.click()}
                  className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-xs text-white"
                >
                  <ImageIcon />
                  本地上传
                </button>
                <button type="button" onClick={() => setHeroPickerOpen(false)} className="focus-ring rounded-full bg-white/[0.06] px-3 py-2 text-sm text-slate-300">
                  关闭
                </button>
              </div>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto">
              {heroLoading ? <p className="text-sm text-slate-400">正在读取相册...</p> : null}
              {!heroLoading && heroTiles.length === 0 ? <p className="text-sm text-slate-400">相册里暂时没有可用图片。</p> : null}
              {!heroLoading && heroTiles.length > 0 ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {heroTiles.map((asset) => (
                    <button
                      key={asset.assetId ?? asset.thumbnailUrl}
                      type="button"
                      onClick={async () => {
                        setHeroImage(asset);
                        setHeroPickerOpen(false);
                        await persistHero(asset);
                      }}
                      className="focus-ring overflow-hidden rounded-[10px]"
                    >
                      <img src={asset.thumbnailUrl} alt={asset.title ?? "Hero 图"} className="aspect-square w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {dialogMode ? (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] md:items-center md:p-6">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="circle-compose-title"
            className="w-full max-w-2xl bg-[#111214] text-white md:overflow-hidden md:rounded-[20px]"
          >
            <div className="flex items-center justify-between px-5 py-4 md:px-6">
              <h2 id="circle-compose-title" className="text-base font-medium text-white">
                {dialogMode === "image" ? "发图片动态" : "发文字动态"}
              </h2>
              <button
                type="button"
                onClick={() => setDialogMode(null)}
                className="focus-ring grid h-9 w-9 place-items-center rounded-full text-slate-300 transition hover:bg-white/[0.06] hover:text-white"
                aria-label="关闭动态编辑器"
              >
                <CloseIcon />
              </button>
            </div>

            <div className="px-5 pb-5 md:px-6 md:pb-6">
              <CircleCreateForm
                mode={dialogMode}
                autoOpenAlbumSignal={dialogMode === "image" ? albumOpenSignal : 0}
                bindTargets={bindTargets}
                onCancel={() => setDialogMode(null)}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
