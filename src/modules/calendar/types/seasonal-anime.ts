import { z } from "zod";

export const SeasonalAnimeItemSchema = z.object({
  source: z.literal("bgmlist"),
  sourceItemId: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  coverUrl: z.string().optional(),
  summary: z.string().optional(),
  airDate: z.string().optional(),
  broadcastAt: z.string().optional(),
  recurrence: z.string().optional(),
  platform: z.string().optional(),
  provider: z.string(),
  sites: z.array(z.string()),
  importedItemId: z.string().optional()
});

export const SeasonalAnimeResponseSchema = z.object({
  data: z.object({
    source: z.literal("bgmlist"),
    items: z.array(SeasonalAnimeItemSchema),
    sourceCandidates: z.array(z.object({
      id: z.enum(["bgmlist", "yuc", "hazx"]),
      label: z.string(),
      role: z.enum(["active", "reference"]),
      href: z.string()
    }))
  })
});

export type SeasonalAnimeItem = z.infer<typeof SeasonalAnimeItemSchema>;
export type SeasonalAnimeResponse = z.infer<typeof SeasonalAnimeResponseSchema>;
