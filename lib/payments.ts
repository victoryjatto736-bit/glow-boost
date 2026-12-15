import 'server-only';
import { getSettings } from './settings';
import crypto from 'node:crypto';
import { sql, num } from './db';
import { credit, placeOrder } from './wallet';
import { notifyDeposit } from './notify';

export type PendingOrder = { serviceId: number; link: string; quantity: number; coupon?: string | null };

const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export function newReference(prefix: string) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
}

/** Start a Paystack checkout. Returns the URL to redirect the customer to. */
export async function paystackInit(user: { id: number; email: string }, amount: number, pending?: PendingOrder) {
  const reference = newReference('PS');
  await sql`INSERT INTO payments (user_id, gateway, reference, amount, pending_service_id, pending_link, pending_qty, pending_coupon)
            VALUES (${user.id}, 'paystack', ${reference}, ${amount}, ${pending?.serviceId ?? null}, ${pending?.link ?? null}, ${pending?.quantity ?? null}, ${pending?.coupon ?? null})`;
  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: user.email,
      amount: Math.round(amount * 100), // kobo
      currency: 'NGN',
      reference,
      callback_url: `${SITE()}/dashboard/funds/verify?gateway=paystack`,
      metadata: { user_id: user.id },
    }),
  });
  const data = await res.json();
  if (!data.status) throw new Error(data.message || 'Could not start Paystack payment');
  return data.data.authorization_url as string;
}

export async function paystackVerify(reference: string) {
  const res = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
    cache: 'no-store',
  });
  const data = await res.json();
  if (!data.status || data.data?.status !== 'success' || data.data?.currency !== 'NGN') return false;
  return completePayment(reference, data.data.amount / 100, String(data.data.id));
}

export function paystackSignatureOk(raw: string, signature: string | null) {
  if (!signature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const hash = crypto.createHmac('sha512', process.env.PAYSTACK_SECRET_KEY).update(raw).digest('hex');
  return hash.length === signature.length && crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(signature));
}

/** Start a Flutterwave checkout. */
export async function flutterwaveInit(user: { id: number; email: string; name: string }, amount: number, pending?: PendingOrder) {
  const reference = newReference('FW');
  await sql`INSERT INTO payments (user_id, gateway, reference, amount, pending_service_id, pending_link, pending_qty, pending_coupon)
            VALUES (${user.id}, 'flutterwave', ${reference}, ${amount}, ${pending?.serviceId ?? null}, ${pending?.link ?? null}, ${pending?.quantity ?? null}, ${pending?.coupon ?? null})`;
  const res = await fetch('https://api.flutterwave.com/v3/payments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tx_ref: reference,
      amount,
      currency: 'NGN',
      redirect_url: `${SITE()}/dashboard/funds/verify?gateway=flutterwave`,
      customer: { email: user.email, name: user.name },
      meta: { user_id: user.id },
      customizations: { title: process.env.NEXT_PUBLIC_SITE_NAME || 'GlowBoost', description: 'Wallet top-up' },
    }),
  });
  const data = await res.json();
  if (data.status !== 'success') throw new Error(data.message || 'Could not start Flutterwave payment');
  return data.data.link as string;
}

export async function flutterwaveVerify(transactionId: string, expectedRef?: string) {
  const res = await fetch(`https://api.flutterwave.com/v3/transactions/${encodeURIComponent(transactionId)}/verify`, {
    headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}` },
    cache: 'no-store',
  });
  const data = await res.json();
  const d = data.data;
  if (data.status !== 'success' || d?.status !== 'successful' || d?.currency !== 'NGN') return false;
  if (expectedRef && d.tx_ref !== expectedRef) return false;
  return completePayment(d.tx_ref, Number(d.amount), String(d.id));
}

/**
 * Credit the wallet exactly once. The UPDATE ... WHERE status='pending' makes
 * webhook + redirect racing each other safe: only one of them wins.
 */
/** Give the person who invited this customer a % of their top-up (once per payment). */
async function payReferralBonus(userId: number, amount: number, reference: string) {
  const s = await getSettings();
  if (!(s.referral_percent > 0)) return;
  const u = (await sql`SELECT username, referred_by FROM users WHERE id = ${userId}`)[0];
  if (!u?.referred_by) return;
  const bonus = Math.round(amount * s.referral_percent) / 100;
  if (bonus < 0.01) return;
  const ref = `ref:${reference}`;
  const done = await sql`SELECT 1 FROM transactions WHERE reference = ${ref} LIMIT 1`;
  if (done[0]) return;
  await credit(u.referred_by, bonus, 'referral', `Referral bonus · @${u.username} topped up`, ref);
}

export async function completePayment(reference: string, paidAmount: number, gatewayRef: string) {
  const p = (await sql`SELECT * FROM payments WHERE reference = ${reference}`)[0];
  if (!p) return false;
  if (p.status === 'success') return true;
  if (paidAmount + 0.001 < num(p.amount)) {
    await sql`UPDATE payments SET status = 'failed', gateway_ref = ${gatewayRef} WHERE id = ${p.id} AND status = 'pending'`;
    return false;
  }
  const won = await sql`
    UPDATE payments SET status = 'success', paid_at = now(), gateway_ref = ${gatewayRef}
    WHERE id = ${p.id} AND status = 'pending' RETURNING id`;
  if (!won[0]) return true;
  const gw = p.gateway === 'paystack' ? 'Paystack' : 'Flutterwave';
  await credit(p.user_id, num(p.amount), 'deposit', `Wallet top-up · ${gw}`, reference);
  await payReferralBonus(p.user_id, num(p.amount), reference).catch(() => {});
  await notifyDeposit(p.user_id, num(p.amount)).catch(() => {});

  // Checkout payment: place the order now. This branch runs once, for the request that won the update above.
  if (p.pending_service_id && p.pending_link && p.pending_qty) {
    let r = await placeOrder(p.user_id, p.pending_service_id, p.pending_link, p.pending_qty, 'web', p.pending_coupon);
    // If the coupon ran out meanwhile, still place the order at full price (the money is already in the wallet).
    if (!r.ok && p.pending_coupon) r = await placeOrder(p.user_id, p.pending_service_id, p.pending_link, p.pending_qty);
    if (r.ok) await sql`UPDATE payments SET pending_order_id = ${r.orderId} WHERE id = ${p.id}`;
    else await sql`UPDATE payments SET pending_error = ${r.error} WHERE id = ${p.id}`;
  }
  return true;
}

/* ───────────── Payment recovery ─────────────
   A payment can be stuck "pending" when the customer closed the page before being
   redirected back, or the webhook was delayed. These helpers ask Paystack/Flutterwave
   directly and credit the wallet if the money was actually received. completePayment()
   is idempotent, so checking the same payment many times never credits twice. */

export async function flutterwaveVerifyByRef(txRef: string) {
  const res = await fetch(`https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(txRef)}`, {
    headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}` },
    cache: 'no-store',
  });
  const data = await res.json();
  const d = data.data;
  if (data.status !== 'success' || d?.status !== 'successful' || d?.currency !== 'NGN' || d?.tx_ref !== txRef) return false;
  return completePayment(txRef, Number(d.amount), String(d.id));
}

