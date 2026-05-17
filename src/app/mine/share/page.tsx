import { notFound } from "next/navigation";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";

export default async function MineSharePage() {
  const vm = await getMineVmForPage();

  if (!vm.share.enabled) {
    notFound();
  }

  const show = (section: string) => vm.share.publicSections.includes(section as never);

  return (
    <div className="space-y-6 pb-10">
      <section className="surface-base overflow-hidden rounded-[30px]">
        <div className="relative px-5 pb-6 pt-6 md:px-7">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(125,211,252,0.16),transparent_30%),radial-gradient(circle_at_top_right,rgba(129,140,248,0.18),transparent_34%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0))]" />
          <div className="relative space-y-2">
            <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">公开资料</p>
            <h1 className="text-3xl font-semibold tracking-tight text-white">我的公开资料</h1>
            <p className="text-sm text-slate-300">这是别人通过公开链接看到的版本，只展示你允许公开的内容。</p>
          </div>
        </div>
      </section>

      {show("hero") && (
        <section className="surface-base rounded-[28px] p-5 md:p-6">
          <div className="flex items-start gap-4 md:gap-5">
            <img src={vm.avatarUrl || "/icon.png"} alt={`${vm.displayName} 的头像`} className="h-20 w-20 rounded-[24px] object-cover" />
            <div>
              <h2 className="text-2xl font-semibold text-white">{vm.displayName}</h2>
              <p className="text-sm text-slate-300">{vm.headline}</p>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">{vm.bio}</p>
            </div>
          </div>
        </section>
      )}

      {show("persona") && (
        <section className="surface-base rounded-[28px] p-5 md:p-6">
          <h2 className="text-sm font-semibold text-slate-200">身份标签</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {vm.identityTags.map((tag) => (
              <span key={tag} className="rounded-full border border-white/10 bg-white/10 px-3 py-1.5 text-xs text-slate-200">
                {tag}
              </span>
            ))}
          </div>
        </section>
      )}

      {show("favorites") && (
        <section className="surface-base rounded-[28px] p-5 md:p-6">
          <h2 className="text-sm font-semibold text-slate-200">偏好信息</h2>
          <div className="mt-3 space-y-1 text-sm text-slate-400">
            <p>角色: {vm.favorites.characters.join(" / ")}</p>
            <p>作品: {vm.favorites.ips.join(" / ")}</p>
            <p>风格: {vm.favorites.genres.join(" / ")}</p>
          </div>
        </section>
      )}

      {show("scope") && (
        <section className="surface-base rounded-[28px] p-5 md:p-6">
          <h2 className="text-sm font-semibold text-slate-200">内容范围</h2>
          <p className="mt-3 text-sm text-slate-400">{vm.scope.scopeTags.join(" / ")}</p>
        </section>
      )}
    </div>
  );
}
