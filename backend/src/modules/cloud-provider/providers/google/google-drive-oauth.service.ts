import { BadRequestException, Injectable, InternalServerErrorException } from "@nestjs/common";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { ProviderAccountRepository } from "@/modules/cloud-provider/repositories/provider-account.repository";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
const GOOGLE_DRIVE_API_BASE = "https://www.googleapis.com/drive/v3";
const GOOGLE_DRIVE_UPLOAD_BASE = "https://www.googleapis.com/upload/drive/v3";
const GOOGLE_DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata openid email profile";
const PROVIDER_TYPE = "google-drive";

function googleCreds() {
  return {
    clientId: process.env.GOOGLE_DRIVE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_DRIVE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET || "",
    redirectUri:
      process.env.GOOGLE_DRIVE_REDIRECT_URI ||
      `${(process.env.BACKEND_PUBLIC_BASE_URL || "http://127.0.0.1:4000").replace(/\/+$/, "")}/api/v1/providers/oauth/google-drive/callback`,
    stateSecret:
      process.env.GOOGLE_OAUTH_STATE_SECRET ||
      process.env.GOOGLE_DRIVE_CLIENT_SECRET ||
      process.env.GOOGLE_CLIENT_SECRET ||
      "nizigen-dev-google-state",
    frontendBaseUrl: (process.env.FRONTEND_BASE_URL || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "")
  };
}

function base64Url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function signState(payload: string) {
  return createHmac("sha256", googleCreds().stateSecret).update(payload).digest("base64url");
}

export function buildGoogleDriveAppDataName(path: string) {
  const clean = path.replace(/^\/+/, "").trim() || "library-backup.json";
  return clean.split("/").filter(Boolean).join("__");
}

function escapeDriveQueryLiteral(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

type GoogleTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  scope?: string;
  token_type?: string;
  error?: string;
  error_description?: string;
};

type GoogleUserInfo = {
  email?: string;
  name?: string;
  picture?: string;
};

type ProviderAccountTokenInfo = {
  accessToken: string | null;
  refreshToken: string | null;
  tokenExpiresAt: Date | null;
};

@Injectable()
export class GoogleDriveOAuthService {
  constructor(private readonly repo: ProviderAccountRepository) {}

  startAuth(ownerUserId: string) {
    const creds = googleCreds();
    if (!creds.clientId || !creds.clientSecret) {
      throw new BadRequestException("GOOGLE_DRIVE_OAUTH_NOT_CONFIGURED");
    }

    const payload = base64Url(
      JSON.stringify({
        ownerUserId,
        nonce: randomBytes(16).toString("hex"),
        ts: Date.now()
      })
    );
    const state = `${payload}.${signState(payload)}`;
    const params = new URLSearchParams({
      client_id: creds.clientId,
      redirect_uri: creds.redirectUri,
      response_type: "code",
      scope: GOOGLE_DRIVE_SCOPE,
      access_type: "offline",
      include_granted_scopes: "true",
      prompt: "consent",
      state
    });

    return {
      providerType: PROVIDER_TYPE,
      authorizationUrl: `${GOOGLE_AUTH_URL}?${params.toString()}`,
      expiresIn: 600
    };
  }

  async handleCallback(code: string | undefined, state: string | undefined) {
    if (!code || !state) {
      throw new BadRequestException("GOOGLE_DRIVE_CALLBACK_INVALID");
    }

    const ownerUserId = this.verifyState(state);
    const token = await this.exchangeCode(code);
    if (!token.access_token) {
      throw new BadRequestException(token.error_description || token.error || "GOOGLE_DRIVE_TOKEN_FAILED");
    }

    const userInfo = await this.fetchUserInfo(token.access_token);
    await this.repo.upsert(ownerUserId, PROVIDER_TYPE, {
      providerLabel: "Google Drive",
      appKey: googleCreds().clientId,
      appSecret: googleCreds().clientSecret,
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      tokenExpiresAt: new Date(Date.now() + (token.expires_in || 3600) * 1000),
      tokenScope: token.scope,
      userName: userInfo.name ?? userInfo.email ?? "Google Drive",
      avatarUrl: userInfo.picture,
      isActive: true,
      lastUsedAt: new Date()
    });

    return `${googleCreds().frontendBaseUrl}/settings?tab=cloudStorage&googleDrive=connected`;
  }

