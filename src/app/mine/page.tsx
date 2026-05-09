import { PageFallback } from "@/lib/page-fallback";

export default function MinePage() {
  return (
    <PageFallback
      title="我的"
      subtitle="ACG 身份页（私有模式）"
      emptyDescription="尚未设置个人资料，先完善头像、标签与偏好内容。"
    />
  );
}
