import { NextRequest, NextResponse } from "next/server";
import {
  createSessionToken,
  verifyEmailToken,
} from "@/lib/auth";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/admin?verify=missing", request.url));
  }

  try {
    const user = await verifyEmailToken(token);
    const session = await createSessionToken(user);
    const response = NextResponse.redirect(new URL("/admin", request.url));
    response.cookies.set("gotuk_studio_session", session, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 14 * 24 * 60 * 60,
    });
    return response;
  } catch {
    return NextResponse.redirect(
      new URL("/admin?verify=invalid", request.url)
    );
  }
}
