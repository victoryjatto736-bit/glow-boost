import { NextResponse } from 'next/server';
import { sql, num } from '@/lib/db';
import { placeOrder } from '@/lib/wallet';
import { provider } from '@/lib/provider';
import { STATUS_LABEL } from '@/lib/format';

export const dynamic = 'force-dynamic';

// Reseller API in the standard SMM panel format (POST form fields or JSON).
async function readParams(req: Request): Promise<Record<string, string>> {
  const type = req.headers.get('content-type') || '';
  if (type.includes('application/json')) {
    const j = await req.json().catch(() => ({}));
    return Object.fromEntries(Object.entries(j).map(([k, v]) => [k, String(v)]));
  }
  const fd = await req.formData().catch(() => null);
  const out: Record<string, string> = {};
  fd?.forEach((v, k) => { out[k] = String(v); });
  return out;
}

const err = (error: string, status = 200) => NextResponse.json({ error }, { status });

function orderStatus(o: any) {
  return {
    charge: num(o.charge).toFixed(2),
    start_count: o.start_count != null ? String(o.start_count) : '0',
    status: STATUS_LABEL[o.status] === 'Failed' ? 'Canceled' : STATUS_LABEL[o.status] || 'Pending',
    remains: o.remains != null ? String(o.remains) : String(o.quantity),
    currency: 'NGN',
  };
}

export async function POST(req: Request) {
  const p = await readParams(req);
  if (!p.key) return err('Missing API key', 401);
  const user = (await sql`SELECT id, balance, status FROM users WHERE api_key = ${p.key}`)[0];
  if (!user) return err('Invalid API key', 401);
  if (user.status !== 'active') return err('Account suspended', 403);

  switch (p.action) {
    case 'services': {
      const rows = await sql`SELECT id, name, type, category, price, min_qty, max_qty, refill, cancel
                             FROM services WHERE enabled = true AND price > 0 ORDER BY sort, category, id`;
      return NextResponse.json(rows.map((s) => ({
        service: s.id, name: s.name, type: s.type, category: s.category, rate: num(s.price).toFixed(2),
        min: String(s.min_qty), max: String(s.max_qty), refill: s.refill, cancel: s.cancel,
      })));
    }
    case 'add': {
      const r = await placeOrder(user.id, Number(p.service), p.link || '', Number(p.quantity), 'api');
      return r.ok ? NextResponse.json({ order: r.orderId }) : err(r.error);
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
        return NextResponse.json(out);
      }
      const o = (await sql`SELECT * FROM orders WHERE user_id = ${user.id} AND id = ${Number(p.order)}`)[0];
      return o ? NextResponse.json(orderStatus(o)) : err('Incorrect order ID');
    }
    case 'refill': {
      const o = (await sql`SELECT o.id, o.provider_order_id, s.refill FROM orders o JOIN services s ON s.id = o.service_id
                           WHERE o.user_id = ${user.id} AND o.id = ${Number(p.order)} AND o.status = 'completed'`)[0];
      if (!o || !o.refill || !o.provider_order_id) return err('Refill not available for this order');
      try {
        const r = await provider.refill(o.provider_order_id);
        const row = await sql`INSERT INTO refills (order_id, provider_refill_id) VALUES (${o.id}, ${String(r.refill)}) RETURNING id`;
        return NextResponse.json({ refill: String(row[0].id) });
      } catch {
        return err('Refill could not be requested right now');
      }
    }
    case 'balance':
      return NextResponse.json({ balance: num(user.balance).toFixed(2), currency: 'NGN' });
    default:
      return err('Incorrect action');
  }
}

export async function GET() {
  return err('Use POST', 405);
}
