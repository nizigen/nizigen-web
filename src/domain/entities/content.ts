import { AuditedEntity, ModuleType, StatusState } from "@/domain/entities/common";

export type ContentItem = AuditedEntity & {
  module: ModuleType;
  title: string;
  subtitle?: string;
  status: StatusState;
  source?: string;
  sourceItemId?: string;
  coverUrl?: string;
  notes?: string;
  favorite?: boolean;
  tags: string[];
};

export type ProgressRecord = AuditedEntity & {
  itemId: string;
  current: number;
  total?: number;
  unit: string;
  status: StatusState;
  lastProgressAt?: string;
};

export type ItemMoment = AuditedEntity & {
  itemId: string;
  module: ModuleType;
  contentText?: string;
  moodTag?: "happy" | "calm" | "sad" | "excited" | "tired";
  anchor?: Record<string, string | number>;
  screenshotAssetIds: string[];
};

export type ItemRating = AuditedEntity & {
  itemId: string;
  score: number;
};
