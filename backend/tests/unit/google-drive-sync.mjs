import test from "node:test";
import assert from "node:assert/strict";
import { buildGoogleDriveAppDataName } from "../../dist/modules/cloud-provider/providers/google/google-drive-oauth.service.js";

test("Google Drive appData backup name is stable and path-safe", () => {
  assert.equal(buildGoogleDriveAppDataName("/apps/nizigen/library-backup.json"), "apps__nizigen__library-backup.json");
  assert.equal(buildGoogleDriveAppDataName("library-backup.json"), "library-backup.json");
});
