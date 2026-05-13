"use client";

import { useState } from "react";
import { fetchAlbumAssetsPaginated } from "@/modules/album/api/album-api";

export type CircleSelectedAsset = {
  id: string;
  thumbnailUrl: string;
  title: string;
};

type CircleAlbumPickerProps = {
  selectedAssets: CircleSelectedAsset[];
  onChange: (assets: CircleSelectedAsset[]) => void;
};

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-8 w-8">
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

export function CircleAlbumPicker({ selectedAssets, onChange }: CircleAlbumPickerProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [libraryAssets, setLibraryAssets] = useState<CircleSelectedAsset[]>([]);
  const [draftIds, setDraftIds] = useState<string[]>([]);

  const selectedIdSet = new Set(selectedAssets.map((asset) => asset.id));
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {selectedAssets.map((asset) => (
          <div key={asset.id} className="relative">
            <img src={asset.thumbnailUrl} alt={asset.title} className="h-24 w-24 rounded-[18px] object-cover" />
            <button
              type="button"
              onClick={() => removeAsset(asset.id)}
              className="focus-ring absolute right-1 top-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/65 text-sm text-white"
              aria-label={`移除图片 ${asset.title}`}
            >
              ×
            </button>
            <input type="hidden" name="assetIds" value={asset.id} />
          </div>
        ))}

        <button
          type="button"
          onClick={openPicker}
          className="focus-ring flex h-24 w-24 cursor-pointer items-center justify-center rounded-[18px] border border-dashed border-white/16 bg-white/[0.03] text-slate-400 transition-colors duration-200 hover:border-white/28 hover:bg-white/[0.06] hover:text-slate-200"
          aria-label="从相册添加图片"
        >
          <PlusIcon />
        </button>
      </div>

      {open ? (
        <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium text-white">从相册选择图片</p>
              <p className="mt-1 text-xs text-slate-400">先勾选，再点确认，图片就会挂到帖子下方。</p>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="focus-ring btn-secondary min-h-11 px-4 py-2 text-sm">
              关闭
            </button>
          </div>

          {loading ? <p className="mt-4 text-sm text-slate-400">正在读取相册...</p> : null}
          {error ? <p className="mt-4 text-sm text-rose-300">{error}</p> : null}
          {!loading && !error && libraryAssets.length === 0 ? <p className="mt-4 text-sm text-slate-400">相册里暂时没有可选图片。</p> : null}

          {!loading && !error && libraryAssets.length > 0 ? (
            <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
              {libraryAssets.map((asset) => {
                const checked = draftIdSet.has(asset.id);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => toggleDraftAsset(asset.id)}
                    className={`focus-ring relative cursor-pointer overflow-hidden rounded-[18px] border transition-colors duration-200 ${
                      checked ? "border-sky-300/60 shadow-[0_0_0_1px_rgba(125,211,252,0.45)]" : "border-white/10"
                    }`}
                    aria-pressed={checked}
                  >
                    <img src={asset.thumbnailUrl} alt={asset.title} className="aspect-square w-full object-cover" />
                    <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/80 to-transparent px-2 pb-2 pt-6 text-left text-[11px] text-white">
                      {asset.title}
                    </span>
                    <span
                      className={`absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border ${
                        checked ? "border-sky-300/80 bg-sky-400 text-slate-950" : "border-white/30 bg-black/35 text-white"
                      }`}
                    >
                      {checked ? <CheckIcon /> : null}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : null}

          <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setOpen(false)} className="focus-ring btn-secondary min-h-11 px-5 py-2 text-sm">
              取消
            </button>
            <button type="button" onClick={confirmSelection} className="focus-ring btn-primary min-h-11 px-5 py-2 text-sm">
              确认添加
            </button>
          </div>
        </div>
      ) : null}

      {selectedAssets.length > 0 ? <p className="text-xs text-slate-400">已选择 {selectedAssets.length} 张图片</p> : null}
    </div>
  );
}
