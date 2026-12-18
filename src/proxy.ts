import { NextResponse, type NextRequest } from "next/server";
export function proxy(request: NextRequest) {
  if (
    process.env.VERCEL === "1" &&
    /^\/(?:admin|api\/(?:admin|media))(?:\/|$)/.test(request.nextUrl.pathname)
  ) {
    return new Response("Read-only preview", { status: 404 });
  }
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const policy = `default-src 'self'; script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; worker-src 'self' blob:; img-src 'self' data: blob:; connect-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`;
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", policy);
  const res = NextResponse.next({ request: { headers } });
  if (
    request.nextUrl.pathname === "/app" &&
    !request.nextUrl.searchParams.has("demo")
  )
    res.headers.set(
      "Link",
      "</api/campus>; rel=preload; as=fetch; crossorigin=anonymous",
    );
  res.headers.set("Content-Security-Policy", policy);
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set(
    "Permissions-Policy",
    "geolocation=(self), camera=(), microphone=()",
  );
  return res;
}
export const config = {
  matcher: [
    "/",
    "/app",
    "/r/:path*",
    "/b/:path*",
    "/p/:path*",
    "/route",
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/media/:path*",
    "/dev/ui",
    "/dev/glass",
    "/info",
  ],
};
