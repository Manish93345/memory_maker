import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security/request-origin";
import { DJANGO_API_BASE_URL } from "@/features/photo-selection/services/api-config";

const SESSION = "mm_owner_session";
const CSRF = "mm_owner_csrf";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Context = { params: Promise<{ path: string[] }> };

function target(parts: string[], method: string): string | null {
  if (parts.length === 1 && parts[0] === "galleries" && method === "GET") {
    return "owner/galleries/";
  }
  if (parts.length === 1 && parts[0] === "selections" && method === "GET") {
    return "owner/selections/";
  }
  if (
    parts.length === 2 &&
    parts[0] === "selections" &&
    UUID.test(parts[1]) &&
    method === "GET"
  ) {
    return `owner/selections/${parts[1]}/`;
  }
  if (parts.length === 1 && parts[0] === "selections" && method === "POST") {
    return "selections/";
  }
  if (
    parts.length === 2 &&
    parts[0] === "selections" &&
    UUID.test(parts[1]) &&
    method === "POST"
  ) {
    return `selections/${parts[1]}/export/`;
  }
  if (
    parts.length === 3 &&
    parts[0] === "selections" &&
    UUID.test(parts[1]) &&
    parts[2] === "access-code" &&
    method === "POST"
  ) {
    return `selections/${parts[1]}/access-code/`;
  }
  if (
    parts.length === 3 &&
    parts[0] === "selections" &&
    UUID.test(parts[1]) &&
    parts[2] === "reopen" &&
    method === "POST"
  ) {
    return `owner/selections/${parts[1]}/reopen/`;
  }
  if (
    parts.length === 2 &&
    parts[0] === "exports" &&
    UUID.test(parts[1]) &&
    method === "GET"
  ) {
    return `selections/exports/${parts[1]}/`;
  }
  if (
    parts.length === 3 &&
    parts[0] === "exports" &&
    UUID.test(parts[1]) &&
    parts[2] === "execute" &&
    method === "POST"
  ) {
    return `selections/exports/${parts[1]}/execute/`;
  }
  return null;
}

async function proxy(req: NextRequest, ctx: Context, method: string) {
  const { path } = await ctx.params;
  const endpoint = target(path, method);

  if (!endpoint) {
    return NextResponse.json(
      { detail: "Unsupported owner operation." },
      { status: 404 },
    );
  }

  if (method !== "GET" && !isSameOriginRequest(req)) {
    return NextResponse.json(
      { detail: "Invalid request origin." },
      { status: 403 },
    );
  }

  const jar = await cookies();
  const session = jar.get(SESSION)?.value;
  const csrf = jar.get(CSRF)?.value;

  if (!session) {
    return NextResponse.json(
      { detail: "Owner authentication required." },
      { status: 401 },
    );
  }
  if (method !== "GET" && !csrf) {
    return NextResponse.json(
      { detail: "Owner CSRF session missing. Sign in again." },
      { status: 403 },
    );
  }

  const base = DJANGO_API_BASE_URL.replace(/\/+$/, "");
  const body = method === "POST" ? await req.text() : undefined;

  try {
    const upstream = await fetch(
      `${base}/api/${endpoint}${req.nextUrl.search}`,
      {
        method,
        headers: {
          Cookie: `sessionid=${session}${csrf ? `; csrftoken=${csrf}` : ""}`,
          ...(csrf ? { "X-CSRFToken": csrf } : {}),
          ...(method !== "GET"
            ? { Origin: base, Referer: base + "/admin/" }
            : {}),
          ...(body ? { "Content-Type": "application/json" } : {}),
        },
        body,
        cache: "no-store",
        redirect: "manual",
      },
    );

    return new NextResponse(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      { detail: "Owner service unavailable." },
      { status: 502 },
    );
  }
}

export async function GET(req: NextRequest, ctx: Context) {
  return proxy(req, ctx, "GET");
}

export async function POST(req: NextRequest, ctx: Context) {
  return proxy(req, ctx, "POST");
}
