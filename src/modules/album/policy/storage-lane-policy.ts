import { resolveCloudProviderByLane } from "@/modules/settings/services/settings-service";

export type StorageLane = "normal" | "nsfw";

export function resolveAlbumUploadProvider(lane: StorageLane): string {
  const provider = resolveCloudProviderByLane(lane);
  if (!provider) {
    throw new Error(`CLOUD_PROVIDER_NOT_CONFIGURED:${lane}`);
  }
  return provider;
}
