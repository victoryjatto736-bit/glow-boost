import { NextResponse } from 'next/server';
import { syncOrders, retryQueuedOrders } from '@/lib/wallet';
import { recheckPendingPayments } from '@/lib/payments';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Called by Vercel Cron (or any external cron, e.g. cron-job.org) with
// Authorization: Bearer <CRON_SECRET>  or  ?secret=<CRON_SECRET>
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const url = new URL(req.url);
  const auth = req.headers.get('authorization');
  if (!secret || (auth !== `Bearer ${secret}` && url.searchParams.get('secret') !== secret)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  try {
    const resent = await retryQueuedOrders(undefined, 50).catch(() => 0);
    const updated = await syncOrders(undefined, 300).catch(() => 0);
    const payments = await recheckPendingPayments({ days: 3, limit: 100 });
    return NextResponse.json({ ok: true, resent, updated, payments });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message }, { status: 500 });
  }
}
