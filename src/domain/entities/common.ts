export type ModuleType = "anime" | "comic" | "novel" | "game" | "goods" | "circle";

export type OwnerScoped = {
  ownerUserId: string;
};

export type AuditedEntity = OwnerScoped & {
  id: string;
  createdAt: string;
  updatedAt: string;
  createdByUserId?: string;
  updatedByUserId?: string;
};

export type StatusState = "planned" | "in_progress" | "completed" | "paused" | "dropped";
