import { PageHeader } from "@/components/ui/PageHeader";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";

export default async function MineSharePage() {
  const vm = await getMineVmForPage();

  return (
    <div className="space-y-5">
      <PageHeader title="我的 / 分享视图" subtitle="公开白名单预览" />
      <section className="surface-base rounded-card p-4">
        <h2 className="text-lg font-semibold">{vm.displayName}</h2>
        <p className="mt-1 text-sm text-slate-600">{vm.headline}</p>
        <p className="mt-3 text-sm text-slate-600">{vm.bio}</p>
      </section>
      <section className="surface-base rounded-card p-4 text-sm text-slate-600">
        <h3 className="font-semibold">公开偏好摘要</h3>
        <p className="mt-2">角色: {vm.favorites.characters.join(" / ")}</p>
        <p>IP: {vm.favorites.ips.join(" / ")}</p>
        <p>风格: {vm.scope.scopeTags.join(" / ")}</p>
      </section>
    </div>
  );
}
