import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { flutterwaveVerify } from '@/lib/payments';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const expected = process.env.FLUTTERWAVE_SECRET_HASH || '';
  const got = req.headers.get('verif-hash') || '';
  if (!expected || got.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(got), Buffer.from(expected))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const event = await req.json();
  const d = event.data || {};
  if ((event.event === 'charge.completed' || event['event.type']) && d.id && d.status === 'successful') {
    await flutterwaveVerify(String(d.id), d.tx_ref).catch(() => false);
  }
  return NextResponse.json({ ok: true });
}
