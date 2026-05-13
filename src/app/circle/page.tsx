import { CircleComposer } from "@/components/circle/CircleComposer";
import { CircleEmptyState } from "@/components/circle/CircleEmptyState";
import { CirclePostCard } from "@/components/circle/CirclePostCard";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";
import { getCirclePostsForPage, runCircleWriteAction } from "@/modules/circle/services/circle-service";

type SearchParams = Promise<{ action?: string; id?: string }>;

export default async function CirclePage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const actionMessage = await runCircleWriteAction(query.action, query.id);
  const [posts, mine] = await Promise.all([getCirclePostsForPage(), getMineVmForPage()]);
  const identity = {
    displayName: mine.displayName,
    avatarUrl: mine.avatarUrl
  };

  return (
    <div className="space-y-5 lg:space-y-6">
      <CircleComposer actionMessage={actionMessage} postCount={posts.length} identity={identity} />

      {posts.length === 0 ? (
        <CircleEmptyState />
      ) : (
        <section className="space-y-3" aria-label="朋友圈动态列表">
          {posts.map((post) => (
            <CirclePostCard key={post.id} post={post} identity={identity} />
          ))}
        </section>
      )}
    </div>
  );
}
