import { NextRequest, NextResponse } from "next/server";
import { isSameOriginRequest } from "@/lib/security/request-origin";
import { DJANGO_API_BASE_URL } from "@/features/photo-selection/services/api-config";

const SESSION = "mm_owner_session";
const CSRF = "mm_owner_csrf";

function cookieValue(values: string[], name: string) {
  const item = values.find((value) => value.startsWith(name + "="));
  return item?.split(";")[0].slice(name.length + 1) ?? null;
}

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      { detail: "Invalid request origin." },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    if (
      typeof body.username !== "string" ||
      typeof body.password !== "string" ||
      !body.username.trim() ||
      !body.password
    ) {
      return NextResponse.json(
        { detail: "Username and password are required." },
        { status: 400 },
      );
    }

    const base =     const base = DJANGO_API_BASE_URL.replace(/\/+$/, "");
    const url = base + "/admin/login/";
    const page = await fetch(url, { cache: "no-store", redirect: "manual" });
    const cookies = page.headers.getSetCookie();
    const csrf = cookieValue(cookies, "csrftoken");
    const html = await page.text();
    const token = html.match(
      /name="csrfmiddlewaretoken"\s+value="([^"]+)"/,
    )?.[1];

    if (!page.ok || !csrf || !token) {
      return NextResponse.json(
        { detail: "Unable to initialize secure login." },
        { status: 502 },
      );
    }

    const form = new URLSearchParams({
      username: body.username,
      password: body.password,
      csrfmiddlewaretoken: token,
      next: "/admin/",
    });
    const result = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Cookie: "csrftoken=" + csrf,
        Origin: base,
        Referer: url,
      },
      body: form.toString(),
      cache: "no-store",
      redirect: "manual",
    });

    const location = result.headers.get("location");
    const setCookies = result.headers.getSetCookie();
    const session = cookieValue(setCookies, "sessionid");
    const csrfResult = cookieValue(setCookies, "csrftoken") ?? csrf;

    if (
      result.status !== 302 ||
      !location?.startsWith("/admin/") ||
      !session
    ) {
      return NextResponse.json(
        { detail: "Invalid credentials or owner access denied." },
        { status: 401 },
      );
    }

    const response = NextResponse.json({ authenticated: true });
    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };
    response.cookies.set(SESSION, session, options);
    response.cookies.set(CSRF, csrfResult, options);
    return response;
  } catch {
    return NextResponse.json(
      { detail: "Unable to complete owner login." },
      { status: 502 },
    );
  }
}
