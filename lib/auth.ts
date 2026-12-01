import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import { sql } from './db';

export const SESSION_COOKIE = 'gb_session';
const MAX_AGE = 60 * 60 * 24 * 14; // 14 days

export function secretKey() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 16) throw new Error('AUTH_SECRET must be set (32+ characters recommended)');
  return new TextEncoder().encode(s);
}

export type SessionUser = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: 'user' | 'admin';
  status: string;
  balance: number;
  total_spent: number;
  api_key: string | null;
  created_at: string;
};

export async function createSession(userId: number, role: string) {
  const token = await new SignJWT({ uid: userId, role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE,
  });
}

export function destroySession() {
  cookies().delete(SESSION_COOKIE);
}

async function sessionUserId(): Promise<number | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return typeof payload.uid === 'number' ? payload.uid : null;
  } catch {
    return null;
  }
}

/** Fresh user row from the database (role and balance are never trusted from the cookie). */
export async function getUser(): Promise<SessionUser | null> {
  const id = await sessionUserId();
  if (!id) return null;
  const rows = await sql`
    SELECT id, name, username, email, role, status, balance, total_spent, api_key, created_at
    FROM users WHERE id = ${id}`;
  const u = rows[0];
  if (!u || u.status !== 'active') return null;
  return { ...u, balance: Number(u.balance), total_spent: Number(u.total_spent) };
}

export async function requireUser() {
  const u = await getUser();
  if (!u) redirect('/login');
  return u;
}

export async function requireAdmin() {
  const u = await getUser();
  if (!u) redirect('/login');
  if (u.role !== 'admin') redirect('/dashboard');
  return u;
}
