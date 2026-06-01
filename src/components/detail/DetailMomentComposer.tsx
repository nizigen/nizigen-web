"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { submitDetailMomentAction, type DetailFormState } from "@/app/detail/actions";
import { CircleAlbumPicker, type CircleSelectedAsset } from "@/components/circle/CircleAlbumPicker";
import { ModuleType } from "@/domain/entities/common";
import { clearDetailMomentDraft, getDetailMomentDraft, saveDetailMomentDraft } from "@/modules/detail/local/detail-moment-drafts";

const initialState: DetailFormState = {
  ok: false,
  message: ""
};

type LocalDraft = {
  id: string;
  file: File;
  previewUrl: string;
  caption: string;
  dataUrl: string;
};

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path d="M12 16V6m0 0-4 4m4-4 4 4M5 18h14" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
    </svg>
  );
}

export function DetailMomentComposer({
  module,
  id,
  title,
  defaultEpisode,
  episodeOptions
}: {
  module: ModuleType;
  id: string;
  title: string;
  defaultEpisode?: number | null;
  episodeOptions: Array<{ value: string; label: string }>;
}) {
  const router = useRouter();
  const detailModule = module as Exclude<ModuleType, "circle">;
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [contentText, setContentText] = useState("");
  const [draftReady, setDraftReady] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [selectedAssets, setSelectedAssets] = useState<CircleSelectedAsset[]>([]);
  const [captions, setCaptions] = useState<Record<string, string>>({});
  const [selectedEpisode, setSelectedEpisode] = useState(defaultEpisode ? String(defaultEpisode) : "");
  const [syncToCircle, setSyncToCircle] = useState(false);
  const [localDrafts, setLocalDrafts] = useState<LocalDraft[]>([]);
  const [state, action] = useActionState(submitDetailMomentAction, initialState);

  useEffect(() => {
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!state.ok) {
      return;
    }
    clearDetailMomentDraft(detailModule, id);
    setOpen(false);
    setContentText("");
    setDraftReady(false);
    setSelectedAssets([]);
    setCaptions({});
    setSelectedEpisode(defaultEpisode ? String(defaultEpisode) : "");
    setSyncToCircle(false);
    setLocalDrafts((current) => {
      current.forEach((draft) => URL.revokeObjectURL(draft.previewUrl));
      return [];
    });
    router.refresh();
  }, [defaultEpisode, detailModule, id, router, state.ok]);

  useEffect(() => {
    if (!open) {
      setDraftReady(false);
      return;
    }
    const draft = getDetailMomentDraft(detailModule, id);
    if (draft) {
      setContentText(draft.contentText);
      setSelectedEpisode(draft.selectedEpisode || (defaultEpisode ? String(defaultEpisode) : ""));
      setSyncToCircle(draft.syncToCircle);
    }
    setDraftReady(true);
  }, [defaultEpisode, detailModule, id, open]);

  useEffect(() => {
    if (!open || !draftReady) {
      return;
    }
    saveDetailMomentDraft(detailModule, id, {
      contentText,
      selectedEpisode,
      syncToCircle
    });
  }, [contentText, detailModule, draftReady, id, open, selectedEpisode, syncToCircle]);

  const attachmentsJson = useMemo(
    () =>
      JSON.stringify(
        selectedAssets.map((asset) => ({
          assetId: asset.id,
          thumbnailUrl: asset.thumbnailUrl,
          caption: captions[asset.id]?.trim() || undefined
        }))
      ),
    [captions, selectedAssets]
  );

  const localUploadDraftsJson = useMemo(
    () =>
      JSON.stringify(
        localDrafts.map((draft) => ({
          filename: draft.file.name,
          mimeType: draft.file.type,
          sizeBytes: draft.file.size,
          dataUrl: draft.dataUrl,
          caption: draft.caption.trim() || undefined
        }))
      ),
    [localDrafts]
  );

  const anchorJson = useMemo(() => {
    const payload: Record<string, unknown> = {
      type: "manual-note"
    };
    if (selectedEpisode) {
      payload.episode = Number.parseInt(selectedEpisode, 10);
      payload.label = `第 ${selectedEpisode} 话`;
    }
    return JSON.stringify(payload);
  }, [selectedEpisode]);

  async function fileToDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          resolve(reader.result);
          return;
        }
        reject(new Error("READ_FILE_FAILED"));
      };
      reader.onerror = () => reject(new Error("READ_FILE_FAILED"));
      reader.readAsDataURL(file);
    });
  }

  async function handleLocalFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) {
      return;
    }
    const nextDrafts = await Promise.all(
      Array.from(fileList).map(async (file, index) => ({
        id: `${Date.now()}-${index}-${file.name}`,
        file,
        previewUrl: URL.createObjectURL(file),
        caption: "",
        dataUrl: await fileToDataUrl(file)
      }))
    );
    setLocalDrafts((current) => [...current, ...nextDrafts]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function removeLocalDraft(id: string) {
    setLocalDrafts((current) => {
      const target = current.find((entry) => entry.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return current.filter((entry) => entry.id !== id);
    });
  }

  return (
    <div className="shrink-0 space-y-2" data-hydrated={hydrated ? "true" : "false"} data-testid="detail-moment-composer">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/[0.08] text-slate-200 transition hover:bg-white/[0.14]"
          aria-label="添加感想"
        >
          <PlusIcon />
        </button>
      </div>

      {state.message && !open ? (
        <p className={`max-w-28 text-right text-xs leading-5 ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p>
      ) : null}

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-3 sm:items-center sm:p-6">
          <div className="flex max-h-[88vh] w-full max-w-3xl flex-col rounded-[30px] bg-[#0b1120] p-4 shadow-[0_24px_80px_-36px_rgba(15,23,42,0.95)] sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-white">记录这一刻的感想</h3>
                <p className="mt-2 text-sm leading-7 text-slate-500">写一句反应，选集数，配图可以从相册选，也可以直接从本地上传。</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="focus-ring rounded-full bg-white/[0.06] px-3 py-2 text-sm text-slate-300"
              >
                关闭
              </button>
            </div>

            <form action={action} className="mt-5 flex min-h-0 flex-1 flex-col">
              <input type="hidden" name="module" value={module} />
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="itemTitle" value={title} />
              <input type="hidden" name="attachments" value={attachmentsJson} />
              <input type="hidden" name="anchor" value={anchorJson} />
              <input type="hidden" name="localUploadDrafts" value={localUploadDraftsJson} />

              <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
                <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_220px]">
                  <label className="block">
                    <span className="text-sm text-slate-300">这次想记点什么</span>
                    <textarea
                      id="detail-moment-content"
                      aria-label="content"
                      name="contentText"
                      value={contentText}
                      onChange={(event) => setContentText(event.target.value)}
                      rows={5}
                      className="focus-ring mt-2 w-full rounded-[24px] bg-white/[0.04] px-4 py-4 text-base leading-8 text-slate-200 outline-none"
                      placeholder="例如：这一话终于把压着的情绪炸出来了，镜头一收我就知道要起飞。"
                    />
                  </label>

                  <label className="block">
                    <span className="text-sm text-slate-300">关联到哪一话</span>
                    <select
                      value={selectedEpisode}
                      onChange={(event) => setSelectedEpisode(event.target.value)}
                      className="focus-ring mt-2 h-11 w-full rounded-full bg-white/[0.06] px-4 text-sm text-slate-100 outline-none"
                    >
                      <option value="">先不关联集数</option>
                      {episodeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-2 text-xs leading-6 text-slate-500">发出去后会直接同步到这部作品对应的系统相册上下文里。</p>
                  </label>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="focus-ring inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-4 py-2 text-sm text-slate-300"
                    >
                      <UploadIcon />
                      本地上传
                    </button>
                    <CircleAlbumPicker selectedAssets={selectedAssets} onChange={setSelectedAssets} />
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(event) => {
                      void handleLocalFiles(event.target.files);
                    }}
                  />
                  <p className="text-xs leading-6 text-slate-500">本地上传的图片会先落到相册，再随这条感想自动挂进当前模块的系统相册。</p>
                </div>

                <label className="flex items-start gap-3 rounded-[22px] bg-white/[0.03] p-3">
                  <input
                    type="checkbox"
                    name="syncToCircle"
                    checked={syncToCircle}
                    onChange={(event) => setSyncToCircle(event.target.checked)}
                    className="mt-1 h-4 w-4 rounded border-white/20 bg-transparent text-sky-300"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-slate-100">同步到朋友圈</span>
                    <span className="mt-1 block text-xs leading-6 text-slate-500">
                      会同时生成一条绑定《{title}》的动态，图片会沿用这条感想选择的相册素材。
                    </span>
                  </span>
                </label>

                {localDrafts.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {localDrafts.map((draft, index) => (
                      <div key={draft.id} className="rounded-[22px] bg-white/[0.03] p-3">
                        <div className="flex gap-3">
                          <img src={draft.previewUrl} alt={draft.file.name} className="h-20 w-20 rounded-xl object-cover" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-3">
                              <p className="truncate text-sm font-medium text-slate-100">{draft.file.name}</p>
                              <button
                                type="button"
                                onClick={() => removeLocalDraft(draft.id)}
                                className="focus-ring rounded-full bg-white/[0.06] px-2 py-1 text-xs text-slate-300"
                              >
                                移除
                              </button>
                            </div>
                            <textarea
                              value={draft.caption}
                              onChange={(event) =>
                                setLocalDrafts((current) =>
                                  current.map((entry, currentIndex) =>
                                    currentIndex === index ? { ...entry, caption: event.target.value } : entry
                                  )
                                )
                              }
                              rows={3}
                              className="focus-ring mt-2 w-full rounded-xl bg-white/[0.04] px-3 py-2 text-sm leading-7 text-slate-200 outline-none"
                              placeholder="给这张图写一句图注"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {selectedAssets.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selectedAssets.map((asset) => (
                      <label key={asset.id} className="rounded-[22px] bg-white/[0.03] p-3">
                        <div className="flex gap-3">
                          <img src={asset.thumbnailUrl} alt={asset.title} className="h-20 w-20 rounded-xl object-cover" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-100">{asset.title}</p>
                            <textarea
                              value={captions[asset.id] ?? ""}
                              onChange={(event) => setCaptions((current) => ({ ...current, [asset.id]: event.target.value }))}
                              rows={3}
                              className="focus-ring mt-2 w-full rounded-xl bg-white/[0.04] px-3 py-2 text-sm leading-7 text-slate-200 outline-none"
                              placeholder="给这张图写一句图注"
                            />
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-white/6 pt-4">
                <div>{state.message ? <p className={`text-sm ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p> : null}</div>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={() => setOpen(false)} className="focus-ring rounded-full bg-white/[0.06] px-4 py-2 text-sm text-slate-300">
                    取消
                  </button>
                  <button type="submit" className="focus-ring rounded-full bg-sky-400 px-4 py-2 text-sm font-medium text-slate-950">
                    发布
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
