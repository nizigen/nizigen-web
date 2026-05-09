export type CirclePostVm = {
  id: string;
  contentText: string;
  mood?: "happy" | "calm" | "sad" | "excited" | "tired";
  tags: string[];
  mediaUrls: string[];
  boundItem?: { module: string; itemId: string; title: string };
  createdAt: string;
};

const posts: CirclePostVm[] = [
  {
    id: "post-1",
    contentText: "今天把地狱乐补到 EP7，节奏很稳。",
    mood: "excited",
    tags: ["追番", "周末"],
    mediaUrls: ["https://placehold.co/320x200"],
    boundItem: { module: "anime", itemId: "a1", title: "地狱乐 第二季" },
    createdAt: "2026-05-09"
  }
];

export function getCirclePosts(): CirclePostVm[] {
  return posts;
}
