import { PageFallback } from "@/lib/page-fallback";

export default async function CreatePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;

  return (
    <PageFallback
      title={`把 ${module} 收进内容库`}
      subtitle="当前版本优先支持从发现页导入，而不是手动新建。"
      emptyDescription="如果你想把一部新作品收进来，先去发现页搜索并导入。这样封面、标题和基础信息会一起带回来，不用手动补录。"
    />
  );
}
