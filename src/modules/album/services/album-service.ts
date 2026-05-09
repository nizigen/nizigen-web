export type AlbumAssetVm = {
  id: string;
  hash: string;
  title: string;
  url: string;
  sourceType: "circle_local_upload" | "circle_album_ref" | "detail_capture" | "album_local_upload" | "external_import";
  synced: boolean;
};

const assets: AlbumAssetVm[] = [
  {
    id: "asset-1",
    hash: "sha256:111",
    title: "20260509_event_rem",
    url: "https://placehold.co/300x300",
    sourceType: "circle_local_upload",
    synced: true
  },
  {
    id: "asset-2",
    hash: "sha256:222",
    title: "20260509_event_emilia",
    url: "https://placehold.co/300x300",
    sourceType: "detail_capture",
    synced: true
  }
];

export function getAlbumAssets(): AlbumAssetVm[] {
  return assets;
}
