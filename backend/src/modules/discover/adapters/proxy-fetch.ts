import { request as httpRequest } from "node:http";
import { connect as netConnect } from "node:net";
import { connect as tlsConnect } from "node:tls";

type ProxyFetchInit = RequestInit & {
  headers?: HeadersInit;
};

function getDirectTimeoutMs(timeoutMs: number): number {
  const configured = Number.parseInt(process.env.DISCOVER_DIRECT_FETCH_TIMEOUT_MS ?? "", 10);
  if (Number.isFinite(configured) && configured > 0) {
    return Math.min(configured, timeoutMs);
  }
  return Math.min(3000, timeoutMs);
}

function isAbortLike(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError";
}

function headersToRecord(headers?: HeadersInit): Record<string, string> {
  if (!headers) {
    return {};
  }
  if (headers instanceof Headers) {
    return Object.fromEntries(headers.entries());
  }
  if (Array.isArray(headers)) {
    return Object.fromEntries(headers.map(([key, value]) => [key, value]));
  }
  return { ...headers };
}

function getProxyUrl(target: URL): URL | null {
  const raw = target.protocol === "https:" ? process.env.HTTPS_PROXY ?? process.env.HTTP_PROXY : process.env.HTTP_PROXY;
  if (!raw) {
    return null;
  }
  try {
    const proxy = new URL(raw);
    return proxy.protocol === "http:" ? proxy : null;
  } catch {
    return null;
  }
}

function findCrlf(buffer: Buffer, start: number): number {
  for (let index = start; index < buffer.length - 1; index += 1) {
    if (buffer[index] === 13 && buffer[index + 1] === 10) {
      return index;
    }
  }
  return -1;
}

function decodeChunkedBody(body: Buffer): Buffer {
  let offset = 0;
  const chunks: Buffer[] = [];
  while (offset < body.length) {
    const lineEnd = findCrlf(body, offset);
    if (lineEnd < 0) {
      break;
    }
    const size = Number.parseInt(body.subarray(offset, lineEnd).toString("ascii").split(";")[0] ?? "", 16);
    if (!Number.isFinite(size) || size < 0) {
      return body;
    }
    if (size === 0) {
      return Buffer.concat(chunks);
    }
    const chunkStart = lineEnd + 2;
    chunks.push(body.subarray(chunkStart, chunkStart + size));
    offset = chunkStart + size + 2;
  }
  return chunks.length > 0 ? Buffer.concat(chunks) : body;
}

function normalizeStatus(status: number | undefined | null): number {
  return typeof status === "number" && status >= 200 && status <= 599 ? status : 502;
}

function parseHttpMessage(raw: Buffer): { status: number; body: Buffer } {
  const marker = Buffer.from("\r\n\r\n", "ascii");
  const index = raw.indexOf(marker);
  if (index < 0) {
    return { status: 502, body: raw };
  }
  const head = raw.subarray(0, index).toString("latin1");
  const headers = head.toLowerCase();
  const body = raw.subarray(index + marker.length);
  const status = Number.parseInt(head.match(/^HTTP\/\d(?:\.\d)?\s+(\d+)/i)?.[1] ?? "0", 10);
  return { status: normalizeStatus(status), body: headers.includes("transfer-encoding: chunked") ? decodeChunkedBody(body) : body };
}

function bodyToString(body: BodyInit | null | undefined): string | undefined {
  if (typeof body === "string") {
    return body;
  }
  if (!body) {
    return undefined;
  }
  throw new Error("PROXY_BODY_UNSUPPORTED");
}

function buildHeaders(headers: Record<string, string>, body?: string): Record<string, string> {
  const next = { ...headers };
  const lowerKeys = new Set(Object.keys(next).map((key) => key.toLowerCase()));
  if (body && !lowerKeys.has("content-length")) {
    next["content-length"] = String(Buffer.byteLength(body));
  }
  if (!lowerKeys.has("connection")) {
    next.connection = "close";
  }
  return next;
}

