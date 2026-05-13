import Link from "next/link";
import { DetailWriteForms } from "@/app/detail/DetailWriteForms";
import { DetailVm } from "@/modules/detail/shared/services/detail-service";
import { ModuleSemanticPanel } from "@/components/detail/ModuleSemanticPanel";

export function DetailSharedFrame({ vm }: { vm: DetailVm }) {
  return (
    <div className="space-y-5">
      <header className="surface-base rounded-card p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{vm.title}</h1>
            <p className="text-sm text-slate-600">{vm.subtitle ?? "无副标题"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/detail/${vm.module}/${vm.id}?action=${vm.favorite ? "set-favorite-false" : "set-favorite-true"}`}
              className="focus-ring btn-secondary px-3 py-2 text-xs"
            >
              {vm.favorite ? "取消收藏" : "加入收藏"}
            </Link>
            <Link href={`/library/${vm.module}`} className="focus-ring btn-secondary px-3 py-2 text-xs">
              回到这一类
            </Link>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
          <span>{`当前状态：${vm.status}`}</span>
          <span>{`看到这里：${vm.progressSummary}`}</span>
          <span>{`我的评分：${typeof vm.score === "number" ? vm.score.toFixed(1) : "--"}`}</span>
          <span>{vm.favorite ? "已经收进收藏" : "还没收进收藏"}</span>
          <span>{`来源：${vm.source ?? "未记录"}`}</span>
        </div>
      </header>

      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">我的进度和评分</h2>
        <p className="mt-2 text-sm text-slate-600">如果你刚看完一集、补完一章，或者只是想顺手改个分数，这里就是最直接的入口。</p>
        <div className="mt-3 grid gap-2 sm:max-w-md">
          <label className="text-xs font-semibold uppercase tracking-wide text-slate-500" htmlFor="detail-rating-range">
            我的评分（10 分制，0.1 精度）
          </label>
          <input
            id="detail-rating-range"
            type="range"
            min={0}
            max={10}
            step={0.1}
            defaultValue={typeof vm.score === "number" ? vm.score : 7.5}
            className="w-full accent-sky-400"
          />
          <input
            type="number"
            min={0}
            max={10}
            step={0.1}
            defaultValue={typeof vm.score === "number" ? vm.score : 7.5}
            className="focus-ring h-10 rounded-xl border border-white/20 bg-white/8 px-3 text-sm text-slate-100"
          />
          <div className="flex flex-wrap gap-2">
            <Link href={`/detail/${vm.module}/${vm.id}?action=update-progress`} className="focus-ring btn-secondary px-3 py-1 text-xs">
              进度加一
            </Link>
            <Link href={`/detail/${vm.module}/${vm.id}?action=update-rating`} className="focus-ring btn-secondary px-3 py-1 text-xs">
              评分加 0.1
            </Link>
          </div>
        </div>
      </section>

      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">这一刻的感想</h2>
        <ul className="mt-2 space-y-2 text-sm text-slate-600">
          {vm.moments.map((moment) => (
            <li key={moment.id} className="surface-soft rounded-xl p-2">
              <p>{moment.text}</p>
              {moment.anchor ? <p className="mt-1 text-xs text-slate-500">{`记录位置：${moment.anchor}`}</p> : null}
            </li>
          ))}
        </ul>
        <Link href={`/detail/${vm.module}/${vm.id}?action=create-moment`} className="focus-ring btn-secondary mt-3 inline-block px-3 py-1 text-xs">
          记下一句
        </Link>
      </section>

      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">接下来可以做什么</h2>
        <p className="mt-2 text-sm text-slate-600">改完进度和评分后，你可以回内容库继续翻，或者去发现页找下一部想收的作品。</p>
      </section>

      <DetailWriteForms
        module={vm.module}
        id={vm.id}
        status={vm.status}
        current={Number.parseInt(vm.progressSummary.split(" ")[0]?.split("/")[0] ?? "0", 10) || 0}
        total={(() => {
          const totalRaw = vm.progressSummary.split(" ")[0]?.split("/")[1];
          const parsed = totalRaw ? Number.parseInt(totalRaw, 10) : NaN;
          return Number.isFinite(parsed) ? parsed : undefined;
        })()}
        unit={vm.progressSummary.includes("chapter") ? "chapter" : "episode"}
        score={typeof vm.score === "number" ? vm.score : 7.5}
      />

      <ModuleSemanticPanel module={vm.module} />
    </div>
  );
}
