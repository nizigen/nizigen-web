import { z } from "zod";

export const ModuleSchema = z.enum(["anime", "comic"]);
export const DayOfWeekSchema = z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]);

export const WeekGridItemSchema = z.object({
  eventId: z.string(),
  module: ModuleSchema,
  itemId: z.string().optional(),
  title: z.string(),
  coverUrl: z.string().optional(),
  occurAt: z.string(),
  occurDate: z.string(),
  episodeNumber: z.number().int().optional(),
  episodeLabel: z.string().optional(),
  recurrence: z.string().optional(),
  mappedDetailPath: z.string().optional(),
  source: z.string(),
  scheduleProvider: z.string().optional(),
  collectionState: z.object({
    key: z.string(),
    label: z.string()
  }).optional(),
  isUserAdjusted: z.boolean()
});

export const WeekGridDaySchema = z.object({
  dayOfWeek: DayOfWeekSchema,
  date: z.string(),
  items: z.array(WeekGridItemSchema)
});

export const WeekGridUpdateNotificationSchema = z.object({
  id: z.string(),
  module: ModuleSchema,
  itemId: z.string().optional(),
  title: z.string(),
  coverUrl: z.string().optional(),
  source: z.string(),
  occurAt: z.string(),
  occurDate: z.string(),
  episodeLabel: z.string().optional(),
  message: z.string(),
  mappedDetailPath: z.string().optional(),
  read: z.boolean()
});

export const WeekGridResponseSchema = z.object({
  data: z.object({
    weekMeta: z.object({
      weekKey: z.string(),
      startDate: z.string(),
      endDate: z.string(),
      module: ModuleSchema,
      timezone: z.string()
    }),
    days: z.array(WeekGridDaySchema).length(7),
    notifications: z.object({
      total: z.number().int().nonnegative(),
      unread: z.number().int().nonnegative(),
      items: z.array(WeekGridUpdateNotificationSchema)
    }).default({ total: 0, unread: 0, items: [] })
  })
});

export type WeekGridResponse = z.infer<typeof WeekGridResponseSchema>;
export type WeekGridDay = z.infer<typeof WeekGridDaySchema>;
export type WeekGridItem = z.infer<typeof WeekGridItemSchema>;
export type WeekGridUpdateNotification = z.infer<typeof WeekGridUpdateNotificationSchema>;
export type CalendarModule = z.infer<typeof ModuleSchema>;
export type DayOfWeek = z.infer<typeof DayOfWeekSchema>;
