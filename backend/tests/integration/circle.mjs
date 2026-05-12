import { log, okStatus, OWNER_ALICE } from './helpers.mjs';

export async function runCircleScenario({ req, prisma, suffix }) {
  const postCreate = await req('/circle/posts', {
    method: 'POST',
    userId: 'alice',
    body: {
      contentText: `Share Post ${suffix}`,
      mood: 'calm',
      tags: ['integration'],
      media: [{ mode: 'upload', tempUploadKey: 'https://img.example/1.jpg', mimeType: 'image/jpeg' }]
    }
  });
  if (!okStatus(postCreate.status) || !postCreate.json?.data?.id) {
    throw new Error(`circle post create failed: ${postCreate.status} ${postCreate.text}`);
  }

  const postId = postCreate.json.data.id;
  const shareCreate = await req(`/circle/posts/${postId}/share`, {
    method: 'POST',
    userId: 'alice',
    body: { expiresInDays: 3 }
  });
  if (!okStatus(shareCreate.status) || !shareCreate.json?.data?.shareId) {
    throw new Error(`share create failed: ${shareCreate.status} ${shareCreate.text}`);
  }

  const circleList = await req('/circle/posts', { userId: 'alice' });
  if (circleList.status !== 200 || !Array.isArray(circleList.json?.data)) {
    throw new Error(`circle list failed: ${circleList.status} ${circleList.text}`);
  }
  const hasPost = circleList.json.data.some((x) => x.id === postId);
  if (!hasPost) {
    throw new Error(`circle list does not contain created post ${postId}`);
  }

  const circleOutbox = await prisma.outboxEvent.findMany({
    where: {
      ownerUserId: OWNER_ALICE,
      aggregateId: postId,
      eventType: { in: ['circle_post_created', 'circle_album_sync_requested', 'circle_share_generated'] }
    }
  });
  const eventTypes = new Set(circleOutbox.map((x) => x.eventType));
  for (const required of ['circle_post_created', 'circle_album_sync_requested', 'circle_share_generated']) {
    if (!eventTypes.has(required)) {
      throw new Error(`outbox missing ${required} for post ${postId}`);
    }
  }
  log('[OK] circle outbox events persisted');

  const shareId = shareCreate.json.data.shareId;
  const publicRead = await req(`/share/circle/${shareId}`);
  if (publicRead.status !== 200 || publicRead.json?.data?.shareId !== shareId) {
    throw new Error(`public share read failed: ${publicRead.status} ${publicRead.text}`);
  }

  const revoke = await req(`/share/circle/post/${postId}/revoke`, {
    method: 'POST',
    userId: 'alice'
  });
  if (!okStatus(revoke.status)) {
    throw new Error(`share revoke failed: ${revoke.status} ${revoke.text}`);
  }

  const publicReadAfterRevoke = await req(`/share/circle/${shareId}`);
  if (publicReadAfterRevoke.status !== 404) {
    throw new Error(
      `revoked share should be 404, got ${publicReadAfterRevoke.status} ${publicReadAfterRevoke.text}`
    );
  }

  const circleDelete = await req(`/circle/posts/${postId}`, {
    method: 'DELETE',
    userId: 'alice'
  });
  if (circleDelete.status !== 200) {
    throw new Error(`circle delete failed: ${circleDelete.status} ${circleDelete.text}`);
  }

  log('[OK] share lifecycle works (create/read/revoke/invalidate)');
}
