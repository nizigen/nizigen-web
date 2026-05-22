import Link from "next/link";
import { AlbumCollectionVm } from "@/modules/album/services/album-service";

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

export function AlbumCollectionCardBody({ collection }: { collection: AlbumCollectionVm }) {
  const cover = collection.coverUrls[0];

  return (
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
  );
}
