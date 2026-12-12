import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { ADMIN_SESSION_COOKIE_NAME, VOLUNTEER_SESSION_COOKIE_NAME } from "./constants";

const SESSION_DURATION_SECONDS = 12 * 60 * 60; // 12 hours

const ADMIN_COOKIE = ADMIN_SESSION_COOKIE_NAME;
const VOLUNTEER_COOKIE = VOLUNTEER_SESSION_COOKIE_NAME;

function getSecretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret) {
    throw new Error("SESSION_SECRET environment variable is not set");
  }
  return new TextEncoder().encode(secret);
}

export interface AdminSession {
  id: string;
  username: string;
}

export interface VolunteerSession {
  id: string;
  name: string;
}

async function createSessionCookie(
  cookieName: string,
  payload: Record<string, unknown>
) {
  const token = await new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());

  const cookieStore = await cookies();
  cookieStore.set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

async function readSessionCookie<T extends Record<string, unknown>>(
  cookieName: string
): Promise<T | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload as T;
  } catch {
    return null;
  }
}

async function clearSessionCookie(cookieName: string) {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export function createAdminSession(admin: AdminSession) {
  return createSessionCookie(ADMIN_COOKIE, { id: admin.id, username: admin.username });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const payload = await readSessionCookie<{ id: string; username: string }>(ADMIN_COOKIE);
  if (!payload) return null;
  return { id: payload.id, username: payload.username };
}

export function clearAdminSession() {
  return clearSessionCookie(ADMIN_COOKIE);
}

export function createVolunteerSession(volunteer: VolunteerSession) {
  return createSessionCookie(VOLUNTEER_COOKIE, { id: volunteer.id, name: volunteer.name });
}

export async function getVolunteerSession(): Promise<VolunteerSession | null> {
  const payload = await readSessionCookie<{ id: string; name: string }>(VOLUNTEER_COOKIE);
  if (!payload) return null;
  return { id: payload.id, name: payload.name };
}

export function clearVolunteerSession() {
  return clearSessionCookie(VOLUNTEER_COOKIE);
}

export { ADMIN_SESSION_COOKIE_NAME, VOLUNTEER_SESSION_COOKIE_NAME } from "./constants";
