import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  getConfiguredAccessPin,
  verifySessionToken,
} from "@/lib/auth";

const PUBLIC_PATHS = new Set([
  "/unlock",
  "/api/auth/login",
  "/api/auth/logout",
]);

export async function middleware(request: NextRequest) {
  const pin = getConfiguredAccessPin();

  // If APP_ACCESS_PIN is not configured, allow access (local dev convenience).
  if (!pin) {
    return NextResponse.next();
  }

  const { pathname } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const isAuthenticated = await verifySessionToken(token, pin);

  if (pathname === "/unlock") {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.has(pathname)) {
    return NextResponse.next();
  }

  if (isAuthenticated) {
    return NextResponse.next();
  }

  // Block unauthorized API requests with 401 JSON
  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      { error: "Akses ditolak. Silakan masukkan PIN terlebih dahulu." },
      { status: 401 }
    );
  }

  // Redirect unauthorized page requests to the Liquid Glass lock screen
  return NextResponse.redirect(new URL("/unlock", request.url));
}

export const config = {
  matcher: [
    /*
     * Match all request paths except Next.js static internals and public icons.
     */
    "/((?!_next/static|_next/image|icon\\.svg|favicon\\.ico).*)",
  ],
};
