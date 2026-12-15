import 'server-only';
import { sql, num } from './db';
import { sendEmail, layout, esc, SITE, emailReady } from './email';
import { naira } from './format';

async function recipient(userId: number) {
  const u = (await sql`SELECT name, email, email_notifications FROM users WHERE id = ${userId}`)[0];
  return u && u.email_notifications ? u : null;
}

/** Email the customer when an order finishes (completed, partial or canceled). */
export async function notifyOrderFinished(orderId: number) {
  if (!emailReady()) return;
  const o = (await sql`SELECT id, user_id, service_name, quantity, remains, charge, refunded, status FROM orders WHERE id = ${orderId}`)[0];
  if (!o) return;
  const u = await recipient(o.user_id);
  if (!u) return;
  const first = esc(String(u.name).split(' ')[0]);
  const link = { href: `${SITE}/dashboard/orders/${o.id}`, label: 'View order' };
  const svc = esc(o.service_name);
  if (o.status === 'completed') {
    await sendEmail(u.email, `Order #${o.id} is complete ✅`, layout(`Your order is complete, ${first}! ✅`,
      `<p>All <strong>${Number(o.quantity).toLocaleString()}</strong> of <strong>${svc}</strong> have been delivered.</p><p>Thanks for boosting with ElmaBoost 💖</p>`, link));
  } else if (o.status === 'partial') {
    await sendEmail(u.email, `Order #${o.id} was partly delivered`, layout(`Order #${o.id} was partly delivered`,
      `<p>Your <strong>${svc}</strong> order was partly delivered. The undelivered part — <strong>${naira(num(o.refunded))}</strong> — has been added back to your wallet.</p>`, link));
  } else if (o.status === 'canceled') {
    await sendEmail(u.email, `Order #${o.id} was canceled — refunded`, layout(`Order #${o.id} was canceled`,
      `<p>Your <strong>${svc}</strong> order couldn’t be delivered, so <strong>${naira(num(o.refunded) || num(o.charge))}</strong> has been refunded to your wallet. You can place it again anytime.</p>`, link));
  }
}

/** Email the customer when a wallet top-up lands. */
export async function notifyDeposit(userId: number, amount: number) {
  if (!emailReady()) return;
  const u = await recipient(userId);
  if (!u) return;
  const bal = (await sql`SELECT balance FROM users WHERE id = ${userId}`)[0];
  await sendEmail(u.email, `Payment received — ${naira(amount)} added`, layout('Payment received 💸',
    `<p>Hi ${esc(String(u.name).split(' ')[0])}, we’ve added <strong>${naira(amount)}</strong> to your wallet.</p><p>New balance: <strong>${naira(num(bal?.balance))}</strong></p>`,
    { href: `${SITE}/dashboard/new-order`, label: 'Place an order' }));
}
