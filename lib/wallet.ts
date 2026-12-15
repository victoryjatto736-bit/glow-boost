import 'server-only';
import { sql, num } from './db';
import { provider, mapStatus } from './provider';
import { notifyOrderFinished } from './notify';
import { evaluateCoupon, redeemCoupon, releaseCoupon } from './coupons';

type TxType = 'deposit' | 'order' | 'refund' | 'admin_credit' | 'admin_debit' | 'referral';

/** Add money to a wallet and log it. Returns new balance. */
export async function credit(userId: number, amount: number, type: TxType, description: string, reference?: string) {
  const rows = await sql`
    UPDATE users SET balance = balance + ${amount} WHERE id = ${userId} RETURNING balance`;
  if (!rows[0]) throw new Error('User not found');
  const balance = num(rows[0].balance);
  await sql`INSERT INTO transactions (user_id, type, amount, balance_after, description, reference)
            VALUES (${userId}, ${type}, ${amount}, ${balance}, ${description}, ${reference ?? null})`;
  return balance;
}

/** Take money from a wallet only if there is enough. Returns new balance or null if insufficient. */
export async function debit(
  userId: number, amount: number, type: TxType, description: string, reference?: string, countAsSpend = false,
) {
  const rows = countAsSpend
    ? await sql`UPDATE users SET balance = balance - ${amount}, total_spent = total_spent + ${amount}
                WHERE id = ${userId} AND balance >= ${amount} RETURNING balance`
    : await sql`UPDATE users SET balance = balance - ${amount}
                WHERE id = ${userId} AND balance >= ${amount} RETURNING balance`;
  if (!rows[0]) return null;
  const balance = num(rows[0].balance);
  await sql`INSERT INTO transactions (user_id, type, amount, balance_after, description, reference)
            VALUES (${userId}, ${type}, ${-amount}, ${balance}, ${description}, ${reference ?? null})`;
  return balance;
}

export type PlaceOrderResult = { ok: true; orderId: number; charge: number } | { ok: false; error: string };

/** Validate, charge the wallet, send to the provider, and refund automatically if the provider rejects it. */
export async function placeOrder(
  userId: number, serviceId: number, link: string, quantity: number, source: 'web' | 'api' = 'web', coupon?: string | null,
): Promise<PlaceOrderResult> {
  const svc = (await sql`SELECT * FROM services WHERE id = ${serviceId} AND enabled = true`)[0];
  if (!svc) return { ok: false, error: 'That service is not available.' };
  if (!Number.isInteger(quantity) || quantity < svc.min_qty || quantity > svc.max_qty) {
    return { ok: false, error: `Quantity must be between ${svc.min_qty} and ${svc.max_qty}.` };
  }
  const cleanLink = link.trim();
  if (!/^https?:\/\/\S+$/i.test(cleanLink) && !/^@?[\w.]{2,}$/.test(cleanLink)) {
    return { ok: false, error: 'Enter a valid link or username.' };
  }

  const subtotal = Math.round(((num(svc.price) * quantity) / 1000) * 100) / 100;
  const cost = (num(svc.rate) * quantity) / 1000;
  if (subtotal <= 0) return { ok: false, error: 'This service has no price yet.' };

  let discount = 0;
  let couponCode: string | null = null;
  if (coupon && coupon.trim()) {
    const c = await evaluateCoupon(coupon, userId, subtotal);
    if (!c.ok) return { ok: false, error: c.error };
    discount = c.discount;
    couponCode = c.code;
  }
  const charge = Math.round((subtotal - discount) * 100) / 100;

  const created = await sql`
    INSERT INTO orders (user_id, service_id, service_name, link, quantity, charge, cost, status, source, coupon_code, discount)
    VALUES (${userId}, ${svc.id}, ${svc.name}, ${cleanLink}, ${quantity}, ${charge}, ${cost}, 'pending', ${source}, ${couponCode}, ${discount})
    RETURNING id`;
  const orderId: number = created[0].id;
  if (couponCode && !(await redeemCoupon(couponCode, userId, orderId, discount))) {
    await sql`DELETE FROM orders WHERE id = ${orderId}`;
    return { ok: false, error: 'That coupon has just been fully used.' };
  }

  const bal = await debit(userId, charge, 'order', `Order #${orderId} · ${svc.name}`, `order:${orderId}`, true);
  if (bal === null) {
    if (couponCode) await releaseCoupon(orderId);
    await sql`DELETE FROM orders WHERE id = ${orderId}`;
    return { ok: false, error: 'Not enough balance. Please fund your wallet.' };
  }

  if (!svc.provider_service_id) {
    // Manual service: admin processes it from the admin panel.
    return { ok: true, orderId, charge };
  }

  try {
    const res = await provider.add(svc.provider_service_id, cleanLink, quantity);
    await sql`UPDATE orders SET provider_order_id = ${String(res.order)}, status = 'processing', updated_at = now()
              WHERE id = ${orderId}`;
    return { ok: true, orderId, charge };
  } catch (e: any) {
    const msg = String(e?.message || 'Provider error').slice(0, 300);
    const kind = classifyProviderError(msg);
    if (kind === 'customer') {
      // Only problems the customer can fix themselves (bad link, wrong quantity) are refused + refunded.
      await failAndRefund(userId, orderId, charge, msg);
      return { ok: false, error: `${customerMessage(msg)} Your money has been refunded.` };
    }
    // Anything else: the customer just sees their order as Pending. Unclear replies wait for the admin
    // to check; everything else is queued and sent again automatically.
    const note = kind === 'uncertain' ? `Needs checking: ${msg}` : `Queued: ${msg}`;
    await sql`UPDATE orders SET status = 'pending', error = ${note}, updated_at = now() WHERE id = ${orderId}`;
    return { ok: true, orderId, charge };
  }
}