export type RecheckResult = 'success' | 'pending' | 'failed' | 'not_found';

/** Ask the gateway about one payment. Skips if it was checked in the last 20 seconds (unless force). */
export async function recheckPayment(reference: string, force = false): Promise<RecheckResult> {
  const p = (await sql`SELECT * FROM payments WHERE reference = ${reference}`)[0];
  if (!p) return 'not_found';
  if (p.status === 'success') return 'success';
  if (p.status === 'failed') return 'failed';
  if (!force && p.last_checked_at && Date.now() - new Date(p.last_checked_at).getTime() < 20_000) return 'pending';
  await sql`UPDATE payments SET last_checked_at = now(), check_count = check_count + 1 WHERE id = ${p.id}`;
  try {
    if (p.gateway === 'paystack') await paystackVerify(reference);
    else await flutterwaveVerifyByRef(reference);
  } catch {
    /* gateway unreachable — stays pending, try again later */
  }
  const after = (await sql`SELECT status FROM payments WHERE id = ${p.id}`)[0];
  return after.status === 'success' ? 'success' : after.status === 'failed' ? 'failed' : 'pending';
}

/** Re-check recent pending payments (all users, or one user). Returns how many got credited. */
export async function recheckPendingPayments(opts: { userId?: number; days?: number; limit?: number } = {}) {
  const days = opts.days ?? 3;
  const limit = opts.limit ?? 50;
  const rows = opts.userId
    ? await sql`SELECT reference FROM payments WHERE user_id = ${opts.userId} AND status = 'pending'
                AND created_at > now() - make_interval(days => ${days}) ORDER BY id DESC LIMIT ${limit}`
    : await sql`SELECT reference FROM payments WHERE status = 'pending'
                AND created_at > now() - make_interval(days => ${days}) ORDER BY id DESC LIMIT ${limit}`;
  let credited = 0;
  for (const r of rows) if ((await recheckPayment(r.reference)) === 'success') credited++;
  return { checked: rows.length, credited };
}

/**
 * Customer enters a reference from their receipt: our reference (PS_… / FW_…)
 * or a numeric Flutterwave transaction ID. Only payments that belong to this user are touched.
 */
export async function recoverPaymentForUser(userId: number, input: string): Promise<{ result: RecheckResult; amount?: number }> {
  const ref = input.trim();
  if (!ref) return { result: 'not_found' };
  let p = (await sql`SELECT * FROM payments WHERE user_id = ${userId} AND (reference = ${ref} OR gateway_ref = ${ref})`)[0];

  if (!p && /^\d{5,}$/.test(ref) && process.env.FLUTTERWAVE_SECRET_KEY) {
    // Flutterwave transaction ID: look it up to find which of our payments it belongs to.
    try {
      const res = await fetch(`https://api.flutterwave.com/v3/transactions/${ref}/verify`, {
        headers: { Authorization: `Bearer ${process.env.FLUTTERWAVE_SECRET_KEY}` }, cache: 'no-store',
      });
      const data = await res.json();
      const txRef = data?.data?.tx_ref;
      if (txRef) p = (await sql`SELECT * FROM payments WHERE user_id = ${userId} AND reference = ${txRef}`)[0];
    } catch { /* ignore */ }
  }
  if (!p) return { result: 'not_found' };
  const result = await recheckPayment(p.reference, true);
  return { result, amount: num(p.amount) };
}
