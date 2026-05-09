import { mockItems, mockProgress, mockRatings } from "@/data/mock-content";
import { ModuleType } from "@/domain/entities/common";

export type DetailVm = {
  id: string;
  module: ModuleType;
  title: string;
  subtitle?: string;
  status: string;
  progressSummary: string;
  score?: number;
  favorite: boolean;
  tags: string[];
  source?: string;
  moments: Array<{ id: string; text: string; anchor?: string }>;
};

export function getDetailVm(ownerUserId: string, module: ModuleType, id: string): DetailVm | null {
  const item = mockItems.find((row) => row.ownerUserId === ownerUserId && row.module === module && row.id === id);
  if (!item) {
    return null;
  }

  const progress = mockProgress.find((row) => row.ownerUserId === ownerUserId && row.itemId === id);
  const rating = mockRatings.find((row) => row.ownerUserId === ownerUserId && row.itemId === id);

  return {
    id: item.id,
    module: item.module,
    title: item.title,
    subtitle: item.subtitle,
    status: item.status,
    progressSummary: progress ? `${progress.current}${progress.total ? `/${progress.total}` : ""} ${progress.unit}` : "未开始",
    score: rating?.score,
    favorite: Boolean(item.favorite),
    tags: item.tags,
    source: item.source,
    moments: [
      { id: `${id}-m1`, text: "这集演出节奏非常好", anchor: module === "anime" ? "EP 6" : undefined },
      { id: `${id}-m2`, text: "角色塑造更完整了" }
    ]
  };
}
