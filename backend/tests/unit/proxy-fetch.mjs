import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { fetchWithProxyFallback } from "../../dist/modules/discover/adapters/proxy-fetch.js";

function listen(server) {
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve(server.address().port));
  });
}

function close(server) {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

test("fetchWithProxyFallback retries through proxy when direct fetch returns non-2xx", async () => {
  let proxySeenPath = null;
  let proxySeenBody = "";
  const target = createServer((req, res) => {
    res.writeHead(403);
    res.end("blocked");
  });
  const proxy = createServer((req, res) => {
    proxySeenPath = req.url;
    req.on("data", (chunk) => {
      proxySeenBody += chunk.toString("utf8");
    });
    req.on("end", () => {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
    });
  });

  const targetPort = await listen(target);
  const proxyPort = await listen(proxy);
  const previousProxy = process.env.HTTP_PROXY;
  process.env.HTTP_PROXY = `http://127.0.0.1:${proxyPort}`;
  try {
    const response = await fetchWithProxyFallback(`http://127.0.0.1:${targetPort}/signed`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ keyword: "one piece" })
    });

    assert.equal(response.status, 200);
    assert.equal(proxySeenPath, `http://127.0.0.1:${targetPort}/signed`);
    assert.equal(proxySeenBody, JSON.stringify({ keyword: "one piece" }));
    assert.deepEqual(await response.json(), { ok: true });
  } finally {
    if (previousProxy === undefined) {
      delete process.env.HTTP_PROXY;
    } else {
      process.env.HTTP_PROXY = previousProxy;
    }
    await close(target);
    await close(proxy);
  }
});

test("fetchWithProxyFallback tries direct path before proxy", async () => {
  let directHits = 0;
  let proxyHits = 0;
  const target = createServer((_req, res) => {
    directHits += 1;
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ path: "direct" }));
  });
  const proxy = createServer((_req, res) => {
    proxyHits += 1;
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ path: "proxy" }));
  });

  const targetPort = await listen(target);
  const proxyPort = await listen(proxy);
  const previousProxy = process.env.HTTP_PROXY;
  process.env.HTTP_PROXY = `http://127.0.0.1:${proxyPort}`;
  try {
    const response = await fetchWithProxyFallback(`http://127.0.0.1:${targetPort}/ok`, {}, 1000);

    assert.equal(response.status, 200);
    assert.equal(directHits, 1);
    assert.equal(proxyHits, 0);
    assert.deepEqual(await response.json(), { path: "direct" });
  } finally {
    if (previousProxy === undefined) {
      delete process.env.HTTP_PROXY;
    } else {
      process.env.HTTP_PROXY = previousProxy;
    }
    await close(target);
    await close(proxy);
  }
});

test("fetchWithProxyFallback uses short direct timeout before proxy fallback", async () => {
  let proxySeenPath = null;
  const target = createServer((_req, _res) => {
    // Keep the direct request hanging so the direct probe must give way to proxy fallback.
  });
  const proxy = createServer((req, res) => {
    proxySeenPath = req.url;
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
  });

  const targetPort = await listen(target);
  const proxyPort = await listen(proxy);
  const previousProxy = process.env.HTTP_PROXY;
  const previousDirectTimeout = process.env.DISCOVER_DIRECT_FETCH_TIMEOUT_MS;
  process.env.HTTP_PROXY = `http://127.0.0.1:${proxyPort}`;
  process.env.DISCOVER_DIRECT_FETCH_TIMEOUT_MS = "80";
  const startedAt = Date.now();
  try {
    const response = await fetchWithProxyFallback(`http://127.0.0.1:${targetPort}/slow`, {}, 2000);

    assert.equal(response.status, 200);
    assert.equal(proxySeenPath, `http://127.0.0.1:${targetPort}/slow`);
    assert(Date.now() - startedAt < 1000);
    assert.deepEqual(await response.json(), { ok: true });
  } finally {
    if (previousProxy === undefined) {
      delete process.env.HTTP_PROXY;
    } else {
      process.env.HTTP_PROXY = previousProxy;
    }
    if (previousDirectTimeout === undefined) {
      delete process.env.DISCOVER_DIRECT_FETCH_TIMEOUT_MS;
    } else {
      process.env.DISCOVER_DIRECT_FETCH_TIMEOUT_MS = previousDirectTimeout;
    }
    await close(target);
    await close(proxy);
  }
});

test("fetchWithProxyFallback returns direct non-2xx response when proxy is unavailable", async () => {
  const target = createServer((_req, res) => {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("missing");
  });

  const targetPort = await listen(target);
  const previousProxy = process.env.HTTP_PROXY;
  process.env.HTTP_PROXY = "http://127.0.0.1:9";
  try {
    const response = await fetchWithProxyFallback(`http://127.0.0.1:${targetPort}/missing`, {}, 300);

    assert.equal(response.status, 404);
    assert.equal(await response.text(), "missing");
  } finally {
    if (previousProxy === undefined) {
      delete process.env.HTTP_PROXY;
    } else {
      process.env.HTTP_PROXY = previousProxy;
    }
    await close(target);
  }
});

test("fetchWithProxyFallback handles invalid proxy status without crashing", async () => {
  const target = createServer((_req, res) => {
    res.writeHead(404, { "content-type": "text/plain" });
    res.end("missing");
  });
  const proxy = createServer((req, res) => {
    req.socket.end("not an http response");
    res.destroy();
  });

  const targetPort = await listen(target);
  const proxyPort = await listen(proxy);
  const previousProxy = process.env.HTTP_PROXY;
  process.env.HTTP_PROXY = `http://127.0.0.1:${proxyPort}`;
  try {
    const response = await fetchWithProxyFallback(`http://127.0.0.1:${targetPort}/missing`, {}, 1000);

    assert.equal(response.status, 404);
  } finally {
    if (previousProxy === undefined) {
      delete process.env.HTTP_PROXY;
    } else {
      process.env.HTTP_PROXY = previousProxy;
    }
    await close(target);
    await close(proxy);
  }
});
