import 'dotenv/config';
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { PrismaClient } from '@prisma/client';

export const PORT = Number(process.env.PORT) || 4000;
export const BASE = process.env.NIZIGEN_TEST_BASE || `http://127.0.0.1:${PORT}/api/v1`;
export const OWNER_ALICE = '6384e2b2-184b-4bf5-aecc-f10ca7a6563c';
export const prisma = new PrismaClient();

export function log(msg) {
  process.stdout.write(`${msg}\n`);
}

export async function waitForHealth(timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/health`);
      if (r.ok) return;
    } catch {}
    await sleep(500);
  }
  throw new Error('Backend not ready within timeout');
}

export async function req(path, { method = 'GET', body, userId } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (userId) headers['x-user-id'] = userId;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {}

  return { status: res.status, json, text };
}

export function okStatus(status) {
  return status === 200 || status === 201;
}

export function startServer() {
  const isWin = process.platform === 'win32';
  const command = isWin ? 'cmd' : 'npm';
  const args = isWin ? ['/c', 'npm', 'run', 'start'] : ['run', 'start'];
  return spawn(command, args, {
    cwd: process.cwd(),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: process.env
  });
}

export async function stopServer(server) {
  server.kill('SIGTERM');
  await sleep(1000);
  if (!server.killed) {
    server.kill('SIGKILL');
  }
}
