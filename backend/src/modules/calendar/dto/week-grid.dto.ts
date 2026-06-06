import { IsIn, IsOptional, IsString, Matches } from "class-validator";

export class GetWeekGridQueryDto {
  @IsIn(["anime", "comic"])
  module!: "anime" | "comic";

  @IsOptional()
  @Matches(/^\d{4}-W\d{2}$/, { message: "week must be ISO format YYYY-Www" })
  week?: string;

  @IsOptional()
  @IsString()
  tz?: string;
}

export type WeekGridDayOfWeek = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type WeekGridItem = {
  eventId: string;
  module: "anime" | "comic";
  itemId?: string;
  title: string;
  coverUrl?: string;
  occurAt: string;
  occurDate: string;
  episodeNumber?: number;
  episodeLabel?: string;
  recurrence?: string;
  mappedDetailPath?: string;
  source: string;
  scheduleProvider?: string;
  collectionState?: {
    key: string;
    label: string;
  };
  isUserAdjusted: boolean;
};

export type WeekGridDay = {
  dayOfWeek: WeekGridDayOfWeek;
  date: string;
  items: WeekGridItem[];
};

export type WeekGridUpdateNotification = {
  id: string;
  module: "anime" | "comic";
  itemId?: string;
  title: string;
  coverUrl?: string;
  source: string;
  occurAt: string;
  occurDate: string;
  episodeLabel?: string;
  message: string;
  mappedDetailPath?: string;
  read: boolean;
};

export type WeekGridResponse = {
  data: {
    weekMeta: {
      weekKey: string;
      startDate: string;
      endDate: string;
      module: "anime" | "comic";
      timezone: string;
    };
    days: WeekGridDay[];
    notifications: {
      total: number;
      unread: number;
      items: WeekGridUpdateNotification[];
    };
  };
};

export type SeasonalAnimeItem = {
  source: "bgmlist";
  sourceItemId: string;
  title: string;
  subtitle?: string;
  airDate?: string;
  broadcastAt?: string;
  recurrence?: string;
  platform?: string;
  provider: string;
  sites: string[];
  importedItemId?: string;
};

export type SeasonalAnimeResponse = {
  data: {
    source: "bgmlist";
    items: SeasonalAnimeItem[];
    sourceCandidates: Array<{
      id: "bgmlist" | "yuc" | "hazx";
      label: string;
      role: "active" | "reference";
      href: string;
    }>;
  };
};
