import { NextRequest, NextResponse } from "next/server";

function getBackendBaseUrl(): string {
  return process.env.BACKEND_BASE_URL?.trim() || "http://127.0.0.1:4000";
}

function getDevUserId(): string {
  const raw = process.env.BACKEND_DEV_USER_ID?.trim() || "test_user_a";
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw);
  return isUuid ? raw : "11111111-1111-4111-8111-111111111111";
}

function backendHeaders(): HeadersInit {
  return { "x-user-id": getDevUserId() };
}

async function proxyJson(response: Response): Promise<NextResponse> {
  const text = await response.text();
  return new NextResponse(text, {
    status: response.status,
    headers: { "content-type": response.headers.get("content-type") ?? "application/json" }
  });
}

export async function GET(request: NextRequest) {
  const url = `${getBackendBaseUrl()}/api/v1/comic/image-favorites?${request.nextUrl.searchParams.toString()}`;
  return proxyJson(await fetch(url, { headers: backendHeaders(), cache: "no-store" }));
}

export async function POST(request: NextRequest) {
  const url = `${getBackendBaseUrl()}/api/v1/comic/image-favorites`;
  return proxyJson(
    await fetch(url, {
      method: "POST",
      headers: { ...backendHeaders(), "content-type": "application/json" },
      body: await request.text(),
      cache: "no-store"
    })
  );
}
