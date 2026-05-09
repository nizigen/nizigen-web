import { PageFallback } from "@/lib/page-fallback";

export default async function EditPage({
  params
}: {
  params: Promise<{ module: string; id: string }>;
}) {
  const { module, id } = await params;

  return (
    <PageFallback
      title={`编辑 / ${module} / ${id}`}
      subtitle="编辑页（支持取消与脏状态提示）"
      emptyDescription="编辑上下文加载失败，请返回详情页重试。"
    />
  );
}
