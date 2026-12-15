import 'server-only';
import { sql, num } from './db';
import { provider, mapStatus } from './provider';

type TxType = 'deposit' | 'order' | 'refund' | 'admin_credit' | 'admin_debit';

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
  userId: number, serviceId: number, link: string, quantity: number, source: 'web' | 'api' = 'web',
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

  const charge = Math.round(((num(svc.price) * quantity) / 1000) * 100) / 100;
  const cost = (num(svc.rate) * quantity) / 1000;
  if (charge <= 0) return { ok: false, error: 'This service has no price yet.' };

  const created = await sql`
    INSERT INTO orders (user_id, service_id, service_name, link, quantity, charge, cost, status, source)
    VALUES (${userId}, ${svc.id}, ${svc.name}, ${cleanLink}, ${quantity}, ${charge}, ${cost}, 'pending', ${source})
    RETURNING id`;
  const orderId: number = created[0].id;

  const bal = await debit(userId, charge, 'order', `Order #${orderId} · ${svc.name}`, `order:${orderId}`, true);
  if (bal === null) {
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
    if (isUncertain(msg)) {
      // We don't know if the provider took the order (bad reply or connection dropped). Don't tell the
      // customer it failed — keep it as received and let the admin confirm it from Admin → Orders.
      await sql`UPDATE orders SET status = 'pending', error = ${'Needs checking: ' + msg}, updated_at = now() WHERE id = ${orderId}`;
      return { ok: true, orderId, charge };
    }
    await sql`UPDATE orders SET status = 'failed', error = ${msg}, refunded = ${charge}, refund_done = true, updated_at = now()
              WHERE id = ${orderId}`;
    await sql`UPDATE users SET total_spent = GREATEST(total_spent - ${charge}, 0) WHERE id = ${userId}`;
    await credit(userId, charge, 'refund', `Refund · order #${orderId} could not be placed`, `order:${orderId}`);
    return { ok: false, error: `${friendlyProviderError(msg)} Your money has been refunded.` };
  }
}

/** The provider may have accepted the order even though we couldn't read its answer. */
function isUncertain(msg: string) {
  const m = msg.toLowerCase();
  return m.includes('invalid response') || m.includes('fetch failed') || m.includes('timeout')
    || m.includes('timed out') || m.includes('network') || m.includes('econnreset') || m.includes('socket');
}

/** Turn the provider's reason into something a customer understands (never mention the provider's balance). */
function friendlyProviderError(msg: string) {
  const m = msg.toLowerCase();
  if (m.includes('active order') && m.includes('link'))
    return 'There is already an order running on this link. Please wait until it finishes, then order again.';
  if (m.includes('link') && (m.includes('invalid') || m.includes('incorrect') || m.includes('private')))
    return 'That link didn’t work. Check it’s the right link and the account is public.';
  if (m.includes('quantity') || m.includes('min') || m.includes('max'))
    return 'That quantity isn’t accepted for this service right now. Try a different amount.';
  return 'The order could not be placed right now. Please try again in a few minutes or message us on WhatsApp.';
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
  }
  return changed;
}
