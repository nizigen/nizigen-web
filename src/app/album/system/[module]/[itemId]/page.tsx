import { PageFallback } from "@/lib/page-fallback";

export default async function AlbumSystemFolderPage({
  params
}: {
  params: Promise<{ module: string; itemId: string }>;
}) {
  const { module, itemId } = await params;

  return (
    <PageFallback
      title={`系统相册 / ${module} / ${itemId}`}
      subtitle="内容绑定系统文件夹"
      emptyDescription="该系统文件夹暂无素材，创建 Moments 或圈子媒体后会自动同步。"
    />
  );
}
