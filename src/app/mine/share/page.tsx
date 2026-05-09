import { PageFallback } from "@/lib/page-fallback";

export default function MineSharePage() {
  return (
    <PageFallback
      title="我的 / 分享视图"
      subtitle="公开白名单预览"
      emptyDescription="当前未开启公开分享，前往分享设置面板启用。"
    />
  );
}
