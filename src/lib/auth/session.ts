import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextRequest, NextResponse } from 'next/server';
import type { PublicUser, UserRole } from '@/types/auth';
import { findUserById, toPublicUser } from './userStore';

export const SESSION_COOKIE_NAME = 'vt_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 ngày

function getSecret(): string {
  return process.env.AUTH_SECRET || 'vo-thuat-ai-dev-secret-change-in-prod';
}

interface SessionPayload {
  sub: string;
  role: UserRole;
  exp: number;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', getSecret())
    .update(payloadB64)
    .digest('base64url');
}

export function createSessionToken(user: PublicUser): string {
  const payload: SessionPayload = {
    sub: user.id,
    role: user.role,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf-8').toString(
    'base64url',
  );
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!payloadB64 || !sig) return null;

  const expectedSig = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf-8'),
    ) as SessionPayload;
    if (!parsed.sub || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function attachSessionCookie(
  res: NextResponse,
  user: PublicUser,
  req?: NextRequest,
): void {
  const token = createSessionToken(user);
  const isHttps =
    req?.nextUrl?.protocol === 'https:' ||
    req?.headers.get('x-forwarded-proto') === 'https';

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
    secure: Boolean(isHttps),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<PublicUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = verifySessionToken(token);
  if (!payload) return null;

  const stored = await findUserById(payload.sub);
  if (!stored || stored.status === 'locked') {
    return null;
  }

  return toPublicUser(stored);
}

export class AuthHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function requireAuthenticatedUser(): Promise<PublicUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthHttpError(
      401,
      'Phiên đăng nhập hết hạn hoặc tài khoản chưa đăng nhập.',
    );
  }
  return user;
}

export async function requireAdminUser(): Promise<PublicUser> {
  const user = await requireAuthenticatedUser();
  if (user.role !== 'admin') {
    throw new AuthHttpError(
      403,
      'Chỉ tài khoản Admin mới có quyền truy cập chức năng này.',
    );
  }
  return user;
}
