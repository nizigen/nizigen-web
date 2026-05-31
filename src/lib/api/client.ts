type ApiErrorPayload = {
  error?: {
    code?: string;
    message?: string;
    traceId?: string;
  };
};

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly traceId?: string;

  constructor(status: number, message: string, code?: string, traceId?: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.traceId = traceId;
  }
}

type RequestOptions = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  query?: Record<string, string | number | boolean | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
  cache?: RequestCache;
  timeoutMs?: number;
};

function getBackendBaseUrl(): string {
  return process.env.BACKEND_BASE_URL?.trim() || "http://127.0.0.1:4000";
}

function getDevUserId(): string {
  const raw = process.env.BACKEND_DEV_USER_ID?.trim() || "test_user_a";
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw);
  if (isUuid) {
    return raw;
  }
  return "11111111-1111-4111-8111-111111111111";
}

export function shouldUseBackendMainPath(): boolean {
  return process.env.USE_BACKEND_MAIN_PATH !== "false";
}

function withQuery(path: string, query?: RequestOptions["query"]): string {
  if (!query) {
    return path;
  }

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined) {
      continue;
    }
    params.set(key, String(value));
  }

  const queryString = params.toString();
  if (!queryString) {
    return path;
  }
  return `${path}?${queryString}`;
}

function parseApiError(status: number, payload: ApiErrorPayload | null): ApiClientError {
  const code = payload?.error?.code;
  const message = payload?.error?.message || `HTTP_${status}`;
  const traceId = payload?.error?.traceId;
  return new ApiClientError(status, message, code, traceId);
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const url = `${getBackendBaseUrl()}${withQuery(path, options.query)}`;
  const method = options.method ?? "GET";
  const controller = options.timeoutMs ? new AbortController() : undefined;
  const timeout = controller ? setTimeout(() => controller.abort(), options.timeoutMs) : undefined;
  const headers: Record<string, string> = {
    "x-user-id": getDevUserId(),
    ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
    ...(options.headers ?? {})
  };

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: options.cache ?? "no-store",
      signal: controller?.signal
    });
  } finally {
    if (timeout) {
      clearTimeout(timeout);
    }
  }

  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = text ? (JSON.parse(text) as unknown) : null;
  } catch {
    parsed = null;
  }

  if (!response.ok) {
    throw parseApiError(response.status, parsed as ApiErrorPayload | null);
  }

  const envelope = parsed as { data?: T } | null;
  if (!envelope || !("data" in envelope)) {
    throw new ApiClientError(response.status, "INVALID_API_ENVELOPE");
  }

  return envelope.data as T;
}
