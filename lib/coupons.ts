import 'server-only';
import { sql, num } from './db';

export type CouponResult =
  | { ok: true; code: string; percent: number; discount: number }
  | { ok: false; error: string };

export const cleanCode = (c: string) => c.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);

/** Check a coupon for this customer and order amount, and work out the discount. Doesn't use it up. */
export async function evaluateCoupon(rawCode: string, userId: number, subtotal: number): Promise<CouponResult> {
  const code = cleanCode(rawCode);
  if (!code) return { ok: false, error: 'Enter a coupon code.' };
  const c = (await sql`SELECT * FROM coupons WHERE code = ${code}`)[0];
  if (!c || !c.active) return { ok: false, error: 'That coupon code isn’t valid.' };
  if (c.expires_at && new Date(c.expires_at).getTime() < Date.now()) return { ok: false, error: 'That coupon has expired.' };
  if (c.max_uses != null && c.used_count >= c.max_uses) return { ok: false, error: 'That coupon has been fully used.' };
  if (subtotal < num(c.min_order)) return { ok: false, error: `This coupon works on orders of ₦${num(c.min_order).toLocaleString()} or more.` };
  if (c.once_per_user) {
    const used = await sql`SELECT 1 FROM coupon_redemptions WHERE code = ${code} AND user_id = ${userId} LIMIT 1`;
    if (used[0]) return { ok: false, error: 'You’ve already used this coupon.' };
  }
  const percent = num(c.percent);
  const discount = Math.min(subtotal - 0.01, Math.round(subtotal * percent) / 100);
  return { ok: true, code, percent, discount: Math.max(0, discount) };
}

/** Use up one coupon for an order. Returns false if it just ran out. */
export async function redeemCoupon(code: string, userId: number, orderId: number, discount: number) {
  const r = await sql`UPDATE coupons SET used_count = used_count + 1
                      WHERE code = ${code} AND active AND (max_uses IS NULL OR used_count < max_uses) RETURNING code`;
  if (!r[0]) return false;
  await sql`INSERT INTO coupon_redemptions (code, user_id, order_id, discount) VALUES (${code}, ${userId}, ${orderId}, ${discount})`;
  return true;
}

/** Give the coupon back if the order never went ahead (fully refunded). */
export async function releaseCoupon(orderId: number) {
  const r = await sql`DELETE FROM coupon_redemptions WHERE order_id = ${orderId} RETURNING code`;
  for (const row of r) await sql`UPDATE coupons SET used_count = GREATEST(used_count - 1, 0) WHERE code = ${row.code}`;
}
