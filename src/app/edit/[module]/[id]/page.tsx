import { PageFallback } from "@/lib/page-fallback";

export default async function EditPage({
  params
}: {
  params: Promise<{ module: string; id: string }>;
}) {
  const { module, id } = await params;

  return (
    <PageFallback
      title={`修改这条 ${module} 记录`}
      subtitle="当前版本把常用修改入口收进了详情页。"
      emptyDescription={`这条记录的常用修改动作已经放到详情页里了。回到详情页后，可以直接更新进度、评分和感想，不需要再进入独立编辑页。`}
    />
  );
}
