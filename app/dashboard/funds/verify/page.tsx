import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { paystackVerify, flutterwaveVerify } from '@/lib/payments';
import { naira } from '@/lib/format';
import Icon from '@/components/Icon';

export const metadata = { title: 'Payment' };

export default async function VerifyPage({ searchParams }: {
  searchParams: { gateway?: string; reference?: string; trxref?: string; tx_ref?: string; transaction_id?: string; status?: string };
}) {
  const user = await requireUser();
  const ref = searchParams.reference || searchParams.trxref || searchParams.tx_ref || '';
  const payment = ref ? (await sql`SELECT * FROM payments WHERE reference = ${ref} AND user_id = ${user.id}`)[0] : null;

  let ok = false;
  if (payment) {
    try {
      if (payment.status === 'success') ok = true;
      else if (payment.gateway === 'paystack') ok = await paystackVerify(ref);
      else if (payment.gateway === 'flutterwave' && searchParams.transaction_id && searchParams.status !== 'cancelled') {
        ok = await flutterwaveVerify(searchParams.transaction_id, ref);
      }
    } catch {
      ok = false;
    }
  }

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-5 py-10 text-center">
      <span className={`flex h-20 w-20 items-center justify-center rounded-full ${ok ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-petal text-rose-deep'}`}>
        <Icon name={ok ? 'check' : 'clock'} size={36} />
      </span>
      <h1 className="page-title">{ok ? 'Payment successful' : 'Payment not confirmed yet'}</h1>
      <p className="text-muted">
        {ok
          ? `${naira(payment?.amount)} has been added to your wallet.`
          : 'If you completed the payment, it will show in your wallet within a few minutes. If you canceled it, no money was taken.'}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {ok ? <Link href="/dashboard/new-order" className="btn-primary">Place an order</Link>
            : <Link href="/dashboard/funds" className="btn-primary">Back to add funds</Link>}
        <Link href="/dashboard/transactions" className="btn-ghost">View transactions</Link>
      </div>
    </div>
  );
}