function fetchViaProxy(url: string, init: ProxyFetchInit, timeoutMs: number): Promise<Response> {
  const target = new URL(url);
  const proxy = getProxyUrl(target);
  if (!proxy) {
    return Promise.reject(new Error("PROXY_NOT_CONFIGURED"));
  }

  const method = init.method ?? "GET";
  const body = bodyToString(init.body);
  const headers = buildHeaders(headersToRecord(init.headers), body);

  if (target.protocol !== "https:") {
    return new Promise((resolve, reject) => {
      const req = httpRequest(
        {
          host: proxy.hostname,
          port: Number(proxy.port || 80),
          method,
          path: target.toString(),
          headers
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (chunk: Buffer) => chunks.push(chunk));
          res.on("end", () => {
            resolve(new Response(new Uint8Array(Buffer.concat(chunks)), { status: normalizeStatus(res.statusCode) }));
          });
        }
      );
      req.setTimeout(timeoutMs, () => req.destroy(new Error("TIMEOUT")));
      req.on("error", reject);
      if (body) {
        req.write(body);
      }
      req.end();
    });
  }

  return new Promise((resolve, reject) => {
    const socket = netConnect(Number(proxy.port || 80), proxy.hostname);
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => {
      socket.write(`CONNECT ${target.hostname}:443 HTTP/1.1\r\nHost: ${target.hostname}:443\r\n\r\n`);
    });
    let connectHead = "";
    socket.on("data", function onConnectData(chunk: Buffer) {
      connectHead += chunk.toString("latin1");
      if (!connectHead.includes("\r\n\r\n")) {
        return;
      }
      socket.off("data", onConnectData);
      if (!connectHead.includes(" 200 ")) {
        reject(new Error("PROXY_CONNECT_FAILED"));
        socket.destroy();
        return;
      }

      const secure = tlsConnect({ socket, servername: target.hostname }, () => {
        secure.write(
          `${method} ${target.pathname}${target.search} HTTP/1.1\r\nHost: ${target.hostname}\r\n${Object.entries(headers)
            .map(([key, value]) => `${key}: ${value}`)
            .join("\r\n")}\r\n\r\n${body ?? ""}`
        );
      });
      const chunks: Buffer[] = [];
      secure.on("data", (secureChunk: Buffer) => chunks.push(secureChunk));
      secure.on("end", () => {
        const message = parseHttpMessage(Buffer.concat(chunks));
        resolve(new Response(new Uint8Array(message.body), { status: message.status }));
      });
      secure.on("error", reject);
    });
    socket.on("timeout", () => socket.destroy(new Error("TIMEOUT")));
    socket.on("error", reject);
  });
}

export async function fetchWithProxyFallback(url: string, init: ProxyFetchInit = {}, timeoutMs = 6000): Promise<Response> {
  let directResponse: Response | null = null;
  const directController = new AbortController();
  const directTimer = setTimeout(() => directController.abort(), getDirectTimeoutMs(timeoutMs));
  const callerSignal = init.signal;
  let callerAborted = false;
  const abortDirect = () => {
    callerAborted = true;
    directController.abort();
  };
  callerSignal?.addEventListener("abort", abortDirect, { once: true });

  try {
    directResponse = await fetch(url, { ...init, signal: directController.signal });
    if (directResponse.ok) {
      return directResponse;
    }
  } catch (error) {
    if (callerAborted || (callerSignal?.aborted && !isAbortLike(error))) {
      throw error;
    }
    directResponse = null;
  } finally {
    clearTimeout(directTimer);
    callerSignal?.removeEventListener("abort", abortDirect);
  }

  try {
    return await fetchViaProxy(url, init, timeoutMs);
  } catch {
    if (directResponse) {
      return directResponse;
    }
    throw new Error("PROXY_FALLBACK_FAILED");
  }
}
