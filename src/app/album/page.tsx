import { PageFallback } from "@/lib/page-fallback";

export default function AlbumPage() {
  return (
    <PageFallback
      title="相册"
      subtitle="资产库总览与文件夹管理"
      emptyDescription="相册为空，可导入本地图片或通过圈子/详情自动同步。"
    />
  );
}
