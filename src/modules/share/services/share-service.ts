import { shouldUseBackendMainPath } from "@/lib/api/client";
import { fetchPublicCircleShare } from "@/modules/share/api/share-api";
import { getCirclePosts } from "@/modules/circle/services/circle-service";

export type PublicCircleShareVm = {
  shareId: string;
  generatedAt: string;
  contentText: string;
  media: Array<{ url: string; thumbnailUrl?: string; caption?: string }>;
  mood?: string;
  tags: string[];
  boundItem?: { module?: string; itemTitleSnapshot?: string };
  createdAt: string;
};

export function toPublicCircleShareRaw(vm: PublicCircleShareVm) {
  return {
    schema: "nizigen.publicCircleShare.v1",
    shareId: vm.shareId,
    generatedAt: vm.generatedAt,
    post: {
      contentText: vm.contentText,
      mood: vm.mood ?? null,
      tags: [...vm.tags],
      createdAt: vm.createdAt,
      boundItem: vm.boundItem
        ? {
            module: vm.boundItem.module ?? null,
            title: vm.boundItem.itemTitleSnapshot ?? null
          }
        : null,
      media: vm.media.map((entry) => ({
        url: entry.url,
        thumbnailUrl: entry.thumbnailUrl ?? null,
        caption: entry.caption ?? null
      }))
    }
  };
}

export type PublicCircleShareCopyVariant = {
  key: "short" | "long";
  label: string;
  text: string;
};

export type PublicCircleShareAppEditMaterial = {
  key: "wechat-qq" | "douyin-xiaohongshu";
  label: string;
  note: string;
  text: string;
};

function truncateShareText(value: string, limit: number): string {
  const trimmed = value.trim();
  if (trimmed.length <= limit) {
    return trimmed;
  }
  return `${trimmed.slice(0, limit)}...`;
}

export function buildPublicCircleShareCopyVariants(vm: PublicCircleShareVm): PublicCircleShareCopyVariant[] {
  const title = vm.boundItem?.itemTitleSnapshot?.trim();
  const tags = vm.tags.slice(0, 3).map((tag) => `#${tag}`);
  const shortBody = truncateShareText(vm.contentText, 72);
  const shortText = [title ? `关于「${title}」` : "Nizigen 手帐", shortBody, ...tags].filter(Boolean).join(" · ");
  const longParts = [
    "我在 Nizigen 记录了一条 ACGN 手帐。",
    title ? `关联作品：${title}` : null,
    vm.contentText.trim(),
    tags.length > 0 ? `标签：${tags.join(" ")}` : null
  ].filter((part): part is string => Boolean(part));

  return [
    {
      key: "short",
      label: "短句文案",
      text: shortText
    },
    {
      key: "long",
      label: "长文文案",
      text: longParts.join("\n")
    }
  ];
}

export function buildPublicCircleShareAppEditMaterials(vm: PublicCircleShareVm): PublicCircleShareAppEditMaterial[] {
  const title = vm.boundItem?.itemTitleSnapshot?.trim();
  const tags = vm.tags.slice(0, 6).map((tag) => `#${tag}`);
  const body = vm.contentText.trim();
  const titleLine = title ? `「${title}」` : "Nizigen ACGN 手帐";
  const imageLine = vm.media.length > 0 ? `公开配图：${vm.media.length} 张，可在目标 App 内继续裁剪编辑。` : "公开配图：暂无。";
  const tagLine = tags.length > 0 ? tags.join(" ") : "#Nizigen";

  return [
    {
      key: "wechat-qq",
      label: "微信 / QQ",
      note: "适合复制到聊天、空间或群公告后继续编辑。",
      text: [titleLine, body, tagLine, imageLine].filter(Boolean).join("\n")
    },
    {
      key: "douyin-xiaohongshu",
      label: "抖音 / 小红书",
      note: "适合复制到图文或视频文案编辑器，不包含平台专属发布参数。",
      text: [`标题：${titleLine}`, body, `话题：${tagLine}`, imageLine].filter(Boolean).join("\n")
    }
  ];
}

type ShareRecord = {
  shareId: string;
  postId: string;
  generatedAt: string;
  revokedAt?: string;
};

const shareRecords = new Map<string, ShareRecord>();

const DEFAULT_SHARE_ID = "share-11111111-1111-4111-8111-111111111199";

function ensureSeedShareRecord(): void {
  if (!shareRecords.has(DEFAULT_SHARE_ID)) {
    shareRecords.set(DEFAULT_SHARE_ID, {
      shareId: DEFAULT_SHARE_ID,
      postId: "11111111-1111-4111-8111-111111111112",
      generatedAt: "2026-05-09"
    });
  }
}

export function revokePublicShare(shareId: string): boolean {
  ensureSeedShareRecord();
  const current = shareRecords.get(shareId);
  if (!current || current.revokedAt) {
    return false;
  }
  shareRecords.set(shareId, {
    ...current,
    revokedAt: new Date().toISOString()
  });
  return true;
}

export function isPublicShareActive(shareId: string): boolean {
  ensureSeedShareRecord();
  const record = shareRecords.get(shareId);
  return Boolean(record && !record.revokedAt);
}

export function resetPublicShareStateForTests(shareId = DEFAULT_SHARE_ID): void {
  ensureSeedShareRecord();
  const record = shareRecords.get(shareId);
  if (!record) {
    return;
  }
  shareRecords.set(shareId, {
    ...record,
    revokedAt: undefined
  });
}

export function getPublicShareProjection(shareId: string): PublicCircleShareVm | null {
  ensureSeedShareRecord();
  const shareRecord = shareRecords.get(shareId);
  const post = getCirclePosts()[0];
  if (!post || !shareRecord || shareRecord.revokedAt) {
    return null;
  }

  return {
    shareId,
    generatedAt: shareRecord.generatedAt,
    contentText: post.contentText,
    media: post.media.map((item) => ({
      url: item.url,
      thumbnailUrl: item.thumbnailUrl ?? undefined,
      caption: item.caption ?? undefined
    })),
    mood: post.mood,
    tags: post.tags,
    boundItem: post.boundItem
      ? {
          module: post.boundItem.module,
          itemTitleSnapshot: post.boundItem.title
        }
      : undefined,
    createdAt: post.createdAt
  };
}

type GetPublicShareProjectionOptions = {
  preferLocal?: boolean;
};

export async function getPublicShareProjectionForPage(
  shareId: string,
  options: GetPublicShareProjectionOptions = {}
): Promise<PublicCircleShareVm | null> {
  if (options.preferLocal || !shouldUseBackendMainPath()) {
    return getPublicShareProjection(shareId);
  }

  try {
    const remote = await fetchPublicCircleShare(shareId);
    const post = remote.payload?.post;
    if (!post?.contentText) {
      return getPublicShareProjection(shareId);
    }

    return {
      shareId: remote.shareId,
      generatedAt: remote.generatedAt,
      contentText: post.contentText,
      media: (post.media ?? []).map((entry) => ({
        url: entry.url,
        thumbnailUrl: entry.thumbnailUrl ?? undefined,
        caption: entry.caption ?? undefined
      })),
      mood: post.mood ?? undefined,
      tags: post.tags ?? [],
      boundItem: post.boundItem
        ? {
            module: post.boundItem.module,
            itemTitleSnapshot: post.boundItem.title
          }
        : undefined,
      createdAt: post.createdAt ?? remote.generatedAt
    };
  } catch {
    return getPublicShareProjection(shareId);
  }
}
