import { notFound } from "next/navigation";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";

export default async function MineSharePage() {
  const vm = await getMineVmForPage();

  if (!vm.share.enabled) {
    notFound();
  }

  const show = (section: string) => vm.share.publicSections.includes(section as never);

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10">
      <h1 className="text-lg font-semibold">我的 / 分享视图</h1>

      {show("hero") && (
        <section className="surface-base rounded-card p-4">
          <h1 className="text-xl font-semibold">{vm.displayName}</h1>
          <p className="text-sm text-slate-400">{vm.headline}</p>
          <p className="mt-2 text-sm text-slate-500">{vm.bio}</p>
        </section>
      )}

      {show("persona") && (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold text-slate-300">Persona</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            {vm.identityTags.map((tag) => (
              <span key={tag} className="rounded-full bg-white/10 px-3 py-1 text-xs text-slate-300">
                {tag}
              </span>
            ))}
          </div>
        </section>
      )}

      {show("external") && (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold text-slate-300">External Showcase</h2>
          <a
            href={vm.externalShowcase.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 block rounded-lg border border-white/10 p-3"
          >
            <p className="text-sm font-medium">{vm.externalShowcase.title}</p>
            <p className="mt-1 text-xs text-slate-500">{vm.externalShowcase.note}</p>
          </a>
        </section>
      )}

      {show("favorites") && (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold text-slate-300">Favorites</h2>
          <div className="mt-2 space-y-1 text-sm text-slate-400">
            <p>角色: {vm.favorites.characters.join(" / ")}</p>
            <p>作品: {vm.favorites.ips.join(" / ")}</p>
            <p>风格: {vm.favorites.genres.join(" / ")}</p>
          </div>
        </section>
      )}

      {show("scope") && (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold text-slate-300">Scope</h2>
          <p className="mt-2 text-sm text-slate-400">{vm.scope.scopeTags.join(" / ")}</p>
        </section>
      )}
    </div>
  );
}
