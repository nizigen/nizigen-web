import { PageFallback } from "@/lib/page-fallback";

export default async function CreatePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;

  return (
    <PageFallback
      title={`创建 / ${module}`}
      subtitle="新建内容记录"
      emptyDescription="请填写基础信息后保存，保存后将出现在内容库中。"
    />
  );
}
