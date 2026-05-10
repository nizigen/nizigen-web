"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import {
  type MineFormState,
  submitMineFavoritesAction,
  submitMineProfileAction,
  submitMineScopeAction,
  submitMineSharePolicyAction
} from "@/app/mine/actions";

const initialState: MineFormState = {
  ok: false,
  message: ""
};

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="focus-ring btn-secondary px-3 py-1 text-xs disabled:opacity-60">
      {pending ? "提交中..." : label}
    </button>
  );
}

export function MineWriteForms({
  headline,
  publicSections,
  favorites,
  scopeTags
}: {
  headline: string;
  publicSections: string[];
  favorites: {
    characters: string[];
    ips: string[];
    genres: string[];
  };
  scopeTags: string[];
}) {
  const [profileState, profileAction] = useActionState(submitMineProfileAction, initialState);
  const [policyState, policyAction] = useActionState(submitMineSharePolicyAction, initialState);
  const [favoritesState, favoritesAction] = useActionState(submitMineFavoritesAction, initialState);
  const [scopeState, scopeAction] = useActionState(submitMineScopeAction, initialState);

  return (
    <section className="surface-base rounded-card p-4 text-sm text-slate-600">
      <h3 className="font-semibold">写入表单（Phase 5.1）</h3>

      <form action={profileAction} className="mt-3 space-y-2">
        <label className="text-xs" htmlFor="headline-input">headline</label>
        <input
          id="headline-input"
          name="headline"
          defaultValue={headline}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />
        <SubmitButton label="保存 Profile" />
        {profileState.message ? <p className={`text-xs ${profileState.ok ? "text-emerald-300" : "text-rose-300"}`}>{profileState.message}</p> : null}
      </form>

      <form action={policyAction} className="mt-4 space-y-2">
        <label className="text-xs" htmlFor="public-sections-input">public sections(csv)</label>
        <input
          id="public-sections-input"
          name="publicSections"
          defaultValue={publicSections.join(",")}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />
        <label className="flex items-center gap-2 text-xs">
          <input type="checkbox" name="enabled" defaultChecked />
          enabled
        </label>
        <SubmitButton label="保存 Share Policy" />
        {policyState.message ? <p className={`text-xs ${policyState.ok ? "text-emerald-300" : "text-rose-300"}`}>{policyState.message}</p> : null}
      </form>

      <form action={favoritesAction} className="mt-4 space-y-2">
        <label className="text-xs" htmlFor="characters-input">characters(csv)</label>
        <input
          id="characters-input"
          name="characters"
          defaultValue={favorites.characters.join(",")}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />
        <label className="text-xs" htmlFor="ips-input">ips(csv)</label>
        <input
          id="ips-input"
          name="ips"
          defaultValue={favorites.ips.join(",")}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />
        <label className="text-xs" htmlFor="genres-input">genres(csv)</label>
        <input
          id="genres-input"
          name="genres"
          defaultValue={favorites.genres.join(",")}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />
        <SubmitButton label="保存 Favorites" />
        {favoritesState.message ? <p className={`text-xs ${favoritesState.ok ? "text-emerald-300" : "text-rose-300"}`}>{favoritesState.message}</p> : null}
      </form>

      <form action={scopeAction} className="mt-4 space-y-2">
        <label className="text-xs" htmlFor="scope-tags-input">scope tags(csv)</label>
        <input
          id="scope-tags-input"
          name="scopeTags"
          defaultValue={scopeTags.join(",")}
          className="focus-ring h-9 w-full rounded-lg border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
        />
        <SubmitButton label="保存 Scope" />
        {scopeState.message ? <p className={`text-xs ${scopeState.ok ? "text-emerald-300" : "text-rose-300"}`}>{scopeState.message}</p> : null}
      </form>
    </section>
  );
}
