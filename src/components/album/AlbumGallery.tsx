import Link from "next/link";
import { AlbumAssetVm, AlbumCollectionVm } from "@/modules/album/services/album-service";

function pickAspect(index: number): string {
  const aspects = [
    "aspect-[4/5]",
    "aspect-[1/1.28]",
    "aspect-[4/4.8]",
    "aspect-[1/1.18]",
    "aspect-[4/4.2]"
  ];
  return aspects[index % aspects.length] ?? "aspect-[4/5]";
}

export function AlbumCollectionCard({ collection }: { collection: AlbumCollectionVm }) {
  const cover = collection.coverUrls[0];

  return (
    <Link href={collection.href} className="group block">
      <article className="space-y-3">
        <div className="overflow-hidden rounded-[22px] bg-[#17191f]">
          <div className="aspect-[1/1] overflow-hidden">
            {cover ? (
              <img src={cover} alt={collection.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]" />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.12),_transparent_55%),linear-gradient(180deg,#1b2130,#10141d)]" />
            )}
          </div>
        </div>
        <div className="space-y-1 px-0.5">
          <h3 className="text-[26px] font-semibold tracking-tight text-white">{collection.title}</h3>
          <div className="flex items-center gap-2 text-lg text-slate-400">
            <span>{collection.countLabel}</span>
            {collection.dateRangeLabel ? <span className="text-slate-600">·</span> : null}
            {collection.dateRangeLabel ? <span className="text-sm">{collection.dateRangeLabel}</span> : null}
          </div>
        </div>
      </article>
    </Link>
  );
}

export function AlbumMasonry({ items }: { items: AlbumAssetVm[] }) {
  if (items.length === 0) {
    return (
      <section className="rounded-[28px] bg-white/[0.04] px-6 py-16 text-center text-sm text-slate-400">
        当前没有可展示的素材。
      </section>
    );
  }

  return (
    <section className="columns-2 gap-1 md:columns-3 xl:columns-5">
      {items.map((item, index) => (
        <article
          key={item.id}
          data-testid="album-masonry-item"
          className="mb-1 break-inside-avoid overflow-hidden rounded-[2px] bg-[#111318]"
        >
          <div className={`${pickAspect(index)} overflow-hidden`}>
            {item.url ? (
              <img src={item.url} alt={item.title} className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full bg-[radial-gradient(circle_at_top,_rgba(255,255,255,0.12),_transparent_55%),linear-gradient(180deg,#1b2130,#10141d)]" />
            )}
          </div>
        </article>
      ))}
    </section>
  );
}
