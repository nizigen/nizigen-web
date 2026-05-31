import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCopyMangaLoginRequest,
  buildHotMangaLoginRequest,
  buildJmHeaders,
  buildPicacgSignature,
  formatCopyMangaDate,
  signCopyMangaTimestamp
} from "../../dist/modules/settings/services/settings.service.js";

test("buildCopyMangaLoginRequest mirrors Venera mobile login envelope", () => {
  const request = buildCopyMangaLoginRequest({
    username: "alice@example.com",
    password: "secret",
    salt: "1234",
    timestamp: "1779688000",
    date: new Date("2026-05-25T00:00:00.000Z"),
    device: "device-1",
    deviceInfo: "1234567V-9876",
    pseudoId: "pseudo-1"
  });

  assert.equal(request.headers.platform, "3");
  assert.equal(request.headers.region, "0");
  assert.equal(request.headers.source, "copyApp");
  assert.equal(request.headers.referer, "com.copymanga.app-3.0.6");
  assert.equal(request.headers["user-agent"], "COPY/3.0.6");
  assert.equal(request.headers["x-auth-signature"], signCopyMangaTimestamp("1779688000"));
  assert.equal(request.headers.dt, "2026.05.25");
  assert.match(request.body, /^username=alice%40example\.com&password=/);
  assert.doesNotMatch(request.body, /[\r\n]/);
  assert.match(request.body, /&salt=1234&authorization=Token\+$/);
});

test("buildCopyMangaLoginRequest supports Venera login body shape", () => {
  const request = buildCopyMangaLoginRequest({
    username: "alice@example.com",
    password: "secret",
    salt: "1234",
    timestamp: "1779688000",
    date: new Date("2026-05-25T00:00:00.000Z"),
    device: "device-1",
    deviceInfo: "1234567V-9876",
    pseudoId: "pseudo-1",
    loginBodyStyle: "venera"
  });

  assert.equal(request.headers.accept, "*/*");
  assert.equal(request.headers.version, "1.4.4");
  assert.equal(request.headers.region, "1");
  assert.equal(request.headers.webp, "1");
  assert.match(request.body, /^username=alice@example\.com&password=/);
  assert.match(request.body, /\n&salt=1234&platform=3&authorization=Token\+&version=1\.4\.4&source=copyApp&region=1&webp=1$/);
});

test("formatCopyMangaDate uses yyyy.mm.dd", () => {
  assert.equal(formatCopyMangaDate(new Date("2026-01-05T00:00:00.000Z")), "2026.01.05");
});

test("buildHotMangaLoginRequest mirrors Venera mobile form body", () => {
  const request = buildHotMangaLoginRequest({
    username: "alice",
    password: "secret",
    salt: "5678"
  });

  assert.equal(request.headers["Content-Type"], "application/x-www-form-urlencoded;charset=utf-8");
  assert.match(request.body, /^username=alice&password=/);
  assert.match(request.body, /&salt=5678&source=Official&version=2\.2\.0&platform=3$/);
});

test("buildPicacgSignature is stable for Venera auth headers", () => {
  const signature = buildPicacgSignature("auth/sign-in", "nonce-1", "1779688000", "POST");
  assert.equal(signature.length, 64);
  assert.equal(signature, buildPicacgSignature("auth/sign-in", "nonce-1", "1779688000", "post"));
});

test("buildJmHeaders contains Venera token envelope", () => {
  const headers = buildJmHeaders("1779688000");
  assert.equal(headers.authorization, "Bearer");
  assert.equal(headers.tokenparam, "1779688000,2.0.16");
  assert.equal(headers.token.length, 32);
  assert.equal(headers["x-requested-with"], "com.example.app");
});
