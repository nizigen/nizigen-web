"use client";

import { useEffect, useState } from "react";
import { fetchAlbumAssetsPaginated } from "@/modules/album/api/album-api";

export type CircleSelectedAsset = {
  id: string;
  thumbnailUrl: string;
  title: string;
};

type CircleAlbumPickerProps = {
  selectedAssets: CircleSelectedAsset[];
  onChange: (assets: CircleSelectedAsset[]) => void;
  autoOpenSignal?: number;
};

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path d="m5 12.5 4 4L19 7.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
    </svg>
  );
}

export function CircleAlbumPicker({ selectedAssets, onChange, autoOpenSignal = 0 }: CircleAlbumPickerProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [libraryAssets, setLibraryAssets] = useState<CircleSelectedAsset[]>([]);
  const [draftIds, setDraftIds] = useState<string[]>([]);

  const draftIdSet = new Set(draftIds);

  async function openPicker() {
    setDraftIds(selectedAssets.map((asset) => asset.id));
    setOpen(true);

    if (libraryAssets.length > 0 || loading) {
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetchAlbumAssetsPaginated({
        scope: "active",
        page: 1,
        pageSize: 24,
        sort: "importedAt_desc"
      });
      setLibraryAssets(
        res.items
          .filter((asset) => Boolean(asset.thumbnailUrl))
          .map((asset) => ({
            id: asset.id,
            thumbnailUrl: asset.thumbnailUrl ?? "",
            title: asset.originalFilename ?? asset.id
          }))
      );
    } catch (pickerError) {
      setError(pickerError instanceof Error ? pickerError.message : "加载相册失败");
    } finally {
      setLoading(false);
    }
  }

  function toggleDraftAsset(id: string) {
    setDraftIds((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  }

  function confirmSelection() {
    const nextAssets = libraryAssets.filter((asset) => draftIdSet.has(asset.id));
    onChange(nextAssets);
    setOpen(false);
  }

  function removeAsset(id: string) {
    onChange(selectedAssets.filter((asset) => asset.id !== id));
  }

  useEffect(() => {
    if (autoOpenSignal <= 0) {
      return;
    }
    void openPicker();
  }, [autoOpenSignal]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {selectedAssets.map((asset) => (
          <div key={asset.id} className="relative">
            <img src={asset.thumbnailUrl} alt={asset.title} className="h-24 w-24 rounded-[10px] object-cover" />
            <button
              type="button"
              onClick={() => removeAsset(asset.id)}
              className="focus-ring absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-xs text-white"
              aria-label={`移除图片 ${asset.title}`}
            >
              ×
            </button>
          </div>
        ))}

        <button
          type="button"
          onClick={openPicker}
          className="focus-ring inline-flex h-10 items-center gap-2 rounded-full bg-white/[0.06] px-4 text-sm text-slate-300 transition hover:bg-white/[0.1]"
          aria-label="从相册添加图片"
        >
          <PlusIcon />
          从相册选
        </button>
      </div>

      {selectedAssets.length > 0 ? <p className="text-xs text-slate-500">已选择 {selectedAssets.length} 张图片</p> : null}

      {open ? (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/65 p-0 sm:items-center sm:p-6">
          <div className="flex max-h-[80vh] w-full max-w-4xl flex-col bg-[#0b1120] p-4 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.95)] sm:rounded-[18px] sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-white">从相册选择图片</p>
                <p className="mt-1 text-xs text-slate-500">这里单独挑图，不把主编辑层撑得太厚。</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} className="focus-ring rounded-full bg-white/[0.06] px-3 py-2 text-sm text-slate-300">
                关闭
              </button>
            </div>

            <div className="mt-4 flex-1 overflow-y-auto pr-1">
              {loading ? <p className="text-sm text-slate-400">正在读取相册...</p> : null}
              {error ? <p className="text-sm text-rose-300">{error}</p> : null}
              {!loading && !error && libraryAssets.length === 0 ? <p className="text-sm text-slate-400">相册里暂时没有可选图片。</p> : null}

              {!loading && !error && libraryAssets.length > 0 ? (
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {libraryAssets.map((asset) => {
                    const checked = draftIdSet.has(asset.id);
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        onClick={() => toggleDraftAsset(asset.id)}
                        className={`focus-ring relative overflow-hidden rounded-[10px] transition ${
                          checked ? "shadow-[0_0_0_1px_rgba(125,211,252,0.45)]" : ""
                        }`}
                        aria-pressed={checked}
                      >
                        <img src={asset.thumbnailUrl} alt={asset.title} className="aspect-square w-full object-cover" />
                        <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/80 to-transparent px-2 pb-2 pt-6 text-left text-[11px] text-white">
                          {asset.title}
                        </span>
                        <span
                          className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full ${
                            checked ? "bg-sky-400 text-slate-950" : "bg-black/35 text-white"
                          }`}
                        >
                          {checked ? <CheckIcon /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>

            <div className="mt-4 flex items-center justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} className="focus-ring rounded-full bg-white/[0.06] px-4 py-2 text-sm text-slate-300">
                取消
              </button>
              <button type="button" onClick={confirmSelection} className="focus-ring rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
                确认添加
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
