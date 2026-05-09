import { PageFallback } from "@/lib/page-fallback";

export default function SettingsPage() {
  return (
    <PageFallback
      title="设置"
      subtitle="系统配置中心"
      emptyDescription="请选择左侧分类进入设置项；当前分类尚未配置数据。"
    />
  );
}
