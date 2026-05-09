import Link from "next/link";
import { DetailVm } from "@/modules/detail/shared/services/detail-service";
import { ModuleSemanticPanel } from "@/components/detail/ModuleSemanticPanel";

export function DetailSharedFrame({ vm }: { vm: DetailVm }) {
  return (
    <div className="space-y-5">
      <header className="rounded-card border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-semibold">{vm.title}</h1>
            <p className="text-sm text-slate-600">{vm.subtitle ?? "无副标题"}</p>
          </div>
          <Link href={`/library/${vm.module}`} className="focus-ring rounded-lg border border-slate-300 px-3 py-2 text-xs hover:bg-slate-100">
            返回 {vm.module}
          </Link>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
          <span>状态: {vm.status}</span>
          <span>进度: {vm.progressSummary}</span>
          <span>评分: {typeof vm.score === "number" ? vm.score.toFixed(1) : "--"}</span>
          <span>收藏: {vm.favorite ? "是" : "否"}</span>
          <span>来源: {vm.source ?? "未记录"}</span>
        </div>
      </header>

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold">Progress / Status 操作区</h2>
        <p className="mt-2 text-sm text-slate-600">当前为 Wave 2.2 的语义占位实现，后续接入真实编辑状态机与保存流程。</p>
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold">Moments（私有日记）</h2>
        <ul className="mt-2 space-y-2 text-sm text-slate-600">
          {vm.moments.map((moment) => (
            <li key={moment.id} className="rounded-lg border border-slate-100 bg-slate-50 p-2">
              <p>{moment.text}</p>
              {moment.anchor ? <p className="mt-1 text-xs text-slate-500">锚点: {moment.anchor}</p> : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold">Recommendation</h2>
        <p className="mt-2 text-sm text-slate-600">推荐来源会在 Discover adapter 接入后联动展示。</p>
      </section>

      <ModuleSemanticPanel module={vm.module} />
    </div>
  );
}
