import test from "node:test";
import assert from "node:assert/strict";
import { createCipheriv, createHash } from "node:crypto";
import { SettingsService } from "../../dist/modules/settings/services/settings.service.js";

function makeRepo(initialDiscoverSources) {
  const writes = [];
  return {
    writes,
    async getSettings() {
      return {
        generalJson: {},
        appearanceJson: {},
        notificationsJson: {},
        dataBackupJson: {},
        discoverSourcesJson: initialDiscoverSources,
        accountSecurityJson: {},
        cloudStorageJson: {}
      };
    },
    async upsertSettings(_ownerUserId, payload) {
      writes.push(payload);
    }
  };
}

function encodeJmData(value, time) {
  const key = Buffer.from(createHash("md5").update(`${time}185Hcomic3PAPP7R`, "utf8").digest("hex"), "utf8");
  const cipher = createCipheriv("aes-256-ecb", key, null);
  cipher.setAutoPadding(true);
  return Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]).toString("base64");
}

test("patchSection preserves saved token, cookie, and auth secrets for comic accounts", async () => {
  const repo = makeRepo({
    comic: {
      accounts: {
        "copy-manga": {
          status: "logged-in",
          token: "token-1",
          cookie: "cookie-1",
          auth: "auth-1",
          device: "device-1",
          deviceInfo: "1234567V-9876",
          pseudoId: "pseudo-1"
        }
      }
    }
  });
  const service = new SettingsService(repo);

  await service.patchSection("user-1", {
    section: "discoverSources",
    payload: {
      comic: {
        accounts: {
          "copy-manga": { status: "logged-in", secretSet: true }
        }
      }
    }
  });

  const account = repo.writes.at(-1).discoverSourcesJson.comic.accounts["copy-manga"];
  assert.equal(account.token, "token-1");
  assert.equal(account.cookie, "cookie-1");
  assert.equal(account.auth, "auth-1");
  assert.equal(account.device, "device-1");
  assert.equal(account.deviceInfo, "1234567V-9876");
  assert.equal(account.pseudoId, "pseudo-1");
});

test("checkComicSourceSessions skips fresh verified sessions", async () => {
  const repo = makeRepo({
    comic: {
      accounts: {
        "copy-manga": {
          status: "logged-in",
          token: "token-1",
          lastVerifiedAt: new Date().toISOString()
        }
      }
    }
  });
  const service = new SettingsService(repo);

  const result = await service.checkComicSourceSessions("user-1");

  assert.equal(result.checked, 0);
  assert.equal(result.skipped, 1);
  assert.equal(repo.writes.length, 0);
});

test("checkComicSourceSessions reuses Copy Manga device envelope", async () => {
  const lastVerifiedAt = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString();
  const repo = makeRepo({
    comic: {
      accounts: {
        "copy-manga": {
          status: "logged-in",
          token: "token-1",
          device: "saved-device",
          deviceInfo: "1234567V-saved",
          pseudoId: "saved-pseudo",
          lastVerifiedAt
        }
      }
    }
  });
  const service = new SettingsService(repo);
  const originalFetch = globalThis.fetch;
  let headers = null;
  globalThis.fetch = async (_url, init) => {
    headers = new Headers(init.headers);
    return new Response(JSON.stringify({ results: { list: [] } }), { status: 200 });
  };

  try {
    const result = await service.checkComicSourceSessions("user-1");
    assert.equal(result.checked, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }

  assert.equal(headers.get("device"), "saved-device");
  assert.equal(headers.get("deviceinfo"), "1234567V-saved");
  assert.equal(headers.get("pseudoid"), "saved-pseudo");
});

test("getSettings redacts comic source cookies and auth secrets", async () => {
  const repo = makeRepo({
    comic: {
      accounts: {
        jm: {
          status: "logged-in",
          cookie: "AVS=secret",
          auth: "uid-1",
          token: "token-1",
          device: "device-1",
          deviceInfo: "1234567V-9876",
          pseudoId: "pseudo-1",
          secretSet: true
        }
      }
    }
  });
  const service = new SettingsService(repo);

  const result = await service.getSettings("user-1");
  const account = result.discoverSources.comic.accounts.jm;

  assert.equal(account.cookie, undefined);
  assert.equal(account.auth, undefined);
  assert.equal(account.token, undefined);
  assert.equal(account.device, undefined);
  assert.equal(account.deviceInfo, undefined);
  assert.equal(account.pseudoId, undefined);
  assert.equal(account.secretSet, true);
});

test("Copy Manga login stores the device envelope used with the token", async () => {
  const repo = makeRepo({ comic: { accounts: {} } });
  const service = new SettingsService(repo);
  const originalFetch = globalThis.fetch;
  const urls = [];
  globalThis.fetch = async (_url, init) => {
    urls.push(String(_url));
    const headers = new Headers(init.headers);
    return new Response(JSON.stringify({
      results: {
        token: "copy-token",
        user: { nickname: "copy-user" },
        echoedDevice: headers.get("device")
      }
    }), { status: 200 });
  };

  try {
    await service.loginComicSource("user-1", {
      source: "copy-manga",
      loginMode: "account-password",
      username: "alice",
      secret: "password"
    });
  } finally {
    globalThis.fetch = originalFetch;
  }

  const account = repo.writes.at(-1).discoverSourcesJson.comic.accounts["copy-manga"];
  assert.equal(account.token, "copy-token");
  assert.equal(account.displayName, "copy-user");
  assert.ok(urls[0].includes("/api/v3/login?platform=3"));
  assert.equal(typeof account.device, "string");
  assert.equal(typeof account.deviceInfo, "string");
  assert.equal(typeof account.pseudoId, "string");
});

test("JM login tries Venera fallback domains and stores working base URL", async () => {
  const repo = makeRepo({ comic: { accounts: {} } });
  const service = new SettingsService(repo);
  const originalFetch = globalThis.fetch;
  const originalNow = Date.now;
  const urls = [];
  Date.now = () => 1779688000000;
  globalThis.fetch = async (url) => {
    urls.push(String(url));
    if (String(url).includes("cdntwice.org")) {
      return new Response(JSON.stringify({ data: "not-encrypted" }), { status: 200 });
    }
    return new Response(JSON.stringify({ data: encodeJmData({ uid: 12345 }, "1779688000") }), {
      status: 200,
      headers: { "set-cookie": "AVS=jm-cookie; Path=/" }
    });
  };
  try {
    await service.loginComicSource("user-1", {
      source: "jm",
      loginMode: "account-password",
      username: "alice",
      secret: "password"
    });
  } finally {
    globalThis.fetch = originalFetch;
    Date.now = originalNow;
  }

  assert.ok(urls[0].includes("www.cdntwice.org/login"));
  assert.ok(urls[1].includes("www.cdnsha.org/login"));
  const account = repo.writes.at(-1).discoverSourcesJson.comic.accounts.jm;
  assert.equal(account.auth, "12345");
  assert.equal(account.cookie, "AVS=jm-cookie");
  assert.equal(account.baseUrl, "https://www.cdnsha.org");
});
