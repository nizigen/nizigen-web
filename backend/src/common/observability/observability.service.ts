import { Injectable } from "@nestjs/common";

type MetricKey =
  | "discover_requests"
  | "discover_failures"
  | "album_upload_requests"
  | "album_upload_failures"
  | "share_projection_requests"
  | "share_projection_failures"
  | "circle_album_sync_requested_total";

const THRESHOLDS = {
  errorRate5m: 0.03,
  sourceFailure10m: 0.2,
  shareFailure10m: 0.05
} as const;

@Injectable()
export class ObservabilityService {
  private readonly counters = new Map<MetricKey, number>();

  increment(key: MetricKey, value = 1) {
    this.counters.set(key, (this.counters.get(key) ?? 0) + value);
  }

  getSnapshot() {
    const discoverRequests = this.counters.get("discover_requests") ?? 0;
    const discoverFailures = this.counters.get("discover_failures") ?? 0;
    const albumUploadRequests = this.counters.get("album_upload_requests") ?? 0;
    const albumUploadFailures = this.counters.get("album_upload_failures") ?? 0;
    const shareRequests = this.counters.get("share_projection_requests") ?? 0;
    const shareFailures = this.counters.get("share_projection_failures") ?? 0;
    const circleAlbumSyncRequestedTotal = this.counters.get("circle_album_sync_requested_total") ?? 0;

    const ratios = {
      discoverFailureRatio: discoverRequests ? discoverFailures / discoverRequests : 0,
      albumUploadFailureRatio: albumUploadRequests ? albumUploadFailures / albumUploadRequests : 0,
      shareProjectionFailureRatio: shareRequests ? shareFailures / shareRequests : 0
    };

    const alerts = {
      errorRate5mExceeded:
        ratios.discoverFailureRatio > THRESHOLDS.errorRate5m ||
        ratios.albumUploadFailureRatio > THRESHOLDS.errorRate5m,
      sourceFailure10mExceeded: ratios.discoverFailureRatio > THRESHOLDS.sourceFailure10m,
      shareFailure10mExceeded: ratios.shareProjectionFailureRatio > THRESHOLDS.shareFailure10m
    };

    return {
      counters: {
        discoverRequests,
        discoverFailures,
        albumUploadRequests,
        albumUploadFailures,
        shareRequests,
        shareFailures,
        circleAlbumSyncRequestedTotal
      },
      ratios,
      thresholds: THRESHOLDS,
      alerts
    };
  }
}
