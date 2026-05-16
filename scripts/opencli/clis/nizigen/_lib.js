// Shared helpers for the "nizigen" OpenCLI adapter.
//
// Talks to a local nizigen-rebuild dev stack:
//   - Backend  (NestJS)  default: http://127.0.0.1:4000   (env: NIZIGEN_BACKEND)
//   - Frontend (Next.js) default: http://127.0.0.1:3000   (env: NIZIGEN_FRONTEND)
//   - Dev user id        default: test_user_a              (env: NIZIGEN_USER_ID)
//
// Uses node:http directly so HTTP_PROXY/HTTPS_PROXY env vars cannot reroute
// localhost traffic (a common issue when running through a system proxy like 10808).
import { CliError } from '@jackwener/opencli/errors';
import http from 'node:http';
import https from 'node:https';
import { URL } from 'node:url';

const DEFAULT_BACKEND = 'http://127.0.0.1:4000';
const DEFAULT_FRONTEND = 'http://127.0.0.1:3000';
const DEFAULT_USER = 'test_user_a';

export function backendUrl(p) {
  const base = (process.env.NIZIGEN_BACKEND || DEFAULT_BACKEND).replace(/\/+$/, '');
  const tail = String(p || '').replace(/^\/+/, '');
  return `${base}/api/v1/${tail}`;
}
export function frontendUrl(p) {
  const base = (process.env.NIZIGEN_FRONTEND || DEFAULT_FRONTEND).replace(/\/+$/, '');
  const tail = String(p || '').replace(/^\/+/, '');
  return `${base}/${tail}`;
}
export function userId() {
  return process.env.NIZIGEN_USER_ID || DEFAULT_USER;
}

// Direct (proxy-free) request via node:http(s).
function requestRaw(method, url, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.request({
      protocol: u.protocol,
      hostname: u.hostname,
      port: u.port || (u.protocol === 'https:' ? 443 : 80),
      path: u.pathname + (u.search || ''),
      method,
      headers: { 'accept': 'application/json', ...headers, ...(body ? { 'content-length': Buffer.byteLength(body) } : {}) }
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({
        status: res.statusCode || 0,
        headers: res.headers,
        bodyBuffer: Buffer.concat(chunks)
      }));
    });
    req.on('error', reject);
    if (body) req.write(body);
    req.end();
  });
}

export async function api(method, p, opts = {}) {
  const url = backendUrl(p);
  const headers = {
    'x-user-id': userId(),
    'accept': 'application/json',
    ...(opts.headers || {})
  };
  let body;
  if (opts.body !== undefined) {
    headers['content-type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }
  let res;
  try {
    res = await requestRaw(method, url, { headers, body });
  } catch (e) {
    throw new CliError('NETWORK', `Backend unreachable: ${url}`,
      `Ensure the backend is running. Try: cd backend && npm run dev (port 4000). Underlying: ${e.message}`);
  }
  const text = res.bodyBuffer.toString('utf8');
  let parsed;
  try { parsed = text ? JSON.parse(text) : null; }
  catch { parsed = { raw: text }; }
  if (res.status < 200 || res.status >= 300) {
    throw new CliError(`HTTP_${res.status}`,
      `${method} ${p} failed: ${res.status}`,
      typeof parsed === 'string' ? parsed : JSON.stringify(parsed));
  }
  // Backend convention: { data: ... }
  return parsed && Object.prototype.hasOwnProperty.call(parsed, 'data') ? parsed.data : parsed;
}

export async function frontendGet(p, opts = {}) {
  const url = frontendUrl(p);
  let res;
  try {
    res = await requestRaw('GET', url, { headers: opts.headers || {} });
  } catch (e) {
    throw new CliError('NETWORK', `Frontend unreachable: ${url}`,
      `Ensure the frontend is running. Try: npm run dev (port 3000). Underlying: ${e.message}`);
  }
  return {
    status: res.status,
    headers: {
      get: (k) => res.headers[k.toLowerCase()] ?? ''
    },
    arrayBuffer: async () => res.bodyBuffer.buffer.slice(res.bodyBuffer.byteOffset, res.bodyBuffer.byteOffset + res.bodyBuffer.byteLength)
  };
}

export function single(obj) { return [obj]; }

export function parseJsonArg(value, fieldName) {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string') return value;
  try { return JSON.parse(value); }
  catch { throw new CliError('BAD_ARG', `--${fieldName} must be valid JSON`, `Got: ${value}`); }
}

export function summarize(value, max = 80) {
  if (value === null || value === undefined) return '';
  const s = typeof value === 'string' ? value : JSON.stringify(value);
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
