import { ContentItem, ItemRating, ProgressRecord } from "@/domain/entities/content";

const now = new Date().toISOString();

export const mockItems: ContentItem[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    module: "anime",
    title: "地狱乐 第二季",
    subtitle: "Jigokuraku S2",
    status: "in_progress",
    source: "bangumi",
    sourceItemId: "9585",
    coverUrl: "https://placehold.co/320x460",
    tags: ["action", "dark"],
    favorite: true
  },
  {
    id: "11111111-1111-4111-8111-111111111121",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    module: "anime",
    title: "鬼人幻灯抄",
    status: "planned",
    source: "anilist",
    sourceItemId: "9177",
    coverUrl: "https://placehold.co/320x460",
    tags: ["mystery"]
  },
  {
    id: "11111111-1111-4111-8111-111111111113",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    module: "comic",
    title: "蓝色监狱",
    status: "in_progress",
    coverUrl: "https://placehold.co/320x460",
    tags: ["sports"]
  },
  {
    id: "11111111-1111-4111-8111-111111111131",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    module: "novel",
    title: "狼与香辛料",
    status: "completed",
    coverUrl: "https://placehold.co/320x460",
    tags: ["fantasy", "travel"]
  },
  {
    id: "11111111-1111-4111-8111-111111111141",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    module: "game",
    title: "P5R",
    status: "in_progress",
    coverUrl: "https://placehold.co/320x460",
    tags: ["jrpg"]
  },
  {
    id: "11111111-1111-4111-8111-111111111151",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    module: "goods",
    title: "初音 手办",
    status: "planned",
    coverUrl: "https://placehold.co/320x460",
    tags: ["figure"]
  }
];

export const mockProgress: ProgressRecord[] = [
  {
    id: "11111111-1111-4111-8111-111111111211",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "11111111-1111-4111-8111-111111111111",
    current: 6,
    total: 12,
    unit: "episode",
    status: "in_progress",
    lastProgressAt: now
  },
  {
    id: "11111111-1111-4111-8111-111111111213",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "11111111-1111-4111-8111-111111111113",
    current: 85,
    total: 120,
    unit: "chapter",
    status: "in_progress",
    lastProgressAt: now
  }
];

export const mockRatings: ItemRating[] = [
  {
    id: "11111111-1111-4111-8111-111111111311",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "11111111-1111-4111-8111-111111111111",
    score: 8.6
  },
  {
    id: "11111111-1111-4111-8111-111111111321",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "11111111-1111-4111-8111-111111111121",
    score: 7.9
  },
  {
    id: "11111111-1111-4111-8111-111111111313",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "11111111-1111-4111-8111-111111111113",
    score: 8.2
  },
  {
    id: "11111111-1111-4111-8111-111111111341",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "11111111-1111-4111-8111-111111111141",
    score: 9.0
  }
];
