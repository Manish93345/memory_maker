import { NextRequest, NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security/request-origin";
import { DJANGO_API_BASE_URL } from "@/features/photo-selection/services/api-config";

const SESSION = "mm_owner_session";
const CSRF = "mm_owner_csrf";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { detail: "Invalid request origin." },
      { status: 403 },
    );
  }

  const session = request.cookies.get(SESSION)?.value;
  const csrf = request.cookies.get(CSRF)?.value;

  if (session && csrf) {
    try {
      const base =       const base = DJANGO_API_BASE_URL.replace(/\/+$/, "");
      const result = await fetch(base + "/admin/logout/", {
        method: "POST",
        headers: {
          Cookie: `sessionid=${session}; csrftoken=${csrf}`,
          "X-CSRFToken": csrf,
          Origin: base,
          Referer: base + "/admin/logout/",
        },
        cache: "no-store",
        redirect: "manual",
      });

      if (!result.ok && result.status !== 302) {
        return NextResponse.json(
          { detail: "Unable to close owner session." },
          { status: 502 },
        );
      }
    } catch {
      return NextResponse.json(
        { detail: "Unable to close owner session." },
        { status: 502 },
      );
    }
  }

  const response = NextResponse.json({ authenticated: false });
  for (const name of [SESSION, CSRF]) {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  }
  return response;
}
