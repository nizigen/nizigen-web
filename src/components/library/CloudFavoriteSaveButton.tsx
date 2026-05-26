"use client";

import { useActionState } from "react";
import { saveCloudFavoriteToLibraryAction, type LibraryActionState } from "@/app/library/actions";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";
import { DiscoverItem } from "@/modules/discover/core/types";

export function CloudFavoriteSaveButton({ module, item }: { module: ModuleType; item: DiscoverItem }) {
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(saveCloudFavoriteToLibraryAction, {
    ok: true,
    message: ""
  });

  return (
    <form action={action} className="mt-2 space-y-1">
      <input type="hidden" name="module" value={module} />
      <input type="hidden" name="source" value={item.source} />
      <input type="hidden" name="sourceItemId" value={item.sourceItemId} />
      <input type="hidden" name="title" value={item.title} />
      <input type="hidden" name="subtitle" value={item.subtitle ?? ""} />
      <input type="hidden" name="coverUrl" value={item.coverUrl ?? ""} />
      <input type="hidden" name="summary" value={item.summary ?? ""} />
      <input type="hidden" name="tags" value={(item.tags ?? []).join("\n")} />
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-8 w-full items-center justify-center gap-2 rounded-xl border border-sky-300/25 bg-sky-300/12 px-3 py-1.5 text-xs font-medium text-sky-100 transition hover:bg-sky-300/18 disabled:cursor-wait disabled:opacity-60"
      >
        <FaIcon name="file-import" className="h-3.5 w-3.5" />
        {pending ? "保存中" : "保存到本地"}
      </button>
      {state.message ? (
        <p className={`text-[11px] ${state.ok ? "text-emerald-300" : "text-rose-300"}`}>{state.message}</p>
      ) : null}
    </form>
  );
}
