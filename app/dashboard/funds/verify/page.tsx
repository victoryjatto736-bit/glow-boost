import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { paystackVerify, flutterwaveVerify, recheckPayment } from '@/lib/payments';
import { naira } from '@/lib/format';
import Icon from '@/components/Icon';

export const metadata = { title: 'Payment' };

export default async function VerifyPage({ searchParams }: {
  searchParams: { gateway?: string; reference?: string; trxref?: string; tx_ref?: string; transaction_id?: string; status?: string };
}) {
  const user = await requireUser();
  const ref = searchParams.reference || searchParams.trxref || searchParams.tx_ref || '';
  const find = async () => (ref ? (await sql`SELECT * FROM payments WHERE reference = ${ref} AND user_id = ${user.id}`)[0] : null);
  let payment = await find();

  let ok = false;
  if (payment) {
    try {
      if (payment.status === 'success') ok = true;
      else if (payment.gateway === 'paystack') ok = await paystackVerify(ref);
      else if (payment.gateway === 'flutterwave' && searchParams.transaction_id && searchParams.status !== 'cancelled') {
        ok = await flutterwaveVerify(searchParams.transaction_id, ref);
      } else if (payment.gateway === 'flutterwave' && searchParams.status !== 'cancelled') {
        ok = (await recheckPayment(ref, true)) === 'success';
      }
    } catch {
      ok = false;
    }
    payment = await find(); // re-read: the checkout order may have just been placed
  }

  const orderId: number | null = payment?.pending_order_id ?? null;
  const orderError: string | null = payment?.pending_error ?? null;
  const wasCheckout = !!payment?.pending_service_id;

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-10 text-center">
      <span className={`flex h-20 w-20 items-center justify-center rounded-full ${ok ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-petal text-rose-deep'}`}>
        <Icon name={ok ? 'check' : 'clock'} size={36} />
      </span>
      <h1 className="page-title">
        {!ok ? 'Payment not confirmed yet' : orderId ? 'Paid — your order is in!' : 'Payment successful'}
      </h1>
      <p className="text-muted">
        {!ok
          ? 'If you completed the payment, it will show in your wallet within a few minutes — we keep checking automatically. If you canceled it, no money was taken.'
          : orderId
            ? `${naira(payment?.amount)} was added to your wallet and order #${orderId} has been placed.`
            : orderError
              ? `${naira(payment?.amount)} was added to your wallet, but the order couldn’t be placed: ${orderError} Your money is safe in your wallet.`
              : wasCheckout
                ? `${naira(payment?.amount)} was added to your wallet. Your order is being placed — check My orders in a moment.`
                : `${naira(payment?.amount)} has been added to your wallet.`}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {ok && orderId ? <Link href={`/dashboard/orders/${orderId}`} className="btn-primary">Track my order</Link>
          : ok ? <Link href="/dashboard/new-order" className="btn-primary">Place an order</Link>
          : <>
              <Link href={`/dashboard/funds/verify?reference=${encodeURIComponent(ref)}`} className="btn-primary">Check again</Link>
              <Link href="/dashboard/funds" className="btn-ghost">Payment recovery</Link>
            </>}
        <Link href="/dashboard/transactions" className="btn-ghost">View transactions</Link>
      </div>
    </div>
  );
}
