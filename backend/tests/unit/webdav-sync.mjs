import test from "node:test";
import assert from "node:assert/strict";
import { buildWebDavUrl } from "../../dist/modules/cloud-provider/services/provider-account.service.js";

test("buildWebDavUrl requires https outside local development", () => {
  assert.throws(() => buildWebDavUrl("http://example.com/dav", "nizigen/library-backup.json"), /WEBDAV_HTTPS_REQUIRED/);
});

test("buildWebDavUrl encodes path segments without hiding slashes", () => {
  assert.equal(
    buildWebDavUrl("https://dav.example.com/root/", "/nizigen/library backup.json"),
    "https://dav.example.com/root/nizigen/library%20backup.json"
  );
});

