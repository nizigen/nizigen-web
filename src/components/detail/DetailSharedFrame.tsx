import Link from "next/link";
import { DetailVm } from "@/modules/detail/shared/services/detail-service";

const moduleLabels: Record<string, string> = {
  anime: "动画",
  comic: "漫画",
  novel: "小说",
  game: "游戏",
  goods: "周边"
};

const moduleProgressUnit: Record<string, string> = {
  anime: "话",
  comic: "话",
  novel: "章",
  game: "小时",
  goods: "件"
};

// Parse "6/12 episode" → { current: 6, total: 12 } so the episode grid can pre-mark watched eps.
function parseProgress(progressSummary: string): { current: number; total: number } {
  const head = progressSummary.split(" ")[0] ?? "";
  const [c, t] = head.split("/");
  const current = Number.parseInt(c ?? "0", 10);
  const total = Number.parseInt(t ?? "0", 10);
  return {
    current: Number.isFinite(current) ? current : 0,
    total: Number.isFinite(total) ? total : 0
  };
}

export function DetailSharedFrame({ vm }: { vm: DetailVm }) {
  const moduleLabel = moduleLabels[vm.module] ?? vm.module;
  const progressUnit = moduleProgressUnit[vm.module] ?? "项";
  const scoreText = typeof vm.score === "number" ? vm.score.toFixed(1) : "--";
  const { current: watched, total } = parseProgress(vm.progressSummary);
  // Bangumi episodes count usually 12/24; if we don't know yet, render a 12-slot
  // skeleton so the user sees the affordance instead of an empty section.
  const episodeCount = total > 0 ? total : 12;
  const episodes = Array.from({ length: episodeCount }, (_, i) => i + 1);

  return (
    <div className="space-y-5">
      {/* TOP: cover (left) + meta column (right) */}
      <section className="surface-base rounded-card p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:gap-5">
          {/* Cover — small/medium, NOT a hero */}
          <div className="mx-auto w-32 shrink-0 overflow-hidden rounded-2xl bg-slate-800 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)] sm:mx-0 sm:w-40">
            <div className="aspect-[2/3] w-full">
              {vm.coverUrl ? (
                <img src={vm.coverUrl} alt={vm.title} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-rose-500/30 via-violet-500/20 to-sky-500/20 text-4xl font-bold text-white/40">
                  {vm.title.charAt(0)}
                </div>
              )}
            </div>
          </div>

          {/* Meta column */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-rose-300">{moduleLabel}</p>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">{vm.title}</h1>
              {vm.subtitle ? <p className="mt-1 text-sm text-slate-300/80">{vm.subtitle}</p> : null}
            </div>

            {/* Bangumi-style key-value list */}
            <dl className="grid grid-cols-1 gap-1 text-xs text-slate-300/90 sm:text-[13px]">
              {total > 0 ? (
                <Row label="话数">{total}</Row>
              ) : null}
              <Row label="当前状态">{vm.status}</Row>
              <Row label="看到这里">{vm.progressSummary}</Row>
              <Row label="我的评分">
                <span className={typeof vm.score === "number" && vm.score >= 9 ? "text-yellow-300 font-semibold" : ""}>
                  ★ {scoreText}
                </span>
              </Row>
              {vm.source ? <Row label="来源">{vm.source}</Row> : null}
              {vm.tags.length > 0 ? (
                <Row label="标签">
                  <span className="flex flex-wrap gap-1">
                    {vm.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-white/8 px-2 py-0.5 text-[11px]">{tag}</span>
                    ))}
                  </span>
                </Row>
              ) : null}
            </dl>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Link
                href={`/detail/${vm.module}/${vm.id}?action=${vm.favorite ? "set-favorite-false" : "set-favorite-true"}`}
                className={`focus-ring rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  vm.favorite ? "bg-rose-500 text-white" : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {vm.favorite ? "♥ 已收藏" : "♡ 加入收藏"}
              </Link>
              <Link
                href={`/library/${vm.module}`}
                className="focus-ring rounded-full bg-white/10 px-3 py-1.5 text-xs text-white hover:bg-white/20"
              >
                返回内容库
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* MY RECORD: progress + rating editors */}
      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">我的进度和评分</h2>
        <p className="mt-1 text-xs text-slate-400">看完一{progressUnit}、补完一段,或者改个分数,这里改。</p>
        <div className="mt-3 grid gap-3 sm:max-w-md">
          <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500" htmlFor="detail-rating-range">
            评分 0–10(0.1 步进)
          </label>
          <input
            id="detail-rating-range"
            type="range"
            min={0}
            max={10}
            step={0.1}
            defaultValue={typeof vm.score === "number" ? vm.score : 7.5}
            className="w-full accent-rose-500"
          />
          <div className="flex flex-wrap gap-2">
            <Link href={`/detail/${vm.module}/${vm.id}?action=update-progress`} className="focus-ring btn-secondary px-3 py-1 text-xs">
              进度 +1
            </Link>
            <Link href={`/detail/${vm.module}/${vm.id}?action=update-rating`} className="focus-ring btn-secondary px-3 py-1 text-xs">
              评分 +0.1
            </Link>
          </div>
        </div>
      </section>

      {/* SUMMARY — Bangumi 简介。仅在拿到 summary 时渲染。 */}
      {vm.summary ? (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold">简介</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-300/90">{vm.summary}</p>
        </section>
      ) : null}

      {/* EPISODES — real data when Bangumi enrichment succeeded; otherwise skeleton. */}
      {(vm.module === "anime" || vm.module === "comic" || vm.module === "novel") ? (
        <section className="surface-base rounded-card p-4">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">章节</h2>
            <span className="text-[11px] text-slate-400">
              {vm.episodes && vm.episodes.length > 0
                ? `已看 ${watched}/${vm.totalEpisodes ?? vm.episodes.length}`
                : total > 0
                  ? `已看 ${watched}/${total}`
                  : "等接入 Bangumi"}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-10">
            {(vm.episodes && vm.episodes.length > 0
              ? vm.episodes.map((e) => ({ key: e.id, sort: e.sort, title: e.title, airdate: e.airdate }))
              : episodes.map((ep) => ({ key: ep, sort: ep, title: `第 ${ep} ${progressUnit}`, airdate: null }))
            ).map((row) => {
              const seen = row.sort <= watched;
              return (
                <span
                  key={row.key}
                  className={`grid aspect-square place-items-center rounded-md text-[11px] font-semibold transition ${
                    seen ? "bg-rose-500/85 text-white" : "bg-white/6 text-slate-300 hover:bg-white/10"
                  }`}
                  title={`第 ${row.sort} ${progressUnit} · ${row.title}${row.airdate ? ` · ${row.airdate}` : ""}${seen ? " · 已看" : ""}`}
                >
                  {row.sort}
                </span>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            笔记关联章节 → 在 anchor 里写 episodeNumber,会显示在下面的感想里。
          </p>
        </section>
      ) : null}

      {/* CHARACTERS — Bangumi 主要角色 + CV */}
      {(vm.module === "anime" || vm.module === "comic" || vm.module === "novel" || vm.module === "game") ? (
        <section className="surface-base rounded-card p-4">
          <h2 className="text-sm font-semibold">角色介绍</h2>
          {vm.characters && vm.characters.length > 0 ? (
            <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {vm.characters.map((ch) => (
                <li key={ch.id} className="surface-soft flex items-center gap-2 rounded-lg p-2">
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-800">
                    {ch.avatarUrl ? (
                      <img src={ch.avatarUrl} alt={ch.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-slate-500">
                        {ch.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-semibold text-slate-100">{ch.name}</p>
                    <p className="truncate text-[10px] text-slate-400">
                      {ch.role}
                      {ch.cv ? ` · CV ${ch.cv}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-slate-400">主要角色 + CV 列表会在 Bangumi 拉到数据后出现在这里。</p>
          )}
        </section>
      ) : null}

      {/* RELATIONS — placeholder */}
      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">相关条目</h2>
        <p className="mt-2 text-xs text-slate-400">同 IP 的续作、外传、改编小说会在这里。待接入 Bangumi `/v0/subjects/{`{id}`}/subjects`。</p>
      </section>

      {/* MOMENTS — Bangumi-like 吐槽箱 */}
      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">这一刻的感想</h2>
        {vm.moments.length === 0 ? (
          <p className="mt-2 text-xs text-slate-500">还没记下任何感想。看完想到什么就先记一句。</p>
        ) : (
          <ul className="mt-2 space-y-2 text-sm text-slate-200/95">
            {vm.moments.map((moment) => (
              <li key={moment.id} className="surface-soft rounded-xl p-2.5">
                <p className="whitespace-pre-wrap">{moment.text}</p>
                {moment.anchor ? (
                  <p className="mt-1 text-[11px] text-rose-300/80">关联 {moment.anchor}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <Link
          href={`/detail/${vm.module}/${vm.id}?action=create-moment`}
          className="focus-ring btn-secondary mt-3 inline-block px-3 py-1 text-xs"
        >
          + 记下一句
        </Link>
        <p className="mt-1 text-[11px] text-slate-500">图片附件 / 章节锚定 在 Phase 2 接入(`ItemMomentAttachment` 表 + `AlbumAsset` 引用)。</p>
      </section>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-2">
      <dt className="w-16 shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 flex-1">{children}</dd>
    </div>
  );
}
