import Link from "next/link";
import { CircleCreateForm, CircleDeleteForm } from "@/app/circle/CircleWriteForms";
import { PageHeader } from "@/components/ui/PageHeader";
import { getCirclePostsForPage, runCircleWriteAction } from "@/modules/circle/services/circle-service";

type SearchParams = Promise<{ action?: string; id?: string }>;

export default async function CirclePage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const actionMessage = await runCircleWriteAction(query.action, query.id);
  const posts = await getCirclePostsForPage();

  return (
    <div className="space-y-5">
      <PageHeader title="朋友圈" subtitle="记录与分发（非关系链社交）" />
      {actionMessage ? <p className="surface-base rounded-card border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">{actionMessage}</p> : null}

      <section className="surface-base rounded-card p-4">
        <h2 className="text-sm font-semibold">发布入口（baseline）</h2>
        <p className="mt-2 text-sm text-slate-600">当前为 MVP baseline：支持文本 + 绑定条目 + 媒体预览流程占位。</p>
        <Link href="/circle?action=create-demo-post" className="focus-ring btn-secondary mt-3 inline-block px-3 py-1 text-xs">
          发布示例帖子（POST）
        </Link>
        <CircleCreateForm />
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
              <Link href={`/circle?action=share-post&id=${post.id}`} className="focus-ring btn-primary px-3 py-1 text-xs">
                share
              </Link>
              <Link
                href={`/circle?action=revoke-post-share&id=${post.id}`}
                className="focus-ring rounded-full border border-rose-300 bg-rose-50/70 px-3 py-1 text-xs text-rose-700 hover:bg-rose-100"
              >
                revoke share
              </Link>
              <Link href="/album" className="focus-ring btn-secondary px-3 py-1 text-xs">
                选图/同步到相册
              </Link>
              <Link href={`/circle?action=share-post&id=${post.id}`} className="focus-ring btn-secondary px-3 py-1 text-xs">
                share(api)
              </Link>
              <Link href={`/circle?action=revoke-post-share&id=${post.id}`} className="focus-ring btn-secondary px-3 py-1 text-xs">
                revoke(api)
              </Link>
              <Link href={`/circle?action=delete-post&id=${post.id}`} className="focus-ring rounded-full border border-rose-300 bg-rose-50/70 px-3 py-1 text-xs text-rose-700 hover:bg-rose-100">
                delete(api)
              </Link>
              <CircleDeleteForm id={post.id} />
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
