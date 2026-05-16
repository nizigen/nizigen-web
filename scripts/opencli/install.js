#!/usr/bin/env node
// scripts/opencli/install.js
// Sync nizigen OpenCLI adapter files from this repo into ~/.opencli/clis/nizigen/
// so that `opencli nizigen <command>` picks them up.
//
// Usage:
//   node scripts/opencli/install.js          # copy (default)
//   node scripts/opencli/install.js --link   # symlink instead (dev mode, requires admin on Windows)
//   node scripts/opencli/install.js --clean  # remove the installed copy
//
// After install, run: opencli list | grep nizigen

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");

const REPO_DIR = path.resolve(__dirname, "clis", "nizigen");
const HOME_DIR = path.join(os.homedir(), ".opencli", "clis", "nizigen");

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function rmDir(p) {
  if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
}

const args = process.argv.slice(2);
const link = args.includes("--link");
const clean = args.includes("--clean");

if (clean) {
  rmDir(HOME_DIR);
  console.log(`[opencli] removed ${HOME_DIR}`);
  process.exit(0);
}

if (!fs.existsSync(REPO_DIR)) {
  console.error(`[opencli] source not found: ${REPO_DIR}`);
  process.exit(1);
}

rmDir(HOME_DIR);

if (link) {
  fs.mkdirSync(path.dirname(HOME_DIR), { recursive: true });
  try {
    fs.symlinkSync(REPO_DIR, HOME_DIR, "junction"); // junction works on Windows without admin
    console.log(`[opencli] linked ${REPO_DIR} -> ${HOME_DIR}`);
  } catch (e) {
    console.error(`[opencli] symlink failed (${e.message}). Falling back to copy.`);
    copyDir(REPO_DIR, HOME_DIR);
    console.log(`[opencli] copied ${REPO_DIR} -> ${HOME_DIR}`);
  }
} else {
  copyDir(REPO_DIR, HOME_DIR);
  console.log(`[opencli] copied ${REPO_DIR} -> ${HOME_DIR}`);
}

console.log(`[opencli] done. Try: opencli nizigen health`);
