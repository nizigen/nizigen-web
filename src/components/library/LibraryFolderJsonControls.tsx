"use client";

import { useActionState } from "react";
import { importLibraryFolderBackupAction, type LibraryActionState } from "@/app/library/actions";
import { AutoDismissToast } from "@/components/ui/AutoDismissToast";
import { FaIcon } from "@/components/ui/FaIcon";
import { ModuleType } from "@/domain/entities/common";

export function LibraryFolderJsonControls({
  module,
  folderId
}: {
  module: ModuleType;
  folderId: string;
}) {
  const [state, action, pending] = useActionState<LibraryActionState, FormData>(importLibraryFolderBackupAction, {
    ok: true,
    message: ""
  });

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`/library/${module}/folder/${folderId}/export`}
        download={`nizigen-${module}-folder.json`}
        className="focus-ring inline-flex min-h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm text-slate-100 transition hover:bg-white/[0.08]"
      >
        <FaIcon name="download" className="h-3.5 w-3.5" />
        导出目录
      </a>
      <form action={action} className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="module" value={module} />
        <input type="hidden" name="folderId" value={folderId} />
        <label className="focus-ring inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-200/[0.06] px-4 text-sm text-cyan-100 transition hover:bg-cyan-200/[0.1]">
          <FaIcon name="file-import" className="h-3.5 w-3.5" />
          选择 JSON
          <input name="backupFile" type="file" accept="application/json,.json" className="sr-only" />
        </label>
        <button
          type="submit"
          disabled={pending}
          className="focus-ring inline-flex min-h-10 items-center justify-center rounded-full bg-cyan-200 px-4 text-sm font-medium text-[#06121f] transition hover:bg-cyan-100 disabled:cursor-wait disabled:opacity-60"
        >
          {pending ? "导入中" : "导入目录"}
        </button>
      </form>
      {state.message ? <AutoDismissToast kind={state.ok ? "success" : "error"} message={state.message} /> : null}
    </div>
  );
}
