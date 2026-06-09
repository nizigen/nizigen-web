import { NextRequest, NextResponse } from "next/server";

type RouteParams = Promise<{ id: string }>;

function getBackendBaseUrl(): string {
  return process.env.BACKEND_BASE_URL?.trim() || "http://127.0.0.1:4000";
}

function getDevUserId(): string {
  const raw = process.env.BACKEND_DEV_USER_ID?.trim() || "test_user_a";
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw);
  return isUuid ? raw : "11111111-1111-4111-8111-111111111111";
}

export async function DELETE(_request: NextRequest, { params }: { params: RouteParams }) {
  const { id } = await params;
  const response = await fetch(`${getBackendBaseUrl()}/api/v1/comic/image-favorites/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { "x-user-id": getDevUserId() },
    cache: "no-store"
  });
  const text = await response.text();
  return new NextResponse(text, {
    status: response.status,
    headers: { "content-type": response.headers.get("content-type") ?? "application/json" }
  });
}
