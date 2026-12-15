'use server';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { randomInt } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { sql, num } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { credit, debit, refundOrder, syncOrders, retryQueuedOrders } from '@/lib/wallet';
import { notifyOrderFinished } from '@/lib/notify';
import { provider } from '@/lib/provider';
import { getSettings, setSetting } from '@/lib/settings';
import { detectPlatform } from '@/lib/format';
import { sellPrice } from '@/lib/pricing';
import { syncProviderServices, reportMessage } from '@/lib/sync';
import { recheckPayment, recheckPendingPayments, completePayment } from '@/lib/payments';
import type { FormState } from '@/components/FormMessage';

async function log(adminId: number, action: string, details: string) {
  await sql`INSERT INTO admin_logs (admin_id, action, details) VALUES (${adminId}, ${action}, ${details})`;
}

/* ---------- Provider & services ---------- */

export async function syncServicesAction(_: FormState): Promise<FormState> {
  const admin = await requireAdmin();
  let report;
  try {
    report = await syncProviderServices();
  } catch (e: any) {
    return { error: `Provider error: ${e?.message || 'could not load services'}` };
  }
  const m = reportMessage(report);
  await log(admin.id, 'sync_services', m.text);
  revalidatePath('/admin/services');
  return m.ok ? { message: m.text } : { error: m.text };
}

export async function repriceAllAction(_: FormState): Promise<FormState> {
  const admin = await requireAdmin();
  const s = await getSettings();
  const factor = s.fx_rate * (1 + s.markup_percent / 100);
  const r = await sql`UPDATE services SET price = round(rate * ${factor} + ${s.markup_flat}, 2), updated_at = now()
                      WHERE price_locked = false AND provider_service_id IS NOT NULL RETURNING id`;
  await log(admin.id, 'reprice', `${r.length} services: +₦${s.markup_flat}/1k, ${s.markup_percent}%, fx ${s.fx_rate}`);
  revalidatePath('/admin/services');
  return { message: `Updated prices on ${r.length} services.` };
}

export async function updateServiceAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = Number(fd.get('id'));
  const name = String(fd.get('name') || '').trim();
  const price = Number(fd.get('price'));
  const platform = String(fd.get('platform') || 'Other').trim();
  const category = String(fd.get('category') || 'Other').trim();
  const enabled = fd.get('enabled') === 'on';
  const locked = fd.get('price_locked') === 'on';
  const sort = Number(fd.get('sort')) || 0;
  const description = String(fd.get('description') || '').trim();
  if (!id || !name || !(price >= 0)) return;
  await sql`UPDATE services SET name = ${name}, price = ${price}, platform = ${platform}, category = ${category},
            enabled = ${enabled}, price_locked = ${locked}, sort = ${sort}, description = ${description || null}, updated_at = now()
            WHERE id = ${id}`;
  await log(admin.id, 'update_service', `#${id} price ${price} enabled ${enabled}`);
  revalidatePath('/admin/services');
}

export async function toggleServiceAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get('id'));
  await sql`UPDATE services SET enabled = NOT enabled, updated_at = now() WHERE id = ${id}`;
  revalidatePath('/admin/services');
}

export async function bulkServicesAction(fd: FormData) {
  const admin = await requireAdmin();
  const ids = fd.getAll('ids').map(Number).filter(Boolean);
  const op = String(fd.get('op'));
  if (ids.length === 0) return;
  if (op === 'enable') await sql`UPDATE services SET enabled = true WHERE id = ANY(${ids})`;
  if (op === 'disable') await sql`UPDATE services SET enabled = false WHERE id = ANY(${ids})`;
  await log(admin.id, `bulk_${op}`, `${ids.length} services`);
  revalidatePath('/admin/services');
}

