import 'server-only';
import crypto from 'node:crypto';
import { sql, num } from './db';
import { credit, placeOrder } from './wallet';

export type PendingOrder = { serviceId: number; link: string; quantity: number };

const SITE = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export function newReference(prefix: string) {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
}

/** Start a Paystack checkout. Returns the URL to redirect the customer to. */
export async function paystackInit(user: { id: number; email: string }, amount: number, pending?: PendingOrder) {
  const reference = newReference('PS');
  await sql`INSERT INTO payments (user_id, gateway, reference, amount, pending_service_id, pending_link, pending_qty)
            VALUES (${user.id}, 'paystack', ${reference}, ${amount}, ${pending?.serviceId ?? null}, ${pending?.link ?? null}, ${pending?.quantity ?? null})`;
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
  await sql`INSERT INTO payments (user_id, gateway, reference, amount, pending_service_id, pending_link, pending_qty)
            VALUES (${user.id}, 'flutterwave', ${reference}, ${amount}, ${pending?.serviceId ?? null}, ${pending?.link ?? null}, ${pending?.quantity ?? null})`;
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

  // Checkout payment: place the order now. This branch runs once, for the request that won the update above.
  if (p.pending_service_id && p.pending_link && p.pending_qty) {
    const r = await placeOrder(p.user_id, p.pending_service_id, p.pending_link, p.pending_qty);
    if (r.ok) await sql`UPDATE payments SET pending_order_id = ${r.orderId} WHERE id = ${p.id}`;
    else await sql`UPDATE payments SET pending_error = ${r.error} WHERE id = ${p.id}`;
  }
  return true;
}
