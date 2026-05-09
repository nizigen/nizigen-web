import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCirclePosts } from "@/modules/circle/services/circle-service";

export default function CirclePage() {
  const posts = getCirclePosts();

  return (
    <div className="space-y-5">
      <PageHeader title="朋友圈" subtitle="记录与分发（非关系链社交）" />

      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">发布入口（baseline）</h2>
        <p className="mt-2 text-sm text-slate-600">当前为 MVP baseline：支持文本 + 绑定条目 + 媒体预览流程占位。</p>
      </section>

      <section className="space-y-3">
        {posts.map((post) => (
          <article key={post.id} className="surface-base rounded-card p-4">
            <p className="text-sm">{post.contentText}</p>
            <p className="mt-1 text-xs text-slate-600">mood: {post.mood ?? "-"} · tags: {post.tags.join(", ")}</p>
            {post.boundItem ? (
              <Link href={`/detail/${post.boundItem.module}/${post.boundItem.itemId}`} className="focus-ring btn-secondary mt-2 inline-block px-2 py-1 text-xs">
                绑定条目: {post.boundItem.title}
              </Link>
            ) : null}
            <div className="mt-3 flex gap-2">
              <Link href="/share/circle/demo-token" className="focus-ring btn-primary px-3 py-1 text-xs">
                share
              </Link>
              <Link
                href="/share/circle/demo-token?revoke=1"
                className="focus-ring rounded-full border border-rose-300 bg-rose-50/70 px-3 py-1 text-xs text-rose-700 hover:bg-rose-100"
              >
                revoke share
              </Link>
              <Link href="/album" className="focus-ring btn-secondary px-3 py-1 text-xs">
                选图/同步到相册
              </Link>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
