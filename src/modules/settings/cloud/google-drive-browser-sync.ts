const GOOGLE_DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const GOOGLE_IDENTITY_SCRIPT = "https://accounts.google.com/gsi/client";
const GOOGLE_DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const GOOGLE_DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3";
const TOKEN_STORAGE_KEY = "nizigen.googleDrive.token.v1";
const CLIENT_ID_STORAGE_KEY = "nizigen.googleDrive.clientId.v1";

type GoogleTokenResponse = {
  access_token?: string;
  expires_in?: number;
  scope?: string;
  error?: string;
  error_description?: string;
};

type GoogleTokenCache = {
  accessToken: string;
  expiresAt: number;
  scope: string;
};

type GoogleTokenClient = {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
};

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: GoogleTokenResponse) => void;
            error_callback?: (error: unknown) => void;
          }) => GoogleTokenClient;
        };
      };
    };
  }
}

function getClientId() {
  const builtIn = process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID?.trim() ?? "";
  if (builtIn) return builtIn;
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim() ?? "";
}

function readTokenCache(): GoogleTokenCache | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GoogleTokenCache;
    if (!parsed.accessToken || parsed.expiresAt <= Date.now() + 60_000) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeTokenCache(response: GoogleTokenResponse): GoogleTokenCache {
  if (!response.access_token) {
    throw new Error(response.error_description || response.error || "GOOGLE_DRIVE_TOKEN_MISSING");
  }
  const cache = {
    accessToken: response.access_token,
    expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000,
    scope: response.scope ?? GOOGLE_DRIVE_SCOPE
  };
  window.localStorage.setItem(TOKEN_STORAGE_KEY, JSON.stringify(cache));
  return cache;
}

function loadGoogleIdentityScript() {
  return new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GOOGLE_IDENTITY_SCRIPT}"]`);
    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("GOOGLE_IDENTITY_SCRIPT_FAILED")), { once: true });
      return;
    }
    const script = document.createElement("script");
    script.src = GOOGLE_IDENTITY_SCRIPT;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("GOOGLE_IDENTITY_SCRIPT_FAILED"));
    document.head.appendChild(script);
  });
}

export function hasCachedGoogleDriveToken() {
  return Boolean(readTokenCache());
}

export function hasGoogleDriveClientId() {
  return Boolean(getClientId());
}

export function saveGoogleDriveClientId(clientId: string) {
  const next = clientId.trim();
  if (!next.endsWith(".apps.googleusercontent.com")) {
    throw new Error("GOOGLE_DRIVE_CLIENT_ID_INVALID");
  }
  window.localStorage.setItem(CLIENT_ID_STORAGE_KEY, next);
}

export function clearGoogleDriveToken() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export async function getGoogleDriveAccessToken(forcePrompt = false) {
  const cached = forcePrompt ? null : readTokenCache();
  if (cached) return cached.accessToken;

  const clientId = getClientId();
  if (!clientId) {
    throw new Error("GOOGLE_DRIVE_CLIENT_NOT_BUILT_IN");
  }

  await loadGoogleIdentityScript();
  const oauth = window.google?.accounts?.oauth2;
  if (!oauth) {
    throw new Error("GOOGLE_IDENTITY_UNAVAILABLE");
  }

  return new Promise<string>((resolve, reject) => {
    const client = oauth.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_DRIVE_SCOPE,
      callback: (response) => {
        try {
          resolve(writeTokenCache(response).accessToken);
        } catch (error) {
          reject(error);
        }
      },
      error_callback: reject
    });
    client.requestAccessToken({ prompt: forcePrompt ? "consent" : "" });
  });
}

export async function connectGoogleDriveBrowser() {
  await getGoogleDriveAccessToken(true);
  return { connected: true };
}

function buildGoogleDriveAppDataName(path: string) {
  const clean = path.replace(/^\/+/, "").trim() || "library-backup.json";
  return clean.split("/").filter(Boolean).join("__");
}

