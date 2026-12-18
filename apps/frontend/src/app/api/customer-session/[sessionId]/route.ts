
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

import {
  CUSTOMER_SESSION_COOKIE_OPTIONS,
  DJANGO_API_BASE_URL,
} from "@/features/photo-selection/services/api-config";

type RouteContext = {
  params: Promise<{ sessionId: string }>;
};

function cookieName(sessionId: string) {
  return `mm_customer_session_${sessionId}`;
}

function validSessionId(sessionId: string) {
  return /^[0-9a-f-]{36}$/i.test(sessionId);
}

async function getSession(sessionId: string, token: string) {
  return fetch(
    `${DJANGO_API_BASE_URL}/api/selections/${sessionId}/`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    },
  );
}

// Customer submits their access token once.
// The token is verified before being stored in an HttpOnly cookie.
export async function POST(
  request: NextRequest,
  context: RouteContext,
) {
  const { sessionId } = await context.params;

  if (!validSessionId(sessionId)) {
    return NextResponse.json(
      { detail: "Invalid session ID." },
      { status: 400 },
    );
  }

  try {
    const body = await request.json();
    const token = body?.access_token;

    if (typeof token !== "string" || token.length < 20 || token.length > 500) {
      return NextResponse.json(
        { detail: "Invalid access token." },
        { status: 400 },
      );
    }

    const backendResponse = await getSession(sessionId, token);

    if (!backendResponse.ok) {
      return NextResponse.json(
        { detail: "Invalid or expired gallery access." },
        { status: backendResponse.status },
      );
    }

    const sessionData = await backendResponse.json();

    const cookieStore = await cookies();

    cookieStore.set(
      cookieName(sessionId),
      token,
      {
        ...CUSTOMER_SESSION_COOKIE_OPTIONS,
        maxAge: 60 * 60 * 24 * 7,
      },
    );

    return NextResponse.json(sessionData);
  } catch {
    return NextResponse.json(
      { detail: "Unable to connect to the gallery service." },
      { status: 502 },
    );
  }
}

// Return the session using the stored customer token.
export async function GET(
  _request: NextRequest,
  context: RouteContext,
) {
  const { sessionId } = await context.params;

  if (!validSessionId(sessionId)) {
    return NextResponse.json(
      { detail: "Invalid session ID." },
      { status: 400 },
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
    const response = await getSession(sessionId, token);
    const data = await response.json();

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { detail: "Gallery service unavailable." },
      { status: 502 },
    );
  }
}
