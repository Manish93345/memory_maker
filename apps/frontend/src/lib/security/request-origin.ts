import type { NextRequest } from "next/server";

/**
 * Validate browser Origin against the public application origin.
 *
 * Railway terminates public HTTPS before forwarding requests to the
 * Next.js container. In that setup, request.nextUrl.origin can describe
 * the internal request rather than the browser-visible HTTPS origin.
 * Prefer Railway's injected public domain, with trusted proxy headers
 * as a fallback. Local development uses the request URL origin.
 */
export function isSameOriginRequest(request: NextRequest): boolean {
  const originHeader = request.headers.get("origin");
  if (!originHeader) return false;

  let requestOrigin: string;
  try {
    requestOrigin = new URL(originHeader).origin;
  } catch {
    return false;
  }

  const allowedOrigins = new Set<string>();
  const railwayPublicDomain = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();

  if (railwayPublicDomain) {
    try {
      const publicUrl = railwayPublicDomain.includes("://")
        ? new URL(railwayPublicDomain)
        : new URL(`https://${railwayPublicDomain}`);
      allowedOrigins.add(publicUrl.origin);
    } catch {
      // Ignore an invalid platform value and use the trusted proxy fallback.
    }
  }

  if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add(request.nextUrl.origin);
  }

  if (allowedOrigins.size === 0) {
    const forwardedHost = request.headers
      .get("x-forwarded-host")
      ?.split(",")[0]
      .trim();
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      .trim()
      .toLowerCase();
    const host = forwardedHost || request.headers.get("host");
    const protocol =
      forwardedProto ||
      (request.nextUrl.protocol === "https:" ? "https" : "http");

    if (host) {
      try {
        allowedOrigins.add(new URL(`${protocol}://${host}`).origin);
      } catch {
        // An invalid host must fail closed.
      }
    }
  }

  if (allowedOrigins.size === 0) {
    allowedOrigins.add(request.nextUrl.origin);
  }

  return allowedOrigins.has(requestOrigin);
}
