import { ContentItem, ItemRating, ProgressRecord } from "@/domain/entities/content";

const now = new Date().toISOString();

export const mockItems: ContentItem[] = [
  {
    id: "a1",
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
    id: "a2",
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
    id: "c1",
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
    id: "n1",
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
    id: "g1",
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
    id: "gd1",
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
    id: "p-a1",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "a1",
    current: 6,
    total: 12,
    unit: "episode",
    status: "in_progress",
    lastProgressAt: now
  },
  {
    id: "p-c1",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "c1",
    current: 85,
    total: 120,
    unit: "chapter",
    status: "in_progress",
    lastProgressAt: now
  }
];

export const mockRatings: ItemRating[] = [
  {
    id: "r-a1",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "a1",
    score: 8.6
  },
  {
    id: "r-a2",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "a2",
    score: 7.9
  },
  {
    id: "r-c1",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "c1",
    score: 8.2
  },
  {
    id: "r-g1",
    ownerUserId: "test_user_a",
    createdAt: now,
    updatedAt: now,
    itemId: "g1",
    score: 9.0
  }
];
