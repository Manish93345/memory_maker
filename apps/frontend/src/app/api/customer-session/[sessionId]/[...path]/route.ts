
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import { DJANGO_API_BASE_URL } from "@/features/photo-selection/services/api-config";

type RouteContext = {
  params: Promise<{
    sessionId: string;
    path: string[];
  }>;
};

function cookieName(sessionId: string) {
  return `mm_customer_session_${sessionId}`;
}

function validSessionId(sessionId: string) {
  return /^[0-9a-f-]{36}$/i.test(sessionId);
}

function resolveBackendPath(path: string[], method: string) {
  if (path.length === 1 && path[0] === "photos" && ["GET", "POST"].includes(method)) {
    return "photos/";
  }

  if (
    path.length === 3 &&
    path[0] === "photos" &&
    /^[0-9a-f-]{36}$/i.test(path[1]) &&
    path[2] === "thumbnail" &&
    method === "GET"
  ) {
    return `photos/${path[1]}/thumbnail/`;
  }

  if (
    path.length === 2 &&
    path[0] === "photos" &&
    method === "DELETE" &&
    /^[0-9a-f-]{36}$/i.test(path[1])
  ) {
    return `photos/${path[1]}/`;
  }

  if (
    path.length === 1 &&
    path[0] === "submit" &&
    method === "POST"
  ) {
    return "submit/";
  }

  return null;
}

async function proxyRequest(
  request: NextRequest,
  context: RouteContext,
  method: string,
) {
  const { sessionId, path } = await context.params;

  if (!validSessionId(sessionId)) {
    return NextResponse.json(
      { detail: "Invalid session ID." },
      { status: 400 },
    );
  }

  const backendPath = resolveBackendPath(path, method);

  if (!backendPath) {
    return NextResponse.json(
      { detail: "Unsupported gallery operation." },
      { status: 404 },
    );
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName(sessionId))?.value;

  if (!token) {
    return NextResponse.json(
      { detail: "Gallery authentication required." },
      { status: 401 },
    );
  }

  try {
    const body =
      method === "POST"
        ? await request.text()
        : undefined;

    const response = await fetch(
      `${DJANGO_API_BASE_URL}/api/selections/${sessionId}/${backendPath}${request.nextUrl.search}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body,
        cache: "no-store",
      },
    );

    const responseBody = await response.arrayBuffer();

    return new NextResponse(responseBody, {
      status: response.status,
      headers: {
        "Content-Type":
          response.headers.get("Content-Type") ?? "application/json",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[Customer Session Proxy Error]", error);

    return NextResponse.json(
      {
        detail: "Gallery service unavailable.",
        error:
          error instanceof Error
            ? error.message
            : "Unknown proxy error",
      },
      { status: 502 },
    );
  }
}
export async function GET(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context, "GET");
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context, "POST");
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context, "DELETE");
}
