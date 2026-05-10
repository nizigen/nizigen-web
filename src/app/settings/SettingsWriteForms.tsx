"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { submitCloudProviderAction, submitDiscoverSourceAction, type SettingsFormState } from "@/app/settings/actions";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="focus-ring btn-secondary px-3 py-1 text-xs disabled:opacity-60">
      {pending ? "提交中..." : label}
    </button>
  );
}

const initialState: SettingsFormState = {
  ok: false,
  message: ""
};

export function SettingsWriteForms({
  nsfwProvider,
  defaultModule,
  defaultSource
}: {
  nsfwProvider?: string;
  defaultModule: "anime" | "comic" | "novel" | "game" | "goods";
  defaultSource: string;
}) {
  const [cloudState, cloudAction] = useActionState(submitCloudProviderAction, initialState);
  const [discoverState, discoverAction] = useActionState(submitDiscoverSourceAction, initialState);

  return (
    <section className="surface-base rounded-card p-4 text-sm text-slate-600">
      <h3 className="font-semibold">写入表单（Phase 5.1）</h3>

      <form action={cloudAction} className="mt-3 space-y-2">
        <label htmlFor="provider-input" className="text-xs">NSFW provider</label>
        <input
          id="provider-input"
          name="provider"
          defaultValue={nsfwProvider ?? ""}
          placeholder="如: nsfw-dedicated"
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />
        <SubmitButton label="保存 Cloud Provider" />
        {cloudState.message ? <p className={`text-xs ${cloudState.ok ? "text-emerald-300" : "text-rose-300"}`}>{cloudState.message}</p> : null}
      </form>

      <form action={discoverAction} className="mt-4 space-y-2">
        <label htmlFor="module-select" className="text-xs">module</label>
        <select
          id="module-select"
          name="module"
          defaultValue={defaultModule}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-slate-800 px-3 text-sm text-slate-100"
        >
          <option value="anime">anime</option>
          <option value="comic">comic</option>
          <option value="novel">novel</option>
          <option value="game">game</option>
          <option value="goods">goods</option>
        </select>

        <label htmlFor="source-input" className="text-xs">source</label>
        <input
          id="source-input"
          name="source"
          defaultValue={defaultSource}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />

        <label htmlFor="mode-select" className="text-xs">mode</label>
        <select
          id="mode-select"
          name="mode"
          defaultValue="prefer"
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-slate-800 px-3 text-sm text-slate-100"
        >
          <option value="prefer">prefer</option>
          <option value="enable">enable</option>
          <option value="disable">disable</option>
        </select>

        <SubmitButton label="保存 Discover Source" />
        {discoverState.message ? <p className={`text-xs ${discoverState.ok ? "text-emerald-300" : "text-rose-300"}`}>{discoverState.message}</p> : null}
      </form>
    </section>
  );
}