function escapeDriveQueryLiteral(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

async function findFileByName(accessToken: string, name: string) {
  const params = new URLSearchParams({
    spaces: "appDataFolder",
    pageSize: "1",
    fields: "files(id,name,size,modifiedTime)",
    q: `name = '${escapeDriveQueryLiteral(name)}' and trashed = false`
  });
  const response = await fetch(`${GOOGLE_DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { authorization: `Bearer ${accessToken}` }
  });
  if (!response.ok) throw new Error(`GOOGLE_DRIVE_LOOKUP_FAILED:${response.status}`);
  const data = (await response.json().catch(() => ({}))) as { files?: Array<{ id: string; name: string }> };
  return data.files?.[0] ?? null;
}

function buildMultipartBody(metadata: Record<string, unknown>, content: Blob, contentType: string) {
  const boundary = `nizigen-${Math.random().toString(36).slice(2)}`;
  return {
    contentType: `multipart/related; boundary=${boundary}`,
    body: new Blob([
      `--${boundary}\r\n`,
      "Content-Type: application/json; charset=UTF-8\r\n\r\n",
      `${JSON.stringify(metadata)}\r\n`,
      `--${boundary}\r\n`,
      `Content-Type: ${contentType}\r\n\r\n`,
      content,
      `\r\n--${boundary}--\r\n`
    ])
  };
}

export async function uploadGoogleDriveBrowserText(path: string, content: string) {
  return uploadGoogleDriveBrowserBlob(path, new Blob([content], { type: "application/json" }), "application/json");
}

export async function uploadGoogleDriveBrowserBlob(path: string, content: Blob, mimeType = content.type || "application/octet-stream") {
  const accessToken = await getGoogleDriveAccessToken();
  const name = buildGoogleDriveAppDataName(path);
  const existing = await findFileByName(accessToken, name);
  const metadata = existing ? { name, mimeType } : { name, parents: ["appDataFolder"], mimeType };
  const method = existing ? "PATCH" : "POST";
  const target = existing
    ? `${GOOGLE_DRIVE_UPLOAD_BASE}/files/${existing.id}?uploadType=multipart&fields=id,name,size,modifiedTime`
    : `${GOOGLE_DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,size,modifiedTime`;
  const body = buildMultipartBody(metadata, content, mimeType);
  const response = await fetch(target, {
    method,
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": body.contentType
    },
    body: body.body
  });
  if (!response.ok) throw new Error(`GOOGLE_DRIVE_UPLOAD_FAILED:${response.status}`);
  const data = (await response.json()) as { id: string; name: string; size?: string };
  return { path, driveName: name, fileId: data.id, size: Number(data.size ?? content.size) };
}

export async function downloadGoogleDriveBrowserText(path: string) {
  const blob = await downloadGoogleDriveBrowserBlob(path);
  return blob.text();
}

export async function downloadGoogleDriveBrowserBlob(path: string) {
  const accessToken = await getGoogleDriveAccessToken();
  const name = buildGoogleDriveAppDataName(path);
  const file = await findFileByName(accessToken, name);
  if (!file) throw new Error("GOOGLE_DRIVE_BACKUP_NOT_FOUND");
  const response = await fetch(`${GOOGLE_DRIVE_API_BASE}/files/${file.id}?alt=media`, {
    headers: { authorization: `Bearer ${accessToken}` }
  });
  if (!response.ok) throw new Error(`GOOGLE_DRIVE_DOWNLOAD_FAILED:${response.status}`);
  return response.blob();
}

function tinyPngBlob() {
  const base64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p9sAAAAASUVORK5CYII=";
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type: "image/png" });
}

export async function testGoogleDriveBrowserImageRoundTrip() {
  const path = "/apps/nizigen/probes/google-drive-image-probe.png";
  const png = tinyPngBlob();
  const uploaded = await uploadGoogleDriveBrowserBlob(path, png, "image/png");
  const downloaded = await downloadGoogleDriveBrowserBlob(path);
  if (downloaded.size !== png.size) {
    throw new Error(`GOOGLE_DRIVE_IMAGE_ROUND_TRIP_SIZE_MISMATCH:${downloaded.size}:${png.size}`);
  }
  return {
    path,
    driveName: uploaded.driveName,
    fileId: uploaded.fileId,
    uploadedBytes: png.size,
    downloadedBytes: downloaded.size
  };
}
