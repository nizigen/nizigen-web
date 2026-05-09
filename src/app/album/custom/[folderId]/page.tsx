import { PageFallback } from "@/lib/page-fallback";

export default async function AlbumCustomFolderPage({ params }: { params: Promise<{ folderId: string }> }) {
  const { folderId } = await params;

  return (
    <PageFallback
      title={`自定义文件夹 / ${folderId}`}
      subtitle="创作流程素材管理"
      emptyDescription="该文件夹当前无素材，可从总览页批量导入。"
    />
  );
}
