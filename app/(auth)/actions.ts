'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { sql } from '@/lib/db';
import { createSession, destroySession } from '@/lib/auth';
import { newApiKey } from '@/lib/apikey';
import crypto from 'node:crypto';
import { emailReady, sendEmail, layout, esc, SITE } from '@/lib/email';
import type { FormState } from '@/components/FormMessage';

// Tells the browser to show the welcome pop-up once (read and cleared by WelcomePopup).
function queuePopup(kind: 'welcome' | 'back', name: string) {
  cookies().set('gb_popup', `${kind}|${name.split(' ')[0].slice(0, 30)}`, { path: '/', maxAge: 600, sameSite: 'lax' });
}

const safeNext = (n: FormDataEntryValue | null) => {
  const s = typeof n === 'string' ? n : '';
  return s.startsWith('/') && !s.startsWith('//') ? s : '';
};

export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  const name = String(fd.get('name') || '').trim();
  const username = String(fd.get('username') || '').trim().toLowerCase();
  const email = String(fd.get('email') || '').trim().toLowerCase();
  const phone = String(fd.get('phone') || '').trim();
  const password = String(fd.get('password') || '');
  const confirm = String(fd.get('confirm') || '');

  if (name.length < 2) return { error: 'Please enter your full name.' };
  if (!/^[a-z0-9_.]{3,20}$/.test(username)) return { error: 'Username must be 3–20 letters, numbers, dots or underscores.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please enter a valid email address.' };
  if (password.length < 8) return { error: 'Password must be at least 8 characters.' };
  if (password !== confirm) return { error: 'The two passwords do not match.' };
  if (fd.get('terms') !== 'on') return { error: 'Please accept the terms to continue.' };

  const taken = await sql`SELECT email, username FROM users WHERE email = ${email} OR username = ${username} LIMIT 1`;
  if (taken[0]) {
    return { error: taken[0].email === email ? 'An account with this email already exists.' : 'That username is taken.' };
  }

  // Who invited them? (?ref=username on the sign-up link, or remembered from an earlier visit)
  const refCode = String(fd.get('ref') || cookies().get('gb_ref')?.value || '').trim().toLowerCase().replace(/^@/, '');
  const referrer = refCode && refCode !== username
    ? (await sql`SELECT id FROM users WHERE username = ${refCode} AND status = 'active' LIMIT 1`)[0]
    : null;

  const hash = await bcrypt.hash(password, 11);
  const role = process.env.ADMIN_EMAIL && email === process.env.ADMIN_EMAIL.toLowerCase() ? 'admin' : 'user';
  const rows = await sql`
    INSERT INTO users (name, username, email, phone, password_hash, role, api_key, last_login_at, referred_by)
    VALUES (${name}, ${username}, ${email}, ${phone || null}, ${hash}, ${role}, ${newApiKey()}, now(), ${referrer?.id ?? null})
    RETURNING id, role`;
  await createSession(rows[0].id, rows[0].role);
  if (referrer) cookies().set('gb_ref', '', { path: '/', maxAge: 0 });
  if (role !== 'admin') queuePopup('welcome', name);
  redirect(safeNext(fd.get('next')) || (role === 'admin' ? '/admin' : '/dashboard?welcome=1'));
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get('identifier') || '').trim().toLowerCase();
  const password = String(fd.get('password') || '');
  if (!id || !password) return { error: 'Enter your email (or username) and password.' };

  const u = (await sql`SELECT id, name, role, status, password_hash FROM users WHERE email = ${id} OR username = ${id} LIMIT 1`)[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash))) {
    return { error: 'Wrong email/username or password.' };
  }
  if (u.status !== 'active') return { error: 'This account has been suspended. Please contact support.' };

  await sql`UPDATE users SET last_login_at = now() WHERE id = ${u.id}`;
  await createSession(u.id, u.role);
  if (u.role !== 'admin') queuePopup('back', u.name || '');
  redirect(safeNext(fd.get('next')) || (u.role === 'admin' ? '/admin' : '/dashboard'));
}

export async function logoutAction() {
  destroySession();
  redirect('/login');
}

/* ───────── Self-service password reset (email link) ───────── */
const hashToken = (t: string) => crypto.createHash('sha256').update(t).digest('hex');

export async function requestResetAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get('email') || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter the email you signed up with.' };
  if (!emailReady()) return { error: 'Email reset isn’t switched on yet — please message us on WhatsApp below.' };
  const u = (await sql`SELECT id, name, status FROM users WHERE email = ${email} LIMIT 1`)[0];
  // Same answer whether or not the account exists, so nobody can check which emails are registered.
  const done = { message: 'If that email has an account, a reset link is on its way. Check your inbox (and spam). The link works for 1 hour.' };
  if (!u || u.status !== 'active') return done;
  // At most 3 links per hour per account.
  const recent = await sql`SELECT count(*) AS n FROM password_resets WHERE user_id = ${u.id} AND created_at > now() - interval '1 hour'`;
  if (Number(recent[0].n) >= 3) return done;
  const token = crypto.randomBytes(32).toString('hex');
  await sql`INSERT INTO password_resets (user_id, token_hash, expires_at) VALUES (${u.id}, ${hashToken(token)}, now() + interval '1 hour')`;
  const link = `${SITE}/reset-password?token=${token}`;
  await sendEmail(email, 'Reset your ElmaBoost password', layout('Reset your password',
    `<p>Hi ${esc(String(u.name).split(' ')[0])}, tap the button below to choose a new password. The link works for 1 hour.</p>
     <p>If you didn’t ask for this, you can ignore this email — your password won’t change.</p>`,
    { href: link, label: 'Choose a new password' }));
  return done;
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get('token') || '');
  const password = String(fd.get('password') || '');
  const confirm = String(fd.get('confirm') || '');
  if (password.length < 8) return { error: 'Password must be at least 8 characters.' };
  if (password !== confirm) return { error: 'The two passwords do not match.' };
  const row = (await sql`
    UPDATE password_resets SET used_at = now()
    WHERE token_hash = ${hashToken(token)} AND used_at IS NULL AND expires_at > now()
    RETURNING user_id`)[0];
  if (!row) return { error: 'This reset link has expired or was already used. Ask for a new one.' };
  const hash = await bcrypt.hash(password, 11);
  const u = (await sql`UPDATE users SET password_hash = ${hash}, last_login_at = now() WHERE id = ${row.user_id} RETURNING id, name, role, status`)[0];
  if (!u || u.status !== 'active') return { error: 'This account can’t be used right now. Please contact support.' };
  await createSession(u.id, u.role);
  if (u.role !== 'admin') queuePopup('back', u.name || '');
  redirect(u.role === 'admin' ? '/admin' : '/dashboard');
}
