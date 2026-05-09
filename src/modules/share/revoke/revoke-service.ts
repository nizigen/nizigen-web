import { revokePublicShare } from "@/modules/share/services/share-service";

export type RevokeShareResult = {
  shareId: string;
  revoked: boolean;
};

export function revokeShareById(shareId: string): RevokeShareResult {
  return {
    shareId,
    revoked: revokePublicShare(shareId)
  };
}
