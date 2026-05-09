import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCirclePosts } from "@/modules/circle/services/circle-service";

export default function CirclePage() {
  const posts = getCirclePosts();

  return (
    <div className="space-y-5">
      <PageHeader title="朋友圈" subtitle="记录与分发（非关系链社交）" />

      <section className="rounded-card border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold">发布入口（baseline）</h2>
        <p className="mt-2 text-sm text-slate-600">当前为 MVP baseline：支持文本 + 绑定条目 + 媒体预览流程占位。</p>
      </section>

      <section className="space-y-3">
        {posts.map((post) => (
          <article key={post.id} className="rounded-card border border-slate-200 bg-white p-4">
            <p className="text-sm">{post.contentText}</p>
            <p className="mt-1 text-xs text-slate-600">mood: {post.mood ?? "-"} · tags: {post.tags.join(", ")}</p>
            {post.boundItem ? (
              <Link href={`/detail/${post.boundItem.module}/${post.boundItem.itemId}`} className="focus-ring mt-2 inline-block rounded-lg border border-slate-300 px-2 py-1 text-xs hover:bg-slate-100">
                绑定条目: {post.boundItem.title}
              </Link>
            ) : null}
            <div className="mt-3 flex gap-2">
              <Link href="/share/circle/demo-token" className="focus-ring rounded-lg bg-primary px-3 py-1 text-xs text-white hover:opacity-90">
                share
              </Link>
              <Link
                href="/share/circle/demo-token?revoke=1"
                className="focus-ring rounded-lg border border-rose-300 px-3 py-1 text-xs text-rose-700 hover:bg-rose-50"
              >
                revoke share
              </Link>
              <Link href="/album" className="focus-ring rounded-lg border border-slate-300 px-3 py-1 text-xs hover:bg-slate-100">
                选图/同步到相册
              </Link>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
