import { PageFallback } from "@/lib/page-fallback";

export default function AlbumTrashPage() {
  return (
    <PageFallback
      title="相册回收站"
      subtitle="软删除资源恢复与清理"
      emptyDescription="回收站为空，暂无可恢复或永久删除的资源。"
    />
  );
}
