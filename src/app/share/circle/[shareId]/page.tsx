import { PageFallback } from "@/lib/page-fallback";

export default async function CircleSharePage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;

  return (
    <PageFallback
      title={`圈子分享 / ${shareId}`}
      subtitle="只读公开投影视图"
      emptyDescription="分享内容不存在、已撤销或已过期。"
    />
  );
}
