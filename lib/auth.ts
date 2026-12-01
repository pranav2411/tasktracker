import crypto from "node:crypto";
import { cookies } from "next/headers";

export const AUTH_COOKIE_NAME = "tt_dev_session";

function getSecret(): string {
  return process.env.AUTH_SECRET || "tasktracker-local-dev-secret-key";
}

export function getDevPassword(): string {
  return process.env.DEV_PASSWORD || "dev1234";
}

function signToken(payload: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(payload)
    .digest("hex");
}

export function createSessionValue(): string {
  const payload = `dev:${Date.now()}`;
  const sig = signToken(payload);
  return `${payload}.${sig}`;
}

export function verifySessionValue(value: string | undefined): boolean {
  if (!value) return false;
  const dotIdx = value.lastIndexOf(".");
  if (dotIdx === -1) return false;
  const payload = value.slice(0, dotIdx);
  const sig = value.slice(dotIdx + 1);
  if (!payload.startsWith("dev:")) return false;
  const expected = signToken(payload);
  try {
    return crypto.timingSafeEqual(
      Buffer.from(sig, "utf8"),
      Buffer.from(expected, "utf8")
    );
  } catch {
    return false;
  }
}

export async function isDeveloperAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(AUTH_COOKIE_NAME);
  return verifySessionValue(cookie?.value);
}