async function failAndRefund(userId: number, orderId: number, charge: number, msg: string) {
  const r = await sql`UPDATE orders SET status = 'failed', error = ${msg}, refunded = ${charge}, refund_done = true, updated_at = now()
            WHERE id = ${orderId} AND refund_done = false RETURNING id`;
  if (!r[0]) return;
  await releaseCoupon(orderId).catch(() => {});
  await sql`UPDATE users SET total_spent = GREATEST(total_spent - ${charge}, 0) WHERE id = ${userId}`;
  await credit(userId, charge, 'refund', `Refund · order #${orderId} could not be placed`, `order:${orderId}`);
}

type ErrKind = 'customer' | 'uncertain' | 'queue';
/** Sort the provider's reason: the customer's mistake, an unreadable reply, or something to retry later. */
function classifyProviderError(msg: string): ErrKind {
  const m = msg.toLowerCase();
  if (m.includes('invalid response') || m.includes('fetch failed') || m.includes('timeout') || m.includes('timed out')
      || m.includes('network') || m.includes('econnreset') || m.includes('socket')) return 'uncertain';
  if (m.includes('active order')) return 'queue';
  if ((m.includes('link') || m.includes('url') || m.includes('username')) &&
      (m.includes('invalid') || m.includes('incorrect') || m.includes('private') || m.includes('wrong') || m.includes('not found'))) return 'customer';
  if (m.includes('quantity') && (m.includes('min') || m.includes('max') || m.includes('less') || m.includes('more'))) return 'customer';
  return 'queue';
}

function customerMessage(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes('quantity')) return 'That quantity isn’t accepted for this service. Try a different amount.';
  return 'That link didn’t work. Check it’s the right link and the account is public.';
}

