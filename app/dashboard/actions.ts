'use server';
import bcrypt from 'bcryptjs';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { sql } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { placeOrder } from '@/lib/wallet';
import { provider } from '@/lib/provider';
import { getSettings } from '@/lib/settings';
import { paystackInit, flutterwaveInit, recheckPayment, recoverPaymentForUser } from '@/lib/payments';
import { newApiKey } from '@/lib/apikey';
import type { FormState } from '@/components/FormMessage';

export type OrderState = (NonNullable<FormState> & { orderId?: number }) | undefined;

export async function placeOrderAction(_: OrderState, fd: FormData): Promise<OrderState> {
  const user = await requireUser();
  const serviceId = Number(fd.get('service'));
  const quantity = Number(fd.get('quantity'));
  const link = String(fd.get('link') || '');
  if (!serviceId) return { error: 'Choose a service.' };
  const r = await placeOrder(user.id, serviceId, link, quantity);
  revalidatePath('/dashboard', 'layout');
  if (!r.ok) return { error: r.error };
  return { ok: true, orderId: r.orderId, message: `Order #${r.orderId} placed — ₦${r.charge.toLocaleString('en-NG')} charged.` };
}

export type MassState = (NonNullable<FormState> & { results?: { line: number; ok: boolean; text: string }[] }) | undefined;

export async function massOrderAction(_: MassState, fd: FormData): Promise<MassState> {
  const user = await requireUser();
  const lines = String(fd.get('orders') || '').split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return { error: 'Add at least one line.' };
  if (lines.length > 100) return { error: 'You can place up to 100 orders at a time.' };
  const results: { line: number; ok: boolean; text: string }[] = [];
  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split('|').map((p) => p.trim());
    if (parts.length !== 3) {
      results.push({ line: i + 1, ok: false, text: 'Use the format: service_id | link | quantity' });
      continue;
    }
    const r = await placeOrder(user.id, Number(parts[0]), parts[1], Number(parts[2]));
    results.push(r.ok ? { line: i + 1, ok: true, text: `Order #${r.orderId} placed` } : { line: i + 1, ok: false, text: r.error });
  }
  revalidatePath('/dashboard', 'layout');
  const okCount = results.filter((r) => r.ok).length;
  return { ok: okCount > 0, message: `${okCount} of ${lines.length} orders placed.`, results };
}

export async function refillAction(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get('order'));
  const o = (await sql`
    SELECT o.id, o.provider_order_id, s.refill FROM orders o JOIN services s ON s.id = o.service_id
    WHERE o.id = ${id} AND o.user_id = ${user.id} AND o.status = 'completed'`)[0];
  if (!o || !o.refill || !o.provider_order_id) redirect('/dashboard/orders?msg=refill-unavailable');
  const recent = await sql`SELECT 1 FROM refills WHERE order_id = ${id} AND created_at > now() - interval '24 hours'`;
  if (recent[0]) redirect('/dashboard/orders?msg=refill-wait');
  try {
    const r = await provider.refill(o.provider_order_id);
    await sql`INSERT INTO refills (order_id, provider_refill_id) VALUES (${id}, ${String(r.refill)})`;
  } catch {
    redirect('/dashboard/orders?msg=refill-failed');
  }
  redirect('/dashboard/orders?msg=refill-ok');
}

export async function startPaymentAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const s = await getSettings();
  const amount = Math.round(Number(fd.get('amount')) * 100) / 100;
  const gateway = String(fd.get('gateway'));
  if (!amount || amount < s.min_deposit) return { error: `The minimum top-up is ₦${s.min_deposit.toLocaleString('en-NG')}.` };
  if (amount > 5_000_000) return { error: 'That amount is too large for one payment.' };
  let url: string;
  try {
    if (gateway === 'paystack' && s.paystack_live) url = await paystackInit(user, amount);
    else if (gateway === 'flutterwave' && s.flutterwave_live) url = await flutterwaveInit(user, amount);
    else return { error: 'Choose a payment method.' };
  } catch (e: any) {
    return { error: e?.message || 'Could not start the payment. Please try again.' };
  }
  redirect(url);
}

export async function createTicketAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const subject = String(fd.get('subject') || '').trim().slice(0, 140);
  const body = String(fd.get('body') || '').trim().slice(0, 5000);
  const orderId = Number(fd.get('order_id')) || null;
  if (subject.length < 3 || body.length < 5) return { error: 'Please add a subject and describe the problem.' };
  const open = await sql`SELECT count(*) AS n FROM tickets WHERE user_id = ${user.id} AND status <> 'closed'`;
  if (Number(open[0].n) >= 5) return { error: 'You already have 5 open tickets. Please wait for a reply.' };
  const t = await sql`INSERT INTO tickets (user_id, subject, order_id) VALUES (${user.id}, ${subject}, ${orderId}) RETURNING id`;
  await sql`INSERT INTO ticket_messages (ticket_id, user_id, body) VALUES (${t[0].id}, ${user.id}, ${body})`;
  redirect(`/dashboard/tickets/${t[0].id}`);
}

