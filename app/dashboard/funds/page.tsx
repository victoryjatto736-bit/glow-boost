import { requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { sql } from '@/lib/db';
import { naira, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import AddFundsForm from './AddFundsForm';

export const metadata = { title: 'Add funds' };

export default async function FundsPage() {
  const [user, s] = await Promise.all([requireUser(), getSettings()]);
  const payments = await sql`SELECT * FROM payments WHERE user_id = ${user.id} ORDER BY id DESC LIMIT 10`;
  const gateways = [
    s.paystack_enabled && { id: 'paystack', name: 'Paystack', note: 'Card, bank transfer, USSD' },
    s.flutterwave_enabled && { id: 'flutterwave', name: 'Flutterwave', note: 'Card, bank transfer, USSD' },
  ].filter(Boolean) as { id: string; name: string; note: string }[];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Add funds</h1>
        <p className="mt-1 text-muted">Your wallet is credited automatically once the payment is confirmed.</p>
      </div>
      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <AddFundsForm gateways={gateways} minDeposit={s.min_deposit} />
        <aside className="flex flex-col gap-4">
          <div className="rounded-3xl bg-ink p-6 text-white">
            <span className="text-sm font-semibold text-mist">Current balance</span>
            <p className="mt-1 font-display text-4xl font-extrabold tracking-tight">{naira(user.balance)}</p>
          </div>
          <section className="card overflow-hidden">
            <h2 className="px-6 pt-5 text-lg font-bold">Recent payments</h2>
            {payments.length === 0 ? (
              <p className="px-6 pb-6 pt-2 text-sm text-muted">No payments yet.</p>
            ) : (
              <ul className="mt-3">
                {payments.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 border-t border-line px-6 py-3">
                    <span className="flex min-w-0 flex-col">
                      <span className="font-bold">{naira(p.amount)}</span>
                      <span className="truncate text-xs text-sub">{p.gateway === 'paystack' ? 'Paystack' : 'Flutterwave'} · {dateTime(p.created_at)}</span>
                    </span>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
