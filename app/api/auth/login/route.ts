import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  constantTimeEqual,
  createSessionToken,
  getConfiguredAccessPin,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const configuredPin = getConfiguredAccessPin();
    if (!configuredPin) {
      return NextResponse.json(
        { error: "APP_ACCESS_PIN belum dikonfigurasi di server." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const inputPin = typeof body?.pin === "string" ? body.pin.trim() : "";

    if (!inputPin || !constantTimeEqual(inputPin, configuredPin)) {
      return NextResponse.json(
        { error: "PIN atau passcode salah. Silakan coba lagi." },
        { status: 401 }
      );
    }

    const token = await createSessionToken(configuredPin);
    const response = NextResponse.json({ authenticated: true });

    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS, // 1 hari (24 jam)
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Permintaan tidak valid." },
      { status: 400 }
    );
  }
}
