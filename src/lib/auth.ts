import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";

export const ADMIN_COOKIE_NAME = "ph_admin_token";
export const VISITOR_COOKIE_NAME = "ph_visitor_token";

function getJwtSecret(): Uint8Array {
  const secret =
    process.env.JWT_SECRET || "dev-fallback-jwt-secret-change-in-production-32ch";
  return new TextEncoder().encode(secret);
}

function getVisitorSecret(): Uint8Array {
  const secret =
    process.env.VISITOR_SESSION_SECRET ||
    process.env.JWT_SECRET ||
    "dev-fallback-visitor-secret-change-in-production";
  return new TextEncoder().encode(secret);
}

export interface AdminTokenPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
}

export interface VisitorTokenPayload {
  visitorId: string;
  name: string;
  email: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signAdminToken(payload: AdminTokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyAdminToken(
  token: string
): Promise<AdminTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (!payload.sub || !payload.email) return null;
    return {
      sub: String(payload.sub),
      email: String(payload.email),
      name: String(payload.name || "Admin"),
      role: String(payload.role || "admin"),
    };
  } catch {
    return null;
  }
}

export async function getAdminFromCookies(): Promise<AdminTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyAdminToken(token);
}

export async function signVisitorToken(
  payload: VisitorTokenPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(getVisitorSecret());
}

export async function verifyVisitorToken(
  token: string
): Promise<VisitorTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getVisitorSecret());
    if (!payload.visitorId || !payload.email) return null;
    return {
      visitorId: String(payload.visitorId),
      name: String(payload.name || "Visitor"),
      email: String(payload.email),
    };
  } catch {
    return null;
  }
}

export async function getVisitorFromCookies(): Promise<VisitorTokenPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(VISITOR_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyVisitorToken(token);
}
