import { AuditedEntity, ModuleType } from "@/domain/entities/common";

export type CirclePost = AuditedEntity & {
  contentText?: string;
  visibility: "private";
  mood?: "happy" | "calm" | "sad" | "excited" | "tired";
  tags: string[];
  boundItem?: {
    module: ModuleType;
    itemId: string;
    itemTitleSnapshot: string;
    itemCoverSnapshot?: string;
  };
  mediaIds: string[];
};

export type CircleShareProjection = {
  shareId: string;
  shareLandingMode: "none" | "public_readonly";
  generatedAt: string;
  expiresAt?: string;
  contentText?: string;
  media: Array<{ url: string; caption?: string }>;
  mood?: string;
  tags: string[];
  boundItem?: {
    module?: ModuleType;
    itemTitleSnapshot?: string;
  };
  createdAt: string;
};