/** Send queued orders again (e.g. after a busy link frees up or the provider is topped up). */
export async function retryQueuedOrders(userId?: number, limit = 20) {
  const rows = userId
    ? await sql`SELECT o.id, o.user_id, o.link, o.quantity, o.charge, s.provider_service_id FROM orders o JOIN services s ON s.id = o.service_id
                WHERE o.user_id = ${userId} AND o.status = 'pending' AND o.provider_order_id IS NULL AND o.error LIKE 'Queued:%'
                  AND o.updated_at < now() - interval '2 minutes' ORDER BY o.id LIMIT ${limit}`
    : await sql`SELECT o.id, o.user_id, o.link, o.quantity, o.charge, s.provider_service_id FROM orders o JOIN services s ON s.id = o.service_id
                WHERE o.status = 'pending' AND o.provider_order_id IS NULL AND o.error LIKE 'Queued:%'
                  AND o.updated_at < now() - interval '2 minutes' ORDER BY o.id LIMIT ${limit}`;
  let sent = 0;
  for (const o of rows) {
    if (!o.provider_service_id) continue;
    // Claim it first so two page loads can't send the same order twice.
    const claim = await sql`UPDATE orders SET updated_at = now() WHERE id = ${o.id} AND provider_order_id IS NULL
                            AND updated_at < now() - interval '2 minutes' RETURNING id`;
    if (!claim[0]) continue;
    try {
      const res = await provider.add(o.provider_service_id, o.link, o.quantity);
      await sql`UPDATE orders SET provider_order_id = ${String(res.order)}, status = 'processing', error = null, updated_at = now() WHERE id = ${o.id}`;
      sent++;
    } catch (e: any) {
      const msg = String(e?.message || 'Provider error').slice(0, 300);
      const kind = classifyProviderError(msg);
      if (kind === 'customer') await failAndRefund(o.user_id, o.id, num(o.charge), msg);
      else await sql`UPDATE orders SET error = ${(kind === 'uncertain' ? 'Needs checking: ' : 'Queued: ') + msg}, updated_at = now() WHERE id = ${o.id}`;
    }
  }
  return sent;
}

/** Refund an order once (full for canceled, the undelivered part for partial). */
export async function refundOrder(orderId: number, amount: number, reason: string) {
  const rows = await sql`
    UPDATE orders SET refund_done = true, refunded = ${amount}, updated_at = now()
    WHERE id = ${orderId} AND refund_done = false RETURNING user_id`;
  if (!rows[0] || amount <= 0) return false;
  await sql`UPDATE users SET total_spent = GREATEST(total_spent - ${amount}, 0) WHERE id = ${rows[0].user_id}`;
  await credit(rows[0].user_id, amount, 'refund', reason, `order:${orderId}`);
  return true;
}

/** Pull fresh statuses from the provider for open orders (optionally only one user's). */
export async function syncOrders(userId?: number, limit = 100) {
  const open = userId
    ? await sql`SELECT id, provider_order_id, charge, quantity FROM orders
                WHERE user_id = ${userId} AND provider_order_id IS NOT NULL
                AND status IN ('pending','processing','in_progress') ORDER BY id LIMIT ${limit}`
    : await sql`SELECT id, provider_order_id, charge, quantity FROM orders
                WHERE provider_order_id IS NOT NULL AND status IN ('pending','processing','in_progress')
                ORDER BY updated_at LIMIT ${limit}`;
  if (open.length === 0) return 0;

  const statuses = await provider.multiStatus(open.map((o) => o.provider_order_id));
  let changed = 0;
  for (const o of open) {
    const st = statuses[o.provider_order_id];
    if (!st || st.error) continue;
    const status = mapStatus(st.status);
    const remains = st.remains != null ? Math.max(0, Math.round(Number(st.remains))) : null;
    const start = st.start_count != null ? Math.round(Number(st.start_count)) : null;
    await sql`UPDATE orders SET status = ${status}, remains = ${remains}, start_count = ${start}, updated_at = now()
              WHERE id = ${o.id}`;
    changed++;
    if (status === 'canceled') {
      await refundOrder(o.id, num(o.charge), `Refund · order #${o.id} was canceled`);
    } else if (status === 'partial' && remains && remains > 0) {
      const amount = Math.round(((num(o.charge) * remains) / o.quantity) * 100) / 100;
      await refundOrder(o.id, amount, `Partial refund · order #${o.id} (${remains} not delivered)`);
    }
    if (['completed', 'partial', 'canceled'].includes(status)) await notifyOrderFinished(o.id).catch(() => {});
  }
  return changed;
}
