import { NextResponse } from 'next/server';
import { paystackSignatureOk, paystackVerify } from '@/lib/payments';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const raw = await req.text();
  if (!paystackSignatureOk(raw, req.headers.get('x-paystack-signature'))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const event = JSON.parse(raw);
  if (event.event === 'charge.success' && event.data?.reference) {
    // Re-verify with Paystack's API rather than trusting the payload amount.
    await paystackVerify(String(event.data.reference)).catch(() => false);
  }
  return NextResponse.json({ ok: true });
}
