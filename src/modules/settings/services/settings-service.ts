export type SettingsCategory =
  | "general"
  | "appearance"
  | "notifications"
  | "data-backup"
  | "discover-sources"
  | "account-security"
  | "cloud-storage";

export type SettingsVm = {
  categories: Array<{ key: SettingsCategory; label: string; summary: string }>;
  discoverSourcePriority: Record<"anime" | "comic" | "novel" | "game" | "goods", string[]>;
  cloudStorage: {
    normalProviders: string[];
    nsfwProvider?: string;
    classificationPolicy: "normal_default_manual_nsfw";
  };
};

export function getSettingsVm(): SettingsVm {
  return {
    categories: [
      { key: "general", label: "General", summary: "通用偏好与基础行为" },
      { key: "appearance", label: "Appearance", summary: "外观与布局密度" },
      { key: "notifications", label: "Notifications", summary: "站内通知与免打扰" },
      { key: "data-backup", label: "Data & Backup", summary: "导入导出与缓存清理" },
      { key: "discover-sources", label: "Discover Sources", summary: "来源优先级与可用性" },
      { key: "account-security", label: "Account & Security", summary: "会话与设备管理" },
      { key: "cloud-storage", label: "Cloud Storage", summary: "普通/NSFW 存储车道" }
    ],
    discoverSourcePriority: {
      anime: ["bangumi", "anilist"],
      comic: ["bangumi", "anilist"],
      novel: ["bangumi"],
      game: ["steam", "igdb"],
      goods: ["bangumi", "image_search"]
    },
    cloudStorage: {
      normalProviders: ["quark", "baidu"],
      nsfwProvider: "nsfw-dedicated",
      classificationPolicy: "normal_default_manual_nsfw"
    }
  };
}