export async function createManualServiceAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const name = String(fd.get('name') || '').trim();
  const platform = String(fd.get('platform') || 'Other').trim();
  const category = String(fd.get('category') || platform).trim();
  const price = Number(fd.get('price'));
  const min = Number(fd.get('min')) || 10;
  const max = Number(fd.get('max')) || 100000;
  if (!name || !(price > 0)) return { error: 'Name and price are required.' };
  await sql`INSERT INTO services (name, platform, category, price, price_locked, min_qty, max_qty, enabled)
            VALUES (${name}, ${platform}, ${category}, ${price}, true, ${min}, ${max}, true)`;
  await log(admin.id, 'create_service', name);
  revalidatePath('/admin/services');
  return { message: `Manual service “${name}” added. Orders for it wait for you in Orders.` };
}

/* ---------- Orders ---------- */

export async function adminOrderAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = Number(fd.get('id'));
  const op = String(fd.get('op'));
  const o = (await sql`SELECT * FROM orders WHERE id = ${id}`)[0];
  if (!o) return;
  if (op === 'complete') {
    await sql`UPDATE orders SET status = 'completed', remains = 0, error = null, updated_at = now() WHERE id = ${id}`;
  } else if (op === 'processing') {
    await sql`UPDATE orders SET status = 'in_progress', error = null, updated_at = now() WHERE id = ${id}`;
  } else if (op === 'cancel_refund') {
    await sql`UPDATE orders SET status = 'canceled', updated_at = now() WHERE id = ${id}`;
    await refundOrder(id, num(o.charge), `Refund · order #${id} canceled by support`);
  } else if (op === 'resend' && !o.provider_order_id) {
    const svc = (await sql`SELECT provider_service_id FROM services WHERE id = ${o.service_id}`)[0];
    if (svc?.provider_service_id) {
      try {
        const r = await provider.add(svc.provider_service_id, o.link, o.quantity);
        await sql`UPDATE orders SET provider_order_id = ${String(r.order)}, status = 'processing', error = null, updated_at = now() WHERE id = ${id}`;
      } catch (e: any) {
        await sql`UPDATE orders SET error = ${String(e?.message || 'Provider error').slice(0, 300)} WHERE id = ${id}`;
      }
    }
  }
  if (op === 'complete' || op === 'cancel_refund') await notifyOrderFinished(id).catch(() => {});
  await log(admin.id, `order_${op}`, `#${id}`);
  revalidatePath('/admin/orders');
}

export async function syncAllOrdersAction(_: FormState): Promise<FormState> {
  await requireAdmin();
  try {
    await retryQueuedOrders(undefined, 50).catch(() => 0);
    const n = await syncOrders(undefined, 200);
    revalidatePath('/admin/orders');
    return { message: `Checked ${n} open orders with the provider.` };
  } catch (e: any) {
    return { error: e?.message || 'Could not reach the provider.' };
  }
}

/* ---------- Users ---------- */

export async function adjustBalanceAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = Number(fd.get('user'));
  const amount = Math.round(Number(fd.get('amount')) * 100) / 100;
  const dir = String(fd.get('dir'));
  const reason = String(fd.get('reason') || '').trim();
  if (!(amount > 0)) return { error: 'Enter an amount greater than zero.' };
  if (reason.length < 3) return { error: 'Add a short reason — it shows in the customer’s transactions.' };
  if (dir === 'add') {
    await credit(userId, amount, 'admin_credit', reason);
  } else {
    const r = await debit(userId, amount, 'admin_debit', reason);
    if (r === null) return { error: 'The customer doesn’t have that much balance.' };
  }
  await log(admin.id, `balance_${dir}`, `user #${userId} ₦${amount} — ${reason}`);
  revalidatePath(`/admin/users/${userId}`);
  return { message: `Balance ${dir === 'add' ? 'added' : 'deducted'}: ₦${amount.toLocaleString('en-NG')}.` };
}

