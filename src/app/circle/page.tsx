import { CircleComposer } from "@/components/circle/CircleComposer";
import { CircleEmptyState } from "@/components/circle/CircleEmptyState";
import { CirclePostCard } from "@/components/circle/CirclePostCard";
import { getCirclePostsForPage, runCircleWriteAction } from "@/modules/circle/services/circle-service";
import { getCategoryCards } from "@/modules/library/services/library-service";
import { getMineVmForPage } from "@/modules/mine/services/mine-service";

type SearchParams = Promise<{ action?: string; id?: string }>;

export default async function CirclePage({ searchParams }: { searchParams: SearchParams }) {
  const query = await searchParams;
  const actionMessage = await runCircleWriteAction(query.action, query.id);
  const [posts, mine, animeCards, comicCards] = await Promise.all([
    getCirclePostsForPage(),
    getMineVmForPage(),
    getCategoryCards("test_user_a", "anime", "recent_updated", {}),
    getCategoryCards("test_user_a", "comic", "recent_updated", {})
  ]);

  const identity = {
    displayName: mine.displayName,
    avatarUrl: mine.avatarUrl,
    bio: mine.bio,
    heroImage: mine.showcase?.["circle-hero"]?.[0]?.thumbnailUrl ?? null
  };

  const bindTargets = [...animeCards.slice(0, 12), ...comicCards.slice(0, 12)].map((card) => ({
    module: card.module,
    itemId: card.id,
    title: card.title
  }));

  return (
    <div className="space-y-4 md:space-y-5">
      <CircleComposer actionMessage={actionMessage} postCount={posts.length} identity={identity} bindTargets={bindTargets} />

      {posts.length === 0 ? (
        <CircleEmptyState />
      ) : (
        <section className="space-y-0" aria-label="朋友圈动态列表">
          {posts.map((post) => (
            <CirclePostCard key={post.id} post={post} identity={identity} />
          ))}
        </section>
      )}
    </div>
  );
}
