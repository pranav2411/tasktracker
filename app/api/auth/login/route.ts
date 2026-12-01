import { NextResponse } from "next/server";
import {
  AUTH_COOKIE_NAME,
  createSessionValue,
  getDevPassword,
} from "@/lib/auth";

export async function POST(request: Request) {
  const body = (await request.json()) as { password?: string };
  const provided = typeof body.password === "string" ? body.password : "";

  if (provided !== getDevPassword()) {
    return NextResponse.json(
      { error: "Incorrect developer password" },
      { status: 401 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(AUTH_COOKIE_NAME, createSessionValue(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });
  return response;
}
