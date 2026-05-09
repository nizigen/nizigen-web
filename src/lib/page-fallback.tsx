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
      <StatePanel title="内容准备中" description={emptyDescription} actionLabel="刷新" />
    </div>
  );
}
