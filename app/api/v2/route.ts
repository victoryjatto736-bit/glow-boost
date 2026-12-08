import { NextResponse } from 'next/server';
import { sql, num } from '@/lib/db';
import { placeOrder } from '@/lib/wallet';
import { provider } from '@/lib/provider';
import { STATUS_LABEL } from '@/lib/format';

export const dynamic = 'force-dynamic';

// Reseller API in the standard SMM panel format.
// Accepts POST (form fields or JSON) and GET (query string), so it works with any panel script,
// Postman, or a plain browser link for testing.
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: CORS });
const err = (error: string, status = 200) => json({ error }, status);

async function readParams(req: Request): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  new URL(req.url).searchParams.forEach((v, k) => { out[k] = v; });
  if (req.method === 'POST') {
    const type = req.headers.get('content-type') || '';
    if (type.includes('application/json')) {
      const j = await req.json().catch(() => ({}));
      for (const [k, v] of Object.entries(j || {})) out[k] = String(v);
    } else {
      const fd = await req.formData().catch(() => null);
      fd?.forEach((v, k) => { out[k] = String(v); });
    }
  }
  if (!out.key && out.api_key) out.key = out.api_key;
  for (const k of Object.keys(out)) out[k] = out[k].trim();
  return out;
}

function orderStatus(o: any) {
  return {
    charge: num(o.charge).toFixed(2),
    start_count: o.start_count != null ? String(o.start_count) : '0',
    status: STATUS_LABEL[o.status] === 'Failed' ? 'Canceled' : STATUS_LABEL[o.status] || 'Pending',
    remains: o.remains != null ? String(o.remains) : String(o.quantity),
    currency: 'NGN',
  };
}

async function handle(req: Request) {
  const p = await readParams(req);
  if (!p.key && !p.action) {
    return json({ message: 'ElmaBoost API v2. Send key and action. Actions: services, add, status, refill, balance.' });
  }
  if (!p.key) return err('Missing API key', 401);
  const user = (await sql`SELECT id, balance, status FROM users WHERE api_key = ${p.key}`)[0];
  if (!user) return err('Invalid API key', 401);
  if (user.status !== 'active') return err('Account suspended', 403);

  switch (p.action) {
    case 'services': {
      const rows = await sql`SELECT id, name, type, platform, category, description, price, min_qty, max_qty, refill, cancel
                             FROM services WHERE enabled = true AND price > 0 ORDER BY sort, category, id`;
      return json(rows.map((s) => ({
        service: s.id, name: s.name, type: s.type || 'Default', platform: s.platform, category: s.category,
        rate: num(s.price).toFixed(2), min: String(s.min_qty), max: String(s.max_qty),
        refill: s.refill, cancel: s.cancel, description: s.description || '',
      })));
    }
    case 'add': {
      if (!p.service) return err('Missing service ID');
      if (!p.link) return err('Missing link');
      if (!p.quantity) return err('Missing quantity');
      const r = await placeOrder(user.id, Number(p.service), p.link, Number(p.quantity), 'api');
      return r.ok ? json({ order: r.orderId }) : err(r.error);
    }
    case 'status': {
      if (p.orders) {
        const ids = p.orders.split(',').map((x) => Number(x.trim())).filter(Boolean).slice(0, 100);
        const rows = await sql`SELECT * FROM orders WHERE user_id = ${user.id} AND id = ANY(${ids})`;
        const out: Record<string, unknown> = {};
        ids.forEach((id) => {
          const o = rows.find((r) => r.id === id);
          out[id] = o ? orderStatus(o) : { error: 'Incorrect order ID' };
        });
        return json(out);
      }
      if (!p.order) return err('Missing order ID');
      const o = (await sql`SELECT * FROM orders WHERE user_id = ${user.id} AND id = ${Number(p.order)}`)[0];
      return o ? json(orderStatus(o)) : err('Incorrect order ID');
    }
    case 'refill': {
      if (!p.order) return err('Missing order ID');
      const o = (await sql`SELECT o.id, o.provider_order_id, s.refill FROM orders o JOIN services s ON s.id = o.service_id
                           WHERE o.user_id = ${user.id} AND o.id = ${Number(p.order)} AND o.status = 'completed'`)[0];
      if (!o || !o.refill || !o.provider_order_id) return err('Refill not available for this order');
      const recent = await sql`SELECT 1 FROM refills WHERE order_id = ${o.id} AND created_at > now() - interval '24 hours'`;
      if (recent[0]) return err('You can request a refill once every 24 hours per order');
      try {
        const r = await provider.refill(o.provider_order_id);
        const row = await sql`INSERT INTO refills (order_id, provider_refill_id) VALUES (${o.id}, ${String(r.refill)}) RETURNING id`;
        return json({ refill: String(row[0].id) });
      } catch {
        return err('Refill could not be requested right now');
      }
    }
    case 'balance':
      return json({ balance: num(user.balance).toFixed(2), currency: 'NGN' });
    default:
      return err(p.action ? `Incorrect action "${p.action}". Use services, add, status, refill or balance.` : 'Missing action');
  }
}

export const POST = handle;
export const GET = handle;
export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}
