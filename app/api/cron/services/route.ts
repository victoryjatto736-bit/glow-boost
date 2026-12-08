import { NextResponse } from 'next/server';
import { syncProviderServices } from '@/lib/sync';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

// Daily (Vercel Cron) or manual: re-syncs the provider's service list, refreshes costs,
// verifies every provider service is on the site, and hides services the provider removed.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const url = new URL(req.url);
  const auth = req.headers.get('authorization');
  if (!secret || (auth !== `Bearer ${secret}` && url.searchParams.get('secret') !== secret)) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  try {
    const report = await syncProviderServices();
    return NextResponse.json({ ok: true, report });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message }, { status: 500 });
  }
}
