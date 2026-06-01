import { notFound } from "next/navigation";
import {
  buildMinePublicReadiness,
  buildMinePublicTasteSummary,
  getMinePublicSectionLabels,
  getMineVmForPage,
  type MineFavoriteItem,
  type MineShowcaseCard
} from "@/modules/mine/services/mine-service";

type MineVm = Awaited<ReturnType<typeof getMineVmForPage>>;

type ShowcaseGroup = MineShowcaseCard & {
  uploads: MineShowcaseCard["uploadedResults"];
};

type VisualTile = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  kind: "result" | "character" | "work";
};

function getUploadsByCard(vm: MineVm): ShowcaseGroup[] {
  return vm.showcaseCards.map((card) => ({
    ...card,
    uploads: card.uploadedResults.slice(0, 3)
  }));
}

function getShowcasePreview(card: ShowcaseGroup) {
  return card.uploads[0]?.thumbnailUrl || card.imageUrl;
}

function toFavoriteTiles(items: MineFavoriteItem[], fallbackImage: string, kind: "character" | "work"): VisualTile[] {
  return items.slice(0, 8).map((item) => ({
    id: `${kind}-${item.id}`,
    title: item.name,
    subtitle: item.subtitle || (kind === "character" ? "我推角色" : "喜欢作品"),
    imageUrl: item.imageUrl || fallbackImage,
    kind
  }));
}

function moduleLabel(key: string) {
  const labels: Record<string, string> = {
    anime: "动画",
    comic: "漫画",
    novel: "小说",
    game: "游戏",
    goods: "周边"
  };
  return labels[key] || key;
}

function tileFrame(index: number) {
  const frames = [
    "mt-20 aspect-[0.72] rotate-[-2deg]",
    "mt-6 aspect-[0.68] rotate-[1.5deg]",
    "mt-28 aspect-[0.72] rotate-[-1deg]",
    "mt-0 aspect-[0.7] rotate-[2deg]"
  ];
  return frames[index % frames.length];
}

function selectionFrame(index: number) {
  const frames = ["rotate-[-4deg]", "rotate-[3deg]", "rotate-[-2deg]", "rotate-[5deg]"];
  return frames[index % frames.length];
}

function tagTone(index: number) {
  const tones = [
    "border-[#fff36d]/35 bg-[#fff36d] text-[#111318]",
    "border-[#39d7e8]/35 bg-[#39d7e8] text-[#071017]",
    "border-[#7c8dff]/35 bg-[#7c8dff] text-white",
    "border-[#ffc4f6]/35 bg-[#ffc4f6] text-[#17111a]",
    "border-white/15 bg-white/12 text-[#eef3ff]",
    "border-[#a8ffd8]/35 bg-[#a8ffd8] text-[#071410]"
  ];
  return tones[index % tones.length];
}

