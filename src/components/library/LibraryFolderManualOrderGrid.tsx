"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { submitReorderLibraryFolderItemsAction } from "@/app/library/actions";
import { LibraryCard } from "@/components/library/LibraryCard";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { LibraryCardVm } from "@/modules/library/services/library-service";

export function moveLibraryCardBefore(cards: LibraryCardVm[], activeId: string, targetId: string): LibraryCardVm[] {
  if (activeId === targetId) {
    return cards;
  }
  const activeIndex = cards.findIndex((card) => card.id === activeId);
  const targetIndex = cards.findIndex((card) => card.id === targetId);
  if (activeIndex < 0 || targetIndex < 0) {
    return cards;
  }
  const next = [...cards];
  const [active] = next.splice(activeIndex, 1);
  const nextTargetIndex = next.findIndex((card) => card.id === targetId);
  next.splice(nextTargetIndex, 0, active);
  return next;
}

export function moveLibraryCardByOffset(cards: LibraryCardVm[], activeId: string, offset: -1 | 1): LibraryCardVm[] {
  const activeIndex = cards.findIndex((card) => card.id === activeId);
  const targetIndex = activeIndex + offset;
  if (activeIndex < 0 || targetIndex < 0 || targetIndex >= cards.length) {
    return cards;
  }
  const next = [...cards];
  const [active] = next.splice(activeIndex, 1);
  next.splice(targetIndex, 0, active);
  return next;
}

export function LibraryFolderManualOrderGrid({
  module,
  folderId,
  cards
}: {
  module: ModuleType;
  folderId: string;
  cards: LibraryCardVm[];
}) {
  const [orderedCards, setOrderedCards] = useState(cards);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ id: number; ok: boolean; message: string } | null>(null);
  const [savedIds, setSavedIds] = useState(() => cards.map((card) => card.id));
  const [pending, startTransition] = useTransition();
  const orderedIds = useMemo(() => orderedCards.map((card) => card.id), [orderedCards]);
  const dirty = orderedIds.join("|") !== savedIds.join("|");

  useEffect(() => {
    setOrderedCards(cards);
    setSavedIds(cards.map((card) => card.id));
  }, [cards]);

  function saveOrder() {
    const formData = new FormData();
    formData.set("module", module);
    formData.set("folderId", folderId);
    formData.set("ids", JSON.stringify(orderedIds));
    startTransition(async () => {
      const result = await submitReorderLibraryFolderItemsAction({ ok: true, message: "" }, formData);
      if (result.ok) {
        setSavedIds(orderedIds);
      }
      setToast({ id: Date.now(), ok: result.ok, message: result.message });
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">手动顺序 · {orderedCards.length} 项</p>
        <button
          type="button"
          disabled={!dirty || pending}
          onClick={saveOrder}
          className="focus-ring inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-white px-4 text-sm font-medium text-slate-950 transition hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <FaIcon name="check" />
          {pending ? "保存中" : "保存顺序"}
        </button>
      </div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 2xl:grid-cols-6">
        {orderedCards.map((card, index) => (
          <article
            key={card.id}
            draggable
            onDragStart={(event) => {
              setDraggedId(card.id);
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", card.id);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const activeId = draggedId ?? event.dataTransfer.getData("text/plain");
              setOrderedCards((current) => moveLibraryCardBefore(current, activeId, card.id));
              setDraggedId(null);
            }}
            onDragEnd={() => setDraggedId(null)}
            className={`relative transition ${draggedId === card.id ? "opacity-55" : ""}`}
          >
            <div className="absolute left-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-950/75 text-slate-200 shadow-[0_12px_28px_-18px_rgba(15,23,42,0.95)]" title="拖动排序">
              <FaIcon name="grip-lines" className="h-3.5 w-3.5" />
            </div>
            <LibraryCard card={card} inert />
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => setOrderedCards((current) => moveLibraryCardByOffset(current, card.id, -1))}
                className="focus-ring min-h-9 rounded-full border border-white/10 bg-white/[0.04] text-xs text-slate-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
              >
                上移
              </button>
              <button
                type="button"
                disabled={index === orderedCards.length - 1}
                onClick={() => setOrderedCards((current) => moveLibraryCardByOffset(current, card.id, 1))}
                className="focus-ring min-h-9 rounded-full border border-white/10 bg-white/[0.04] text-xs text-slate-200 transition hover:bg-white/[0.08] disabled:cursor-not-allowed disabled:opacity-35"
              >
                下移
              </button>
            </div>
          </article>
        ))}
      </section>
      {toast ? (
        <AutoDismissToast
          key={toast.id}
          kind={toast.ok ? "success" : "error"}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </div>
  );
}
