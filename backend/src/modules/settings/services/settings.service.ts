import { BadRequestException, Injectable } from "@nestjs/common";
import { createDecipheriv, createHash, createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";
import { MineRepository } from "@/modules/mine/repositories/mine.repository";
import { ComicSourceLoginDto } from "@/modules/settings/dto/comic-source-login.dto";
import { UpdateSettingsSectionDto } from "@/modules/settings/dto/update-settings.dto";

export function signCopyMangaTimestamp(timestamp: string): string {
  const secret = Buffer.from("M2FmMDg1OTAzMTEwMzJlZmUwNjYwNTUwYTA1NjNhNTM=", "base64");
  return createHmac("sha256", secret).update(timestamp, "utf8").digest("hex");
}

export function buildCopyMangaLoginRequest(input: {
  username: string;
  password: string;
  salt: string;
  timestamp: string;
  date: Date;
  device: string;
  deviceInfo: string;
  pseudoId: string;
}) {
  const encodedPassword = Buffer.from(`${input.password}-${input.salt}`, "utf8").toString("base64");
  return {
    headers: {
      accept: "application/json",
      "content-type": "application/x-www-form-urlencoded;charset=utf-8",
      device: input.device,
      deviceinfo: input.deviceInfo,
      dt: formatCopyMangaDate(input.date),
      platform: "3",
      pseudoid: input.pseudoId,
      referer: "com.copymanga.app-3.0.6",
      region: "0",
      source: "copyApp",
      umstring: "fc941ef8aa64756d93f8a96a523b8c80",
      version: "3.0.6",
      authorization: "Token",
      "user-agent": "COPY/3.0.6",
      "x-auth-timestamp": input.timestamp,
      "x-auth-signature": signCopyMangaTimestamp(input.timestamp)
    },
    body: `username=${encodeURIComponent(input.username)}&password=${encodeURIComponent(encodedPassword)}\n&salt=${input.salt}&authorization=Token+`
  };
}

export function formatCopyMangaDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}.${month}.${day}`;
}

export function buildHotMangaLoginRequest(input: { username: string; password: string; salt: string }) {
  const encodedPassword = Buffer.from(`${input.password}-${input.salt}`, "utf8").toString("base64");
  return {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded;charset=utf-8"
    },
    body: `username=${encodeURIComponent(input.username)}&password=${encodeURIComponent(encodedPassword)}&salt=${input.salt}&source=Official&version=2.2.0&platform=3`
  };
}

export function buildJmHeaders(time: string) {
  const authKey = "18comicAPPContent";
  const token = createHash("md5").update(`${time}${authKey}`, "utf8").digest("hex");
  return {
    accept: "*/*",
    "accept-language": "zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7",
    origin: "https://localhost",
    referer: "https://localhost/",
    "x-requested-with": "com.example.app",
    authorization: "Bearer",
    token,
    tokenparam: `${time},2.0.16`,
    "user-agent":
      "Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/130.0.0.0 Mobile Safari/537.36"
  };
}

export function buildPicacgSignature(path: string, nonce: string, time: string, method: string) {
  const apiKey = "C69BAF41DA5ABD1FFEDC6D2FEA56B";
  const key = "~d}$Q7$eIni=V)9\\RK/P.RM4;9[7|@/CA}b~OW!3?EV`:<>M7pddUBL5n|0/*Cn";
  const data = `${path}${time}${nonce}${method.toUpperCase()}${apiKey}`.toLowerCase();
  return createHmac("sha256", key).update(data, "utf8").digest("hex");
}

export function buildPicacgHeaders(input: { method: string; path: string; token?: string; host?: string }) {
  const nonce = randomUUID().replace(/-/g, "");
  const time = Math.floor(Date.now() / 1000).toString();
  const host = input.host ?? "picaapi.picacomic.com";
  return {
    "api-key": "C69BAF41DA5ABD1FFEDC6D2FEA56B",
    accept: "application/vnd.picacomic.com.v1+json",
    "app-channel": "2",
    authorization: input.token ?? "",
    time,
    nonce,
    "app-version": "2.2.1.3.3.4",
    "app-uuid": "defaultUuid",
    "image-quality": "original",
    "app-platform": "android",
    "app-build-version": "45",
    "content-type": "application/json; charset=UTF-8",
    "user-agent": "okhttp/3.8.1",
    version: "v1.4.1",
    host,
    signature: buildPicacgSignature(input.path, nonce, time, input.method)
  };
}

@Injectable()
export class SettingsService {
  constructor(private readonly repo: MineRepository) {}

  async getSettings(ownerUserId: string) {
    return this.redactDiscoverSourceSecrets(await this.getSettingsRecord(ownerUserId));
  }

  private async getSettingsRecord(ownerUserId: string) {
    const settings = await this.repo.getSettings(ownerUserId);
    if (!settings) {
      return {
        general: {},
        appearance: {},
        notifications: {},
        dataBackup: {},
        discoverSources: {},
        accountSecurity: {},
        cloudStorage: {}
      };
    }

    return {
      general: settings.generalJson,
      appearance: settings.appearanceJson,
      notifications: settings.notificationsJson,
      dataBackup: settings.dataBackupJson,
      discoverSources: settings.discoverSourcesJson,
      accountSecurity: settings.accountSecurityJson,
      cloudStorage: settings.cloudStorageJson
    };
  }

  async patchSection(ownerUserId: string, dto: UpdateSettingsSectionDto) {
    const current = await this.getSettingsRecord(ownerUserId);
    const payload =
      dto.section === "discoverSources"
        ? this.preserveDiscoverSourceSecrets(current.discoverSources, dto.payload)
        : dto.payload;
    const next = {
      ...current,
      [dto.section]: payload
    };

    await this.repo.upsertSettings(ownerUserId, {
      generalJson: next.general as never,
      appearanceJson: next.appearance as never,
      notificationsJson: next.notifications as never,
      dataBackupJson: next.dataBackup as never,
      discoverSourcesJson: next.discoverSources as never,
      accountSecurityJson: next.accountSecurity as never,
      cloudStorageJson: next.cloudStorage as never
    });

    return next;
  }

  async loginComicSource(ownerUserId: string, dto: ComicSourceLoginDto) {
    const source = dto.source.trim();
    if (!source) {
      throw new BadRequestException("INVALID_SOURCE");
    }

    const username = dto.username?.trim();
    const secret = dto.secret?.trim();
    const baseUrl = dto.baseUrl?.trim();
    const login = await this.loginComicSourceByVeneraShape(source, dto.loginMode, { username, secret, baseUrl });
    const current = await this.getSettingsRecord(ownerUserId);
    const discoverSources = ((current.discoverSources ?? {}) as Record<string, Record<string, unknown>>);
    const comic = ((discoverSources.comic ?? { priority: [], enabled: {} }) as Record<string, unknown>);
    const accounts = ((comic.accounts ?? {}) as Record<string, Record<string, unknown>>);
    const previous = accounts[source] ?? {};
    const now = new Date().toISOString();
    const nextAccount = {
      ...previous,
      loginMode: dto.loginMode,
      username,
      baseUrl,
      secretSet: true,
      secretLabel: login.token ? `token:${login.token.slice(0, 4)}...` : login.secretLabel,
      status: "logged-in",
      displayName: login.nickname ?? username ?? source,
      updatedAt: now,
      lastVerifiedAt: now,
      ...(login.token ? { token: login.token } : {}),
      ...(login.cookie ? { cookie: login.cookie } : {}),
      ...(login.auth ? { auth: login.auth } : {})
    };

    const nextDiscoverSources = {
      ...discoverSources,
      comic: {
        ...comic,
        accounts: {
          ...accounts,
          [source]: nextAccount
        }
      }
    };

    await this.repo.upsertSettings(ownerUserId, {
      generalJson: current.general as never,
      appearanceJson: current.appearance as never,
      notificationsJson: current.notifications as never,
      dataBackupJson: current.dataBackup as never,
      discoverSourcesJson: nextDiscoverSources as never,
      accountSecurityJson: current.accountSecurity as never,
      cloudStorageJson: current.cloudStorage as never
    });

    return {
      source,
      status: "logged-in",
      displayName: nextAccount.displayName,
      lastVerifiedAt: now
    };
  }

  private async loginComicSourceByVeneraShape(
    source: string,
    loginMode: ComicSourceLoginDto["loginMode"],
    input: { username?: string; secret?: string; baseUrl?: string }
  ): Promise<{ token?: string; cookie?: string; auth?: string; nickname: string | null; secretLabel?: string }> {
    if (loginMode === "cookies") {
      if (!input.secret?.trim()) {
        throw new BadRequestException("COOKIE_REQUIRED");
      }
      return { cookie: input.secret.trim(), nickname: source, secretLabel: "cookie:已保存" };
    }

    if (loginMode === "webview") {
      if (!input.secret?.trim()) {
        throw new BadRequestException("WEBVIEW_SESSION_REQUIRED");
      }
      return { cookie: input.secret.trim(), nickname: source, secretLabel: "webview:已保存" };
    }

    if (loginMode !== "account-password") {
      throw new BadRequestException("UNSUPPORTED_LOGIN_MODE");
    }

    if (!input.username || !input.secret) {
      throw new BadRequestException("USERNAME_PASSWORD_REQUIRED");
    }

    switch (source) {
      case "copy-manga":
        return this.loginCopyManga(input.username, input.secret);
      case "komiic":
        return this.loginKomiic(input.username, input.secret);
      case "baozi":
        return this.loginBaozi(input.username, input.secret);
      case "ikmmh":
        return this.loginIkmmh(input.username, input.secret);
      case "jm":
        return this.loginJm(input.username, input.secret, input.baseUrl);
      case "wnacg":
        return this.loginWnacg(input.username, input.secret);
      case "zaimanhua":
        return this.loginZaimanhua(input.username, input.secret);
      case "manhuagui":
        return this.loginManhuagui(input.username, input.secret);
      case "hot-manga":
        return this.loginHotManga(input.username, input.secret);
      case "komga":
        return this.loginKomga(input.username, input.secret, input.baseUrl);
      case "kavita":
        return this.loginKavita(input.username, input.secret, input.baseUrl);
      case "picacg":
        return this.loginPicacg(input.username, input.secret, input.baseUrl);
      case "ccc":
        throw new BadRequestException("CCC_LOGIN_REQUIRES_CAPTCHA_OR_WEBVIEW_SESSION");
      default:
        return { nickname: input.username, secretLabel: "account:已保存" };
    }
  }

  private async loginCopyManga(username: string, password: string): Promise<{ token: string; nickname: string | null }> {
    const apiBases = [
      process.env.COPY_MANGA_API_BASE_URL?.trim(),
      "https://api.copy2000.online",
      "https://api.copy-manga.com"
    ].filter((base, index, all): base is string => Boolean(base) && all.indexOf(base) === index);
    const salt = String(randomInt(1000, 10000));
    const timestamp = Math.floor(Date.now() / 1000).toString();

    for (const apiBase of apiBases) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), Number(process.env.COPY_MANGA_TIMEOUT_MS ?? 8000));
      try {
        const request = buildCopyMangaLoginRequest({
          username,
          password,
          salt,
          timestamp,
          date: new Date(),
          device: this.buildCopyMangaDevice(),
          deviceInfo: this.buildCopyMangaDeviceInfo(),
          pseudoId: randomBytes(8).toString("hex")
        });
        const response = await fetch(`${apiBase}/api/v3/login`, {
          method: "POST",
          headers: request.headers,
          body: request.body,
          signal: controller.signal
        });
        const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
        const results = payload?.results && typeof payload.results === "object" ? (payload.results as Record<string, unknown>) : null;
        const token = typeof results?.token === "string" ? results.token : null;
        if (!response.ok || !token) {
          continue;
        }
        const user = results?.user && typeof results.user === "object" ? (results.user as Record<string, unknown>) : null;
        const nickname = typeof user?.nickname === "string" ? user.nickname : null;
        return { token, nickname };
      } catch {
        continue;
      } finally {
        clearTimeout(timeout);
      }
    }

    throw new BadRequestException("COPY_MANGA_LOGIN_FAILED");
  }

  private async loginKomiic(username: string, password: string) {
    const payload = await this.fetchJson("https://komiic.com/api/login", "KOMIIC_LOGIN_FAILED", {
      method: "POST",
      headers: {
        referer: "https://komiic.com/",
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "content-type": "application/json"
      },
      body: JSON.stringify({ email: username, password })
    });
    const token = typeof payload.token === "string" ? payload.token : null;
    if (!token) {
      throw new BadRequestException("KOMIIC_LOGIN_FAILED");
    }
    return { token, nickname: username };
  }

  private async loginBaozi(username: string, password: string) {
    const boundary = "----WebKitFormBoundaryFUNUxpOwyUaDop8s";
    const body =
      `--${boundary}\r\nContent-Disposition: form-data; name="username"\r\n\r\n${username}` +
      `\r\n--${boundary}\r\nContent-Disposition: form-data; name="password"\r\n\r\n${password}` +
      `\r\n--${boundary}--\r\n`;
    const payload = await this.fetchJson("https://cn.bzmgcn.com/api/bui/signin", "BAOZI_LOGIN_FAILED", {
      method: "POST",
      headers: { "content-type": `multipart/form-data; boundary=${boundary}` },
      body
    });
    const token = typeof payload.data === "string" ? payload.data : null;
    if (!token) {
      throw new BadRequestException("BAOZI_LOGIN_FAILED");
    }
    return { cookie: `TSID=${token}`, nickname: username, secretLabel: `TSID:${token.slice(0, 4)}...` };
  }

  private async loginIkmmh(username: string, password: string) {
    const response = await this.fetchWithTimeout("https://www.ikmmh.com/api/user/userarr/login", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        referer: "https://www.ikmmh.com/"
      },
      body: `user=${encodeURIComponent(username)}&pass=${encodeURIComponent(password)}`
    });
    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!response.ok || payload?.code !== 0) {
      throw new BadRequestException("IKMMH_LOGIN_FAILED");
    }
    return { nickname: username, secretLabel: "account:verified" };
  }

  private async loginJm(username: string, password: string, baseUrl?: string) {
    const response = await this.postJm(
      `${this.normalizeBaseUrl(baseUrl, "https://www.cdntwice.org")}/login`,
      `username=${encodeURIComponent(username)}&password=${encodeURIComponent(password)}`
    );
    const uid = typeof response.uid === "string" || typeof response.uid === "number" ? String(response.uid) : null;
    if (!uid) {
      throw new BadRequestException("JM_LOGIN_FAILED");
    }
    return { auth: uid, nickname: username, secretLabel: `uid:${uid}` };
  }

  private async loginWnacg(username: string, password: string) {
    const response = await this.fetchWithTimeout("https://www.wnacg.com/users-check_login.html", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: `login_name=${encodeURIComponent(username)}&login_pass=${encodeURIComponent(password)}`
    });
    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    const html = typeof payload?.html === "string" ? payload.html : "";
    if (!response.ok || !html.includes("登錄成功")) {
      throw new BadRequestException("WNACG_LOGIN_FAILED");
    }
    const cookie = this.extractCookieHeader(response);
    return { cookie, nickname: username, secretLabel: cookie ? "cookie:verified" : "account:verified" };
  }

  private async loginZaimanhua(username: string, password: string) {
    const encryptedPwd = createHash("md5").update(password, "utf8").digest("hex");
    const payload = await this.fetchJson("https://account-api.zaimanhua.com/v1/login/passwd", "ZAIMANHUA_LOGIN_FAILED", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded;charset=utf-8" },
      body: `username=${encodeURIComponent(username)}&passwd=${encryptedPwd}`
    });
    const data = payload.data && typeof payload.data === "object" ? payload.data as Record<string, unknown> : null;
    const user = data?.user && typeof data.user === "object" ? data.user as Record<string, unknown> : null;
    const token = typeof user?.token === "string" ? user.token : null;
    if (payload.errno !== 0 || !token) {
      throw new BadRequestException("ZAIMANHUA_LOGIN_FAILED");
    }
    return { token, nickname: username };
  }

  private async loginManhuagui(username: string, password: string) {
    const response = await this.fetchWithTimeout("https://www.manhuagui.com/tools/submit_ajax.ashx?action=user_login", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        accept: "application/json, text/javascript, */*; q=0.01",
        origin: "https://www.manhuagui.com",
        referer: "https://www.manhuagui.com/",
        "x-requested-with": "XMLHttpRequest",
        "user-agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36"
      },
      body: `txtUserName=${encodeURIComponent(username)}&txtPassword=${encodeURIComponent(password)}`
    });
    const cookie = this.extractCookieHeader(response).split("; ").find((part) => part.startsWith("my=")) ?? "";
    if (!response.ok || !cookie) {
      throw new BadRequestException("MANHUAGUI_LOGIN_FAILED");
    }
    return { cookie, nickname: username, secretLabel: "my:verified" };
  }

  private async loginHotManga(username: string, password: string) {
    const salt = String(randomInt(1000, 10000));
    const request = buildHotMangaLoginRequest({ username, password, salt });
    const payload = await this.fetchJson("https://api.2024manga.com/api/v3/login", "HOT_MANGA_LOGIN_FAILED", {
      method: "POST",
      headers: request.headers,
      body: request.body
    });
    const results = payload.results && typeof payload.results === "object" ? payload.results as Record<string, unknown> : null;
    const token = typeof results?.token === "string" ? results.token : null;
    if (!token) {
      throw new BadRequestException("HOT_MANGA_LOGIN_FAILED");
    }
    return { token, nickname: username };
  }

  private async loginKomga(username: string, password: string, baseUrl?: string) {
    const base = this.normalizeBaseUrl(baseUrl, "https://demo.komga.org");
    const auth = Buffer.from(`${username}:${password}`, "utf8").toString("base64");
    const response = await this.fetchWithTimeout(`${base}/api/v2/users/me`, {
      method: "GET",
      headers: {
        accept: "application/json",
        authorization: `Basic ${auth}`
      }
    });
    if (!response.ok) {
      throw new BadRequestException("KOMGA_LOGIN_FAILED");
    }
    return { auth, nickname: username, secretLabel: "basic:verified" };
  }

  private async loginKavita(username: string, password: string, baseUrl?: string) {
    const base = this.normalizeBaseUrl(baseUrl, "https://demo.kavita.org");
    const payload = await this.fetchJson(`${base}/api/Account/login`, "KAVITA_LOGIN_FAILED", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json"
      },
      body: JSON.stringify({ username, password })
    });
    const token = typeof payload.token === "string" ? payload.token : null;
    const apiKey = typeof payload.apiKey === "string" ? payload.apiKey : undefined;
    if (!token) {
      throw new BadRequestException("KAVITA_LOGIN_FAILED");
    }
    return { token, auth: apiKey, nickname: username };
  }

  private async loginPicacg(username: string, password: string, baseUrl?: string) {
    const base = this.normalizeBaseUrl(baseUrl, "https://picaapi.picacomic.com");
    const payload = await this.fetchJson(`${base}/auth/sign-in`, "PICACG_LOGIN_FAILED", {
      method: "POST",
      headers: buildPicacgHeaders({ method: "POST", path: "auth/sign-in" }),
      body: JSON.stringify({ email: username, password })
    });
    const data = payload.data && typeof payload.data === "object" ? payload.data as Record<string, unknown> : null;
    const token = typeof data?.token === "string" ? data.token : null;
    if (!token) {
      throw new BadRequestException("PICACG_LOGIN_FAILED");
    }
    return { token, nickname: username };
  }

  private async fetchJson(url: string, errorCode: string, init: RequestInit): Promise<Record<string, unknown>> {
    const response = await this.fetchWithTimeout(url, init);
    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!response.ok || !payload) {
      throw new BadRequestException(errorCode);
    }
    return payload;
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Number(process.env.COMIC_SOURCE_LOGIN_TIMEOUT_MS ?? 8000));
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } catch {
      throw new BadRequestException("COMIC_SOURCE_LOGIN_NETWORK_FAILED");
    } finally {
      clearTimeout(timeout);
    }
  }

  private extractCookieHeader(response: Response): string {
    const headers = response.headers as Headers & { getSetCookie?: () => string[] };
    const cookies = headers.getSetCookie?.() ?? [];
    const fallback = response.headers.get("set-cookie");
    return (cookies.length > 0 ? cookies : fallback ? [fallback] : []).map((cookie) => cookie.split(";")[0]).join("; ");
  }

  private normalizeBaseUrl(input: string | undefined, fallback: string): string {
    const raw = input?.trim() || fallback;
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    return withProtocol.replace(/\/+$/, "");
  }

  private async postJm(url: string, body: string): Promise<Record<string, unknown>> {
    const time = Math.floor(Date.now() / 1000).toString();
    const response = await this.fetchWithTimeout(url, {
      method: "POST",
      headers: {
        ...buildJmHeaders(time),
        "content-type": "application/x-www-form-urlencoded"
      },
      body
    });
    const payload = await response.json().catch(() => null) as Record<string, unknown> | null;
    if (!response.ok || typeof payload?.data !== "string") {
      throw new BadRequestException("JM_LOGIN_FAILED");
    }
    return JSON.parse(this.decodeJmData(payload.data, `${time}185Hcomic3PAPP7R`)) as Record<string, unknown>;
  }

  private decodeJmData(input: string, secret: string): string {
    const keyHex = createHash("md5").update(secret, "utf8").digest("hex");
    const key = Buffer.from(keyHex, "utf8");
    const decipher = createDecipheriv("aes-256-ecb", key, null);
    decipher.setAutoPadding(true);
    const decrypted = Buffer.concat([decipher.update(Buffer.from(input, "base64")), decipher.final()]).toString("utf8");
    const startCandidates = [decrypted.indexOf("{"), decrypted.indexOf("[")].filter((index) => index >= 0);
    const start = Math.min(...startCandidates);
    const end = Math.max(decrypted.lastIndexOf("}"), decrypted.lastIndexOf("]"));
    if (!Number.isFinite(start) || start < 0 || end <= start) {
      throw new BadRequestException("JM_LOGIN_FAILED");
    }
    return decrypted.slice(start, end + 1);
  }

  private buildCopyMangaDevice(): string {
    return randomBytes(8).toString("hex").slice(0, 15);
  }

  private buildCopyMangaDeviceInfo(): string {
    return `${randomInt(1000000, 9999999)}V-${randomInt(1000, 9999)}`;
  }

  private redactDiscoverSourceSecrets(settings: Record<string, unknown>) {
    const discoverSources = settings.discoverSources;
    if (!discoverSources || typeof discoverSources !== "object") {
      return settings;
    }
    const discover = discoverSources as Record<string, unknown>;
    const comic = discover.comic;
    if (!comic || typeof comic !== "object") {
      return settings;
    }
    const comicConfig = comic as Record<string, unknown>;
    const accounts = comicConfig.accounts;
    if (!accounts || typeof accounts !== "object") {
      return settings;
    }
    const redactedAccounts = Object.fromEntries(
      Object.entries(accounts as Record<string, Record<string, unknown>>).map(([source, account]) => {
        const { token: _token, secret: _secret, password: _password, ...safeAccount } = account;
        return [source, safeAccount];
      })
    );
    return {
      ...settings,
      discoverSources: {
        ...discover,
        comic: {
          ...comicConfig,
          accounts: redactedAccounts
        }
      }
    };
  }

  private preserveDiscoverSourceSecrets(current: unknown, incoming: Record<string, unknown>) {
    const currentComic = this.getComicSettings(current);
    const incomingComic = this.getComicSettings(incoming);
    if (!currentComic || !incomingComic) {
      return incoming;
    }
    const currentAccounts = this.getAccountMap(currentComic.accounts);
    const incomingAccounts = this.getAccountMap(incomingComic.accounts);
    if (!currentAccounts || !incomingAccounts) {
      return incoming;
    }
    const nextAccounts = Object.fromEntries(
      Object.entries(incomingAccounts).map(([source, account]) => {
        const preserved = currentAccounts[source];
        return [
          source,
          {
            ...account,
            ...(account.token ? {} : preserved?.token ? { token: preserved.token } : {})
          }
        ];
      })
    );
    return {
      ...incoming,
      comic: {
        ...incomingComic,
        accounts: nextAccounts
      }
    };
  }

  private getComicSettings(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== "object") {
      return null;
    }
    const comic = (value as Record<string, unknown>).comic;
    return comic && typeof comic === "object" ? (comic as Record<string, unknown>) : null;
  }

  private getAccountMap(value: unknown): Record<string, Record<string, unknown>> | null {
    if (!value || typeof value !== "object") {
      return null;
    }
    return value as Record<string, Record<string, unknown>>;
  }
}