export async function replyTicketAction(fd: FormData) {
  const user = await requireUser();
  const id = Number(fd.get('ticket'));
  const body = String(fd.get('body') || '').trim().slice(0, 5000);
  const t = (await sql`SELECT id FROM tickets WHERE id = ${id} AND user_id = ${user.id}`)[0];
  if (!t || !body) return;
  await sql`INSERT INTO ticket_messages (ticket_id, user_id, body) VALUES (${id}, ${user.id}, ${body})`;
  await sql`UPDATE tickets SET status = 'open', updated_at = now() WHERE id = ${id}`;
  revalidatePath(`/dashboard/tickets/${id}`);
}

export async function regenerateApiKeyAction() {
  const user = await requireUser();
  await sql`UPDATE users SET api_key = ${newApiKey()} WHERE id = ${user.id}`;
  revalidatePath('/dashboard/api');
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(fd.get('name') || '').trim();
  const phone = String(fd.get('phone') || '').trim();
  if (name.length < 2) return { error: 'Please enter your name.' };
  const emails = fd.get('email_notifications') === 'on';
  await sql`UPDATE users SET name = ${name}, phone = ${phone || null}, email_notifications = ${emails} WHERE id = ${user.id}`;
  revalidatePath('/dashboard', 'layout');
  return { message: 'Profile saved.' };
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const current = String(fd.get('current') || '');
  const next = String(fd.get('next') || '');
  const confirm = String(fd.get('confirm') || '');
  const row = (await sql`SELECT password_hash FROM users WHERE id = ${user.id}`)[0];
  if (!(await bcrypt.compare(current, row.password_hash))) return { error: 'Your current password is wrong.' };
  if (next.length < 8) return { error: 'New password must be at least 8 characters.' };
  if (next !== confirm) return { error: 'The new passwords do not match.' };
  await sql`UPDATE users SET password_hash = ${await bcrypt.hash(next, 11)} WHERE id = ${user.id}`;
  return { message: 'Password changed.' };
}

/* ───────────── Payment recovery ───────────── */

export async function recheckMyPaymentAction(fd: FormData) {
  const user = await requireUser();
  const ref = String(fd.get('reference') || '');
  const own = (await sql`SELECT 1 FROM payments WHERE reference = ${ref} AND user_id = ${user.id}`)[0];
  let r = 'not_found';
  if (own) r = await recheckPayment(ref, true);
  revalidatePath('/dashboard', 'layout');
  redirect(`/dashboard/funds?recheck=${r}`);
}

export async function recoverPaymentAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const input = String(fd.get('reference') || '').trim().slice(0, 120);
  if (input.length < 5) return { error: 'Paste the reference from your Paystack or Flutterwave receipt.' };
  const recent = (await sql`SELECT count(*) AS n FROM payments WHERE user_id = ${user.id} AND last_checked_at > now() - interval '1 minute'`)[0];
  if (Number(recent.n) >= 5) return { error: 'Please wait a minute before checking again.' };
  const { result, amount } = await recoverPaymentForUser(user.id, input);
  revalidatePath('/dashboard', 'layout');
  if (result === 'success') return { message: `Found it — ₦${Number(amount).toLocaleString('en-NG')} is in your wallet.` };
  if (result === 'pending') return { error: 'Paystack/Flutterwave hasn’t confirmed this payment yet. If you were debited, it usually confirms within a few minutes — we keep checking automatically. If it’s been over an hour, open a support ticket with this reference.' };
  if (result === 'failed') return { error: 'This payment was not completed or the amount didn’t match. If you were debited, open a support ticket with this reference.' };
  return { error: 'We couldn’t find a payment with that reference on your account. Check it matches your receipt (it starts with PS_ or FW_), or use the Flutterwave transaction ID.' };
}

export async function submitReviewAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const orderId = Number(fd.get('order'));
  const rating = Math.round(Number(fd.get('rating')));
  const body = String(fd.get('body') || '').trim().slice(0, 500);
  if (!(rating >= 1 && rating <= 5)) return { error: 'Tap the stars to choose a rating.' };
  const o = (await sql`SELECT id FROM orders WHERE id = ${orderId} AND user_id = ${user.id} AND status IN ('completed','partial')`)[0];
  if (!o) return { error: 'You can review an order once it’s delivered.' };
  const r = await sql`INSERT INTO reviews (user_id, order_id, rating, body) VALUES (${user.id}, ${orderId}, ${rating}, ${body || null})
                      ON CONFLICT (order_id) DO NOTHING RETURNING id`;
  revalidatePath(`/dashboard/orders/${orderId}`);
  return r[0] ? { message: 'Thank you! 💖 Your review helps other customers.' } : { error: 'You already reviewed this order.' };
}