export async function userStatusAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = Number(fd.get('id'));
  const op = String(fd.get('op'));
  if (id === admin.id) return; // can't lock yourself out
  if (op === 'suspend') await sql`UPDATE users SET status = 'suspended' WHERE id = ${id}`;
  if (op === 'activate') await sql`UPDATE users SET status = 'active' WHERE id = ${id}`;
  if (op === 'make_admin') await sql`UPDATE users SET role = 'admin' WHERE id = ${id}`;
  if (op === 'remove_admin') await sql`UPDATE users SET role = 'user' WHERE id = ${id}`;
  await log(admin.id, `user_${op}`, `#${id}`);
  revalidatePath(`/admin/users/${id}`);
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = Number(fd.get('user'));
  if (id === admin.id) return { error: 'Change your own password from Account settings.' };
  let password = String(fd.get('password') || '').trim();
  if (!password) {
    // Easy to read out over WhatsApp: no 0/O or 1/l/I.
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    password = 'Elma' + Array.from({ length: 6 }, () => chars[randomInt(chars.length)]).join('');
  }
  if (password.length < 8) return { error: 'The new password must be at least 8 characters.' };
  const u = (await sql`SELECT email FROM users WHERE id = ${id}`)[0];
  if (!u) return { error: 'Customer not found.' };
  const hash = await bcrypt.hash(password, 11);
  await sql`UPDATE users SET password_hash = ${hash} WHERE id = ${id}`;
  await log(admin.id, 'password_reset', `user #${id}`);
  return { message: `New password for ${u.email}: ${password} — send it to the customer. They can change it in Account after logging in.` };
}

/* ---------- Tickets ---------- */

export async function adminReplyAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = Number(fd.get('ticket'));
  const body = String(fd.get('body') || '').trim();
  const close = fd.get('close') === 'on';
  if (body) await sql`INSERT INTO ticket_messages (ticket_id, user_id, is_admin, body) VALUES (${id}, ${admin.id}, true, ${body})`;
  await sql`UPDATE tickets SET status = ${close ? 'closed' : 'answered'}, updated_at = now() WHERE id = ${id}`;
  revalidatePath(`/admin/tickets/${id}`);
  if (close) redirect('/admin/tickets');
}

/* ---------- Settings ---------- */

export async function saveSettingsAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const text = ['site_name', 'announcement', 'popup_message', 'support_contact', 'provider_url'] as const;
  for (const k of text) await setSetting(k, String(fd.get(k) || '').trim());
  // WhatsApp: store in international format (0913… -> 234913…).
  let wa = String(fd.get('whatsapp') || '').replace(/\D/g, '');
  if (wa.startsWith('0')) wa = '234' + wa.slice(1);
  await setSetting('whatsapp', wa);
  for (const k of ['markup_percent', 'markup_flat', 'fx_rate', 'min_deposit', 'referral_percent', 'provider_alert_below'] as const) {
    const v = Number(fd.get(k));
    if (!(v >= 0)) return { error: `“${k.replace('_', ' ')}” must be a number.` };
    await setSetting(k, String(v));
  }
  await setSetting('paystack_enabled', fd.get('paystack_enabled') === 'on' ? 'true' : 'false');
  await setSetting('flutterwave_enabled', fd.get('flutterwave_enabled') === 'on' ? 'true' : 'false');
  const key = String(fd.get('provider_key') || '').trim();
  if (key) await setSetting('provider_key', key); // blank = keep the saved key
  await log(admin.id, 'settings', 'updated site settings');
  revalidatePath('/', 'layout');
  return { message: 'Settings saved.' };
}

/* ---------- Payment recovery ---------- */

export async function adminRecheckPaymentAction(fd: FormData) {
  const admin = await requireAdmin();
  const ref = String(fd.get('reference') || '');
  const r = await recheckPayment(ref, true);
  await log(admin.id, 'payment_recheck', `${ref} → ${r}`);
  revalidatePath('/admin/payments');
  redirect(`/admin/payments?status=pending&recheck=${r}`);
}

