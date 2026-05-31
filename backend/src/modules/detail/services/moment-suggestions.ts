export type MomentMoodSuggestion = "happy" | "calm" | "sad" | "excited" | "tired";

export type MomentTagSuggestion = {
  mood: MomentMoodSuggestion;
  tags: string[];
};

type SuggestMomentTagsInput = {
  contentText?: string | null;
  attachments?: Array<unknown>;
};

const moodRules: Array<{ mood: MomentMoodSuggestion; terms: string[] }> = [
  { mood: "sad", terms: ["哭", "泪", "难过", "虐", "刀", "sad", "cry"] },
  { mood: "excited", terms: ["燃", "神回", "爽", "震撼", "!", "excited", "hype"] },
  { mood: "happy", terms: ["开心", "可爱", "喜欢", "笑", "happy", "love"] },
  { mood: "tired", terms: ["累", "困", "疲惫", "补完", "tired"] }
];

const tagRules: Array<{ tag: string; terms: string[] }> = [
  { tag: "演出", terms: ["演出", "分镜", "镜头", "direction", "shot"] },
  { tag: "作画", terms: ["作画", "动画", "animation", "sakuga"] },
  { tag: "配乐", terms: ["配乐", "音乐", "ost", "music"] },
  { tag: "角色", terms: ["角色", "人物", "character"] },
  { tag: "剧情", terms: ["剧情", "伏笔", "反转", "plot", "story"] },
  { tag: "台词", terms: ["台词", "对白", "line"] }
];

function includesAny(haystack: string, terms: string[]): boolean {
  return terms.some((term) => haystack.includes(term.toLocaleLowerCase()));
}

function unique(values: string[]): string[] {
  const seen = new Set<string>();
  return values.filter((value) => {
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
}

export function suggestMomentTags(input: SuggestMomentTagsInput): MomentTagSuggestion {
  const text = (input.contentText ?? "").toLocaleLowerCase();
  const mood = moodRules.find((rule) => includesAny(text, rule.terms))?.mood ?? "calm";
  const tags = tagRules
    .filter((rule) => includesAny(text, rule.terms))
    .map((rule) => rule.tag);

  if (input.attachments && input.attachments.length > 0) {
    tags.push("截图");
  }

  return {
    mood,
    tags: unique(tags).slice(0, 5)
  };
}
