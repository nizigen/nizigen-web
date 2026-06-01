import { afterEach, describe, expect, it, vi } from "vitest";

import {
  testGoogleDriveBrowserImageRoundTrip,
  uploadGoogleDriveBrowserBlob
} from "@/modules/settings/cloud/google-drive-browser-sync";

function createStorageStub() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key)
  };
}

function installCachedToken() {
  const localStorage = createStorageStub();
  localStorage.setItem(
    "nizigen.googleDrive.token.v1",
    JSON.stringify({
      accessToken: "drive-token",
      expiresAt: Date.now() + 3_600_000,
      scope: "https://www.googleapis.com/auth/drive.appdata"
    })
  );
  vi.stubGlobal("window", { localStorage });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("google drive browser sync", () => {
  it("uploads blobs to appDataFolder with the original mime type", async () => {
    installCachedToken();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ files: [] }))
      .mockResolvedValueOnce(Response.json({ id: "drive-file-1", name: "apps__nizigen__probe.png", size: "3" }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await uploadGoogleDriveBrowserBlob(
      "/apps/nizigen/probe.png",
      new Blob(["png"], { type: "image/png" }),
      "image/png"
    );

    expect(result).toMatchObject({
      path: "/apps/nizigen/probe.png",
      driveName: "apps__nizigen__probe.png",
      fileId: "drive-file-1",
      size: 3
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, uploadInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(uploadInit.method).toBe("POST");
    expect(uploadInit.headers).toMatchObject({
      authorization: "Bearer drive-token"
    });
    const bodyText = await (uploadInit.body as Blob).text();
    expect(bodyText).toContain('"parents":["appDataFolder"]');
    expect(bodyText).toContain('"mimeType":"image/png"');
    expect(bodyText).toContain("Content-Type: image/png");
    expect(bodyText).toContain("png");
  });

  it("verifies image upload and download size during the round trip probe", async () => {
    installCachedToken();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ files: [] }))
      .mockResolvedValueOnce(Response.json({ id: "drive-file-1", name: "apps__nizigen__probes__google-drive-image-probe.png", size: "68" }))
      .mockResolvedValueOnce(Response.json({ files: [{ id: "drive-file-1", name: "apps__nizigen__probes__google-drive-image-probe.png" }] }))
      .mockResolvedValueOnce(new Response(new Blob([new Uint8Array(68)], { type: "image/png" })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(testGoogleDriveBrowserImageRoundTrip()).resolves.toMatchObject({
      path: "/apps/nizigen/probes/google-drive-image-probe.png",
      driveName: "apps__nizigen__probes__google-drive-image-probe.png",
      fileId: "drive-file-1",
      uploadedBytes: 68,
      downloadedBytes: 68
    });
  });

  it("rejects the image round trip when downloaded bytes do not match", async () => {
    installCachedToken();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ files: [] }))
      .mockResolvedValueOnce(Response.json({ id: "drive-file-1", name: "apps__nizigen__probes__google-drive-image-probe.png", size: "68" }))
      .mockResolvedValueOnce(Response.json({ files: [{ id: "drive-file-1", name: "apps__nizigen__probes__google-drive-image-probe.png" }] }))
      .mockResolvedValueOnce(new Response(new Blob([new Uint8Array(2)], { type: "image/png" })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(testGoogleDriveBrowserImageRoundTrip()).rejects.toThrow(
      "GOOGLE_DRIVE_IMAGE_ROUND_TRIP_SIZE_MISMATCH:2:68"
    );
  });
});