export default async function MineSharePage() {
  const vm = await getMineVmForPage();

  if (!vm.share.enabled) {
    notFound();
  }

  const show = (section: string) => vm.share.publicSections.includes(section as never);
  const profileImage = vm.avatarUrl || "/icon.png";
  const sideCharacterImage = "/mine-share-peek-character.png";
  const showcaseGroups = getUploadsByCard(vm);
  const showcaseTiles: VisualTile[] = showcaseGroups.map((card) => ({
    id: `result-${card.id}`,
    title: card.title,
    subtitle: card.badge,
    imageUrl: getShowcasePreview(card),
    kind: "result"
  }));
  const characterTiles = toFavoriteTiles(vm.favorites.characters, profileImage, "character");
  const workTiles = toFavoriteTiles(vm.favorites.ips, profileImage, "work");
  const chipRows = vm.identityTags.slice(0, 12);
  const profileTags = [...chipRows, ...vm.scope.scopeTags.slice(0, 4)].filter(Boolean);
  const radarRows = Object.entries(vm.scope.radarScores).sort((a, b) => b[1] - a[1]);
  const strongestModule = radarRows[0]?.[0] || "anime";
  const publicSectionLabels = getMinePublicSectionLabels(vm.share.publicSections);
  const readiness = buildMinePublicReadiness(vm);
  const tasteSummary = buildMinePublicTasteSummary(vm);

  return (
    <div className="min-h-screen bg-[#07090f] px-3 py-5 text-[#f7f8ff] md:px-6">
      <article className="mx-auto max-w-[1120px] overflow-hidden rounded-[10px] border border-white/10 bg-[#090b12] shadow-[0_28px_110px_rgba(0,0,0,0.48)]">
        <section className="border-b border-white/10 bg-[#0d111b] px-5 py-5 md:px-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[12px] font-black uppercase tracking-[0.26em] text-[#fff36d]">public identity</p>
              <h1 className="mt-2 text-[24px] font-black leading-tight tracking-[0] text-white md:text-[32px]">{vm.displayName} 的公开身份页</h1>
              <p className="mt-2 max-w-2xl text-[13px] font-semibold leading-6 text-[#aeb8d4]">
                只展示已公开模块，不展示账号、存储路径或编辑状态。
              </p>
            </div>
            <div className="flex max-w-full flex-wrap gap-2">
              {publicSectionLabels.map((label) => (
                <span key={label} className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[12px] font-black text-[#dfe7ff]">
                  {label}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-5 grid gap-3 border-t border-white/10 pt-5 md:grid-cols-[260px_minmax(0,1fr)]">
            <div>
              <p className="text-[12px] font-black uppercase tracking-[0.24em] text-[#39d7e8]">share check</p>
              <h2 className="mt-2 text-[20px] font-black tracking-[0] text-white">{readiness.title}</h2>
              <p className="mt-2 text-[13px] font-semibold leading-6 text-[#aeb8d4]">{readiness.summary}</p>
            </div>
            <div>
              <div className="flex flex-wrap gap-2">
                {readiness.checks.map((check) => (
                  <span
                    key={check.label}
                    className={`rounded-full border px-3 py-1.5 text-[12px] font-black ${
                      check.ok ? "border-[#a8ffd8]/35 bg-[#a8ffd8]/12 text-[#d8ffea]" : "border-[#fff36d]/35 bg-[#fff36d]/12 text-[#fff6a5]"
                    }`}
                  >
                    {check.label}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[12px] font-semibold leading-6 text-[#8e98b5]">
                分享前检查只读取公开页面正在展示的资料，不包含账号、存储路径或编辑状态。
              </p>
            </div>
          </div>
          <div className="mt-4 rounded-[10px] border border-[#39d7e8]/15 bg-[#39d7e8]/[0.045] px-4 py-3">
            <p className="text-[12px] font-black uppercase tracking-[0.24em] text-[#39d7e8]">taste material</p>
            <h2 className="mt-2 text-[20px] font-black tracking-[0] text-white">{tasteSummary.title}</h2>
            <p className="mt-2 text-[13px] font-semibold leading-6 text-[#aeb8d4]">{tasteSummary.summary}</p>
            {tasteSummary.evidence.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {tasteSummary.evidence.map((item) => (
                  <span key={item} className="rounded-full border border-white/12 bg-white/[0.06] px-3 py-1.5 text-[12px] font-black text-[#dfe7ff]">
                    {item}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </section>

        <section className="relative min-h-[560px] overflow-hidden px-5 py-6 md:px-10 md:py-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_18%,rgba(58,70,180,0.52),transparent_24%),radial-gradient(circle_at_26%_42%,rgba(20,141,153,0.18),transparent_22%),linear-gradient(145deg,#090b12_0%,#111626_48%,#05060a_100%)]" />
          <div className="absolute inset-x-0 top-0 h-[240px] bg-[linear-gradient(180deg,rgba(255,255,255,0.05),transparent)]" />
          <img
            src={sideCharacterImage}
            alt=""
            className="pointer-events-none absolute -right-20 top-6 z-10 h-auto w-[360px] md:-right-28 md:top-6 md:w-[440px]"
          />

          <div className="relative z-20 flex min-h-[500px] flex-col justify-start pt-4 md:pt-6">
            <div className="flex max-w-[720px] flex-col items-start md:ml-6">
              <div className="relative h-28 w-28 md:h-[136px] md:w-[136px]">
                <div className="absolute -inset-2 rounded-full bg-[conic-gradient(from_170deg,#fff36d,#39d7e8,#5965ff,#fff36d)] opacity-95" />
                <img src={profileImage} alt={`${vm.displayName} 的头像`} className="relative h-full w-full rounded-full border-[6px] border-[#090b12] object-cover shadow-[0_18px_44px_rgba(0,0,0,0.46)]" />
              </div>
              <h1 className="mt-4 max-w-[620px] text-left text-[44px] font-black leading-none tracking-[0] text-white md:text-[72px]">{vm.displayName}</h1>
              <p className="mt-3 max-w-[620px] text-left text-[18px] font-bold leading-8 text-[#dfe7ff] md:text-[20px]">{vm.headline}</p>
              <p className="mt-3 max-w-[660px] border-l-4 border-[#fff36d] pl-5 text-left text-[14px] font-semibold leading-7 text-[#aeb8d4] md:text-[15px]">{vm.bio}</p>
              {show("persona") && profileTags.length > 0 && (
                <div className="mt-4 flex max-w-[700px] flex-wrap gap-2">
                  {profileTags.map((item, index) => (
                    <span
                      key={`profile-tag-${item}-${index}`}
                      className={`inline-flex max-w-full items-center rounded-full border px-3 py-1.5 text-[12px] font-black leading-none tracking-[0] shadow-[0_5px_16px_rgba(0,0,0,0.22)] ${tagTone(index)}`}
                    >
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {show("favorites") && (characterTiles.length > 0 || workTiles.length > 0) && (
          <section className="relative overflow-hidden border-y border-white/10 bg-[#0d111b] px-5 py-16 md:px-10 md:py-20">
            <div className="absolute inset-0 opacity-25 [background-image:linear-gradient(rgba(255,255,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.08)_1px,transparent_1px)] [background-size:34px_34px]" />
            <div className="relative">
              <div className="text-[13px] font-black uppercase tracking-[0.28em] text-[#fff36d]">taste select</div>
              <h2 className="mt-2 text-[46px] font-black leading-none tracking-[0] text-white">兴趣坐标</h2>

              {characterTiles.length > 0 && (
                <div className="mt-12">
                  <div className="mb-3 text-[13px] font-black uppercase tracking-[0.2em] text-[#aeb8d4]">Characters / 角色</div>
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {characterTiles.map((tile, index) => (
                      <figure key={tile.id} className={`relative min-h-[380px] overflow-hidden border-[6px] border-[#171b27] bg-white shadow-[8px_10px_0_rgba(0,0,0,0.28)] ${selectionFrame(index)} justify-self-center w-full max-w-[250px]`}>
                        <img src={tile.imageUrl} alt={tile.title} className="h-[334px] w-full object-contain object-center bg-[#f7f7f8]" />
                        <figcaption className="absolute bottom-2 left-2 right-2 bg-[#fff36d] px-2 py-1 text-[11px] font-black text-[#0a0d13]">
                          {tile.title}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              )}

              {workTiles.length > 0 && (
                <div className="mt-12">
                  <div className="mb-3 text-[13px] font-black uppercase tracking-[0.2em] text-[#aeb8d4]">IP / 作品</div>
                  <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {workTiles.map((tile, index) => (
                      <figure key={tile.id} className={`relative min-h-[360px] overflow-hidden border-[6px] border-[#171b27] bg-white shadow-[8px_10px_0_rgba(0,0,0,0.28)] ${selectionFrame(index + 2)} justify-self-center w-full max-w-[250px]`}>
                        <img src={tile.imageUrl} alt={tile.title} className="h-[314px] w-full object-contain object-center bg-[#f7f7f8]" />
                        <figcaption className="absolute bottom-2 left-2 right-2 bg-white px-2 py-1 text-[11px] font-black text-[#0a0d13]">
                          {tile.title}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="grid gap-8 bg-[#090b12] px-5 py-10 md:px-10 lg:grid-cols-[minmax(0,1.1fr)_340px]">
          {show("external") && (
            <div>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <div className="text-[13px] font-black uppercase tracking-[0.28em] text-[#fff36d]">result proof</div>
                  <h2 className="mt-2 text-[38px] font-black leading-none tracking-[0] text-white">测试结果</h2>
                </div>
                <div className="text-right">
                  <div className="text-[46px] font-black leading-none tracking-[0] text-white">{showcaseTiles.length}</div>
                  <div className="text-[12px] font-black uppercase tracking-[0.18em] text-[#aeb8d4]">cards</div>
                </div>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                {showcaseGroups.map((card, index) => (
                  <article key={card.id} className="border border-white/12 bg-[#111624] p-3 shadow-[8px_10px_0_rgba(0,0,0,0.22)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-[0.18em] text-[#aeb8d4]">0{index + 1}</span>
                      <span className="h-3 w-3 rounded-full bg-[#fff36d]" />
                    </div>
                    <div className="mt-3 overflow-hidden rounded-[14px] bg-[#f7f7f8]">
                      <img src={getShowcasePreview(card)} alt={card.title} className="aspect-[4/3] w-full object-contain object-center" />
                    </div>
                    <h3 className="mt-3 text-[16px] font-black text-white">{card.title}</h3>
                    <p className="mt-1 text-[12px] font-bold text-[#aeb8d4]">{card.badge}</p>
                  </article>
                ))}
              </div>
            </div>
          )}

          {show("scope") && (
            <aside className="border border-white/12 bg-[#111624] p-6 text-[#f7f8ff]">
              <div className="text-[13px] font-black uppercase tracking-[0.28em] text-[#b8bdc5]">scope meter</div>
              <h2 className="mt-2 text-[34px] font-black leading-none tracking-[0]">兴趣浓度</h2>
              <div className="mt-3 inline-flex bg-[#fff36d] px-3 py-2 text-[12px] font-black text-[#0a0d13]">
                主浓度：{moduleLabel(strongestModule)}
              </div>
              <div className="mt-6 space-y-4">
                {radarRows.map(([key, score]) => (
                  <div key={key}>
                    <div className="mb-1 flex items-center justify-between text-[12px] font-black">
                      <span>{moduleLabel(key)}</span>
                      <span>{score}</span>
                    </div>
                    <div className="h-2 bg-white/16">
                      <div className="h-full bg-[#39d7e8]" style={{ width: `${Math.max(0, Math.min(100, score))}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          )}
        </section>
      </article>
    </div>
  );
}