export async function recheckAllPaymentsAction(_: FormState): Promise<FormState> {
  const admin = await requireAdmin();
  const { checked, credited } = await recheckPendingPayments({ days: 7, limit: 100 });
  await log(admin.id, 'payment_recheck_all', `${checked} checked, ${credited} credited`);
  revalidatePath('/admin/payments');
  return { message: checked === 0 ? 'No pending payments from the last 7 days.' : `Checked ${checked} pending payments — ${credited} confirmed and credited.` };
}

/** For a payment you have confirmed yourself (e.g. in the Paystack dashboard). Credits once, places any checkout order. */
export async function adminMarkPaidAction(fd: FormData) {
  const admin = await requireAdmin();
  const ref = String(fd.get('reference') || '');
  const p = (await sql`SELECT * FROM payments WHERE reference = ${ref} AND status = 'pending'`)[0];
  if (p) {
    await completePayment(ref, num(p.amount), `manual-admin-${admin.id}`);
    await log(admin.id, 'payment_mark_paid', `${ref} ₦${num(p.amount)} user #${p.user_id}`);
  }
  revalidatePath('/admin/payments');
  redirect('/admin/payments?status=pending&recheck=manual');
}

/* ---------- Coupons ---------- */
export async function createCouponAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const code = String(fd.get('code') || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 30);
  const percent = Number(fd.get('percent'));
  const minOrder = Number(fd.get('min_order') || 0);
  const maxUsesRaw = String(fd.get('max_uses') || '').trim();
  const maxUses = maxUsesRaw ? Math.floor(Number(maxUsesRaw)) : null;
  const expires = String(fd.get('expires') || '').trim();
  const once = fd.get('once_per_user') === 'on';
  if (code.length < 3) return { error: 'Code must be at least 3 letters or numbers.' };
  if (!(percent > 0 && percent <= 90)) return { error: 'Discount must be between 1 and 90%.' };
  if (!(minOrder >= 0)) return { error: 'Minimum order must be 0 or more.' };
  if (maxUses !== null && !(maxUses > 0)) return { error: 'Max uses must be empty or more than 0.' };
  const exists = await sql`SELECT 1 FROM coupons WHERE code = ${code}`;
  if (exists[0]) return { error: `${code} already exists.` };
  // Expiry date is the end of that day, Lagos time.
  const expiresAt = expires ? new Date(`${expires}T23:59:59+01:00`).toISOString() : null;
  await sql`INSERT INTO coupons (code, percent, min_order, max_uses, once_per_user, expires_at)
            VALUES (${code}, ${percent}, ${minOrder}, ${maxUses}, ${once}, ${expiresAt})`;
  await log(admin.id, 'coupon_create', `${code} ${percent}%`);
  revalidatePath('/admin/coupons');
  return { message: `Coupon ${code} created — ${percent}% off.` };
}

export async function couponToggleAction(fd: FormData) {
  const admin = await requireAdmin();
  const code = String(fd.get('code'));
  const op = String(fd.get('op'));
  if (op === 'delete') await sql`DELETE FROM coupons WHERE code = ${code} AND used_count = 0`;
  else await sql`UPDATE coupons SET active = NOT active WHERE code = ${code}`;
  await log(admin.id, `coupon_${op}`, code);
  revalidatePath('/admin/coupons');
}

/* ---------- Reviews ---------- */
export async function reviewModerateAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = Number(fd.get('id'));
  const op = String(fd.get('op'));
  if (op === 'approve') await sql`UPDATE reviews SET approved = true WHERE id = ${id}`;
  else if (op === 'hide') await sql`UPDATE reviews SET approved = false WHERE id = ${id}`;
  else if (op === 'delete') await sql`DELETE FROM reviews WHERE id = ${id}`;
  await log(admin.id, `review_${op}`, `#${id}`);
  revalidatePath('/admin/reviews');
  revalidatePath('/');
}