  async refreshAccessToken(ownerUserId: string, refreshToken: string) {
    const creds = googleCreds();
    const res = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token"
      }).toString()
    });
    const data = (await res.json().catch(() => ({}))) as GoogleTokenResponse;
    if (!res.ok || !data.access_token) {
      return null;
    }

    await this.repo.upsert(ownerUserId, PROVIDER_TYPE, {
      accessToken: data.access_token,
      tokenExpiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
      tokenScope: data.scope,
      lastUsedAt: new Date()
    });

    return data.access_token;
  }

  async testConnection(ownerUserId: string, account: ProviderAccountTokenInfo) {
    const accessToken = await this.getAccessToken(ownerUserId, account);
    const res = await fetch(`${GOOGLE_DRIVE_API_BASE}/about?fields=user`, {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) {
      return { connected: false, userName: null };
    }
    const data = (await res.json().catch(() => ({}))) as { user?: { displayName?: string; emailAddress?: string } };
    return {
      connected: true,
      userName: data.user?.displayName ?? data.user?.emailAddress ?? null
    };
  }

  async listFiles(ownerUserId: string, account: ProviderAccountTokenInfo) {
    const accessToken = await this.getAccessToken(ownerUserId, account);
    const params = new URLSearchParams({
      spaces: "appDataFolder",
      fields: "files(id,name,size,modifiedTime),nextPageToken",
      pageSize: "50"
    });
    const res = await fetch(`${GOOGLE_DRIVE_API_BASE}/files?${params.toString()}`, {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new InternalServerErrorException(`GOOGLE_DRIVE_LIST_FAILED:${res.status}`);
    const data = (await res.json()) as { files?: Array<{ id: string; name: string; size?: string; modifiedTime?: string }> };
    return {
      items: (data.files ?? []).map((item) => ({
        name: item.name,
        path: item.name,
        isDir: false,
        size: Number(item.size ?? 0),
        mtime: item.modifiedTime ?? null
      })),
      hasMore: false,
      cursor: null
    };
  }

  async uploadJson(ownerUserId: string, account: ProviderAccountTokenInfo, path: string, content: string) {
    const accessToken = await this.getAccessToken(ownerUserId, account);
    const name = buildGoogleDriveAppDataName(path);
    const existing = await this.findFileByName(accessToken, name);
    const metadata = existing ? { name, mimeType: "application/json" } : { name, parents: ["appDataFolder"], mimeType: "application/json" };
    const method = existing ? "PATCH" : "POST";
    const target = existing
      ? `${GOOGLE_DRIVE_UPLOAD_BASE}/files/${existing.id}?uploadType=multipart&fields=id,name,size,modifiedTime`
      : `${GOOGLE_DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,size,modifiedTime`;
    const body = this.buildMultipartBody(metadata, content);
    const res = await fetch(target, {
      method,
      headers: {
        authorization: `Bearer ${accessToken}`,
        "content-type": body.contentType
      },
      body: body.bytes
    });
    if (!res.ok) throw new InternalServerErrorException(`GOOGLE_DRIVE_UPLOAD_FAILED:${res.status}`);
    const data = (await res.json()) as { id: string; name: string; size?: string };
    return {
      path,
      driveName: name,
      fileId: data.id,
      size: Number(data.size ?? Buffer.byteLength(content, "utf8"))
    };
  }

  async downloadJson(ownerUserId: string, account: ProviderAccountTokenInfo, path: string) {
    const accessToken = await this.getAccessToken(ownerUserId, account);
    const name = buildGoogleDriveAppDataName(path);
    const file = await this.findFileByName(accessToken, name);
    if (!file) throw new BadRequestException("GOOGLE_DRIVE_BACKUP_NOT_FOUND");
    const res = await fetch(`${GOOGLE_DRIVE_API_BASE}/files/${file.id}?alt=media`, {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new InternalServerErrorException(`GOOGLE_DRIVE_DOWNLOAD_FAILED:${res.status}`);
    return res.text();
  }

  private verifyState(state: string) {
    const [payload, signature] = state.split(".");
    if (!payload || !signature) {
      throw new BadRequestException("GOOGLE_DRIVE_STATE_INVALID");
    }
    const expected = signState(payload);
    const actualBytes = Buffer.from(signature);
    const expectedBytes = Buffer.from(expected);
    if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
      throw new BadRequestException("GOOGLE_DRIVE_STATE_INVALID");
    }

    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { ownerUserId?: string; ts?: number };
    if (!parsed.ownerUserId || !parsed.ts || Date.now() - parsed.ts > 10 * 60 * 1000) {
      throw new BadRequestException("GOOGLE_DRIVE_STATE_EXPIRED");
    }
    return parsed.ownerUserId;
  }

  private async exchangeCode(code: string) {
    const creds = googleCreds();
    const res = await fetch(GOOGLE_TOKEN_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: creds.clientId,
        client_secret: creds.clientSecret,
        redirect_uri: creds.redirectUri,
        grant_type: "authorization_code"
      }).toString()
    });
    return (await res.json().catch(() => ({}))) as GoogleTokenResponse;
  }

  private async fetchUserInfo(accessToken: string): Promise<GoogleUserInfo> {
    const res = await fetch(GOOGLE_USERINFO_URL, {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) {
      return {};
    }
    return (await res.json().catch(() => ({}))) as GoogleUserInfo;
  }

  private async getAccessToken(ownerUserId: string, account: ProviderAccountTokenInfo) {
    if (!account.accessToken) {
      throw new BadRequestException("NO_TOKEN");
    }
    if (account.tokenExpiresAt && account.tokenExpiresAt.getTime() > Date.now() + 60_000) {
      return account.accessToken;
    }
    if (!account.refreshToken) {
      throw new BadRequestException("GOOGLE_DRIVE_REFRESH_TOKEN_MISSING");
    }
    const refreshed = await this.refreshAccessToken(ownerUserId, account.refreshToken);
    if (!refreshed) {
      throw new BadRequestException("GOOGLE_DRIVE_REFRESH_FAILED");
    }
    return refreshed;
  }

  private async findFileByName(accessToken: string, name: string) {
    const params = new URLSearchParams({
      spaces: "appDataFolder",
      pageSize: "1",
      fields: "files(id,name,size,modifiedTime)",
      q: `name = '${escapeDriveQueryLiteral(name)}' and trashed = false`
    });
    const res = await fetch(`${GOOGLE_DRIVE_API_BASE}/files?${params.toString()}`, {
      headers: { authorization: `Bearer ${accessToken}` }
    });
    if (!res.ok) throw new InternalServerErrorException(`GOOGLE_DRIVE_LOOKUP_FAILED:${res.status}`);
    const data = (await res.json().catch(() => ({}))) as { files?: Array<{ id: string; name: string }> };
    return data.files?.[0] ?? null;
  }

  private buildMultipartBody(metadata: Record<string, unknown>, content: string) {
    const boundary = `nizigen-${randomBytes(12).toString("hex")}`;
    const head =
      `--${boundary}\r\n` +
      "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      "Content-Type: application/json; charset=UTF-8\r\n\r\n";
    const tail = `\r\n--${boundary}--\r\n`;
    return {
      contentType: `multipart/related; boundary=${boundary}`,
      bytes: Buffer.concat([Buffer.from(head, "utf8"), Buffer.from(content, "utf8"), Buffer.from(tail, "utf8")])
    };
  }
}
