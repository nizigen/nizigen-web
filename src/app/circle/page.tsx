import { PageFallback } from "@/lib/page-fallback";

export default function CirclePage() {
  return (
    <PageFallback
      title="朋友圈"
      subtitle="图文记录与分发"
      emptyDescription="还没有帖子，点击发布入口创建第一条记录。"
    />
  );
}
