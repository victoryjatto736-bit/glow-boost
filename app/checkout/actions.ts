'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { sql, num } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { placeOrder } from '@/lib/wallet';
import { paystackInit, flutterwaveInit } from '@/lib/payments';
import { evaluateCoupon } from '@/lib/coupons';
import type { FormState } from '@/components/FormMessage';

const validLink = (l: string) => /^https?:\/\/\S+$/i.test(l) || /^@?[\w.]{2,}$/.test(l);

/**
 * mode = wallet       → charge the wallet and place the order
 * mode = paystack|flutterwave → pay the shortfall (or at least the minimum top-up),
 *                       then the order is placed automatically when payment is confirmed
 */
export async function checkoutAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { error: 'Please log in to complete your order.' };

  const serviceId = Number(fd.get('service'));
  const quantity = Number(fd.get('quantity'));
  const link = String(fd.get('link') || '').trim();
  const mode = String(fd.get('mode'));

  const svc = (await sql`SELECT * FROM services WHERE id = ${serviceId} AND enabled = true`)[0];
  if (!svc) return { error: 'That service is no longer available.' };
  if (!Number.isInteger(quantity) || quantity < svc.min_qty || quantity > svc.max_qty) {
    return { error: `Quantity must be between ${svc.min_qty.toLocaleString()} and ${svc.max_qty.toLocaleString()}.` };
  }
  if (!validLink(link)) return { error: 'Paste a valid profile or post link.' };
  const subtotal = Math.round(((num(svc.price) * quantity) / 1000) * 100) / 100;
  const couponInput = String(fd.get('coupon') || '').trim();
  let charge = subtotal;
  let coupon: string | null = null;
  if (couponInput) {
    const c = await evaluateCoupon(couponInput, user.id, subtotal);
    if (!c.ok) return { error: c.error };
    charge = Math.round((subtotal - c.discount) * 100) / 100;
    coupon = c.code;
  }

  if (mode === 'wallet') {
    const r = await placeOrder(user.id, serviceId, link, quantity, 'web', coupon);
    revalidatePath('/dashboard', 'layout');
    if (!r.ok) return { error: r.error };
    redirect(`/dashboard/orders/${r.orderId}?placed=1`);
  }

  const s = await getSettings();
  const shortfall = Math.max(0, charge - user.balance);
  if (shortfall <= 0) return { error: 'You have enough in your wallet — pay with your wallet balance.' };
  const amount = Math.ceil(Math.max(shortfall, s.min_deposit));
  const pending = { serviceId, link, quantity, coupon };

  let url: string;
  try {
    if (mode === 'paystack' && s.paystack_live) url = await paystackInit(user, amount, pending);
    else if (mode === 'flutterwave' && s.flutterwave_live) url = await flutterwaveInit(user, amount, pending);
    else return { error: 'Choose a payment method.' };
  } catch (e: any) {
    return { error: e?.message || 'Could not start the payment. Please try again.' };
  }
  redirect(url);
}

/** Lets the checkout page show the discount before paying. Doesn't use the coupon up. */
export async function previewCouponAction(code: string, serviceId: number, quantity: number):
  Promise<{ ok: true; code: string; percent: number; discount: number } | { ok: false; error: string }> {
  const user = await getUser();
  if (!user) return { ok: false, error: 'Log in first to use a coupon.' };
  const svc = (await sql`SELECT price FROM services WHERE id = ${serviceId} AND enabled = true`)[0];
  if (!svc || !(quantity > 0)) return { ok: false, error: 'Choose a service and quantity first.' };
  const subtotal = Math.round(((num(svc.price) * quantity) / 1000) * 100) / 100;
  return evaluateCoupon(code, user.id, subtotal);
}
