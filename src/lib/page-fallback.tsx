import { PageHeader } from "@/components/ui/PageHeader";
import { StatePanel } from "@/components/state/StatePanel";

type PageFallbackProps = {
  title: string;
  subtitle: string;
  emptyDescription: string;
};

export function PageFallback({ title, subtitle, emptyDescription }: PageFallbackProps) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <StatePanel title="这条路径暂时还没开放完整操作" description={emptyDescription} />
    </div>
  );
}
