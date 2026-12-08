import { requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { sql } from '@/lib/db';
import { recheckPendingPayments } from '@/lib/payments';
import { naira, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import ActionForm from '@/components/ActionForm';
import SubmitButton from '@/components/SubmitButton';
import Icon from '@/components/Icon';
import AddFundsForm from './AddFundsForm';
import { recheckMyPaymentAction, recoverPaymentAction } from '../actions';

export const metadata = { title: 'Add funds' };

const RECHECK_MSG: Record<string, [boolean, string]> = {
  success: [true, 'Payment confirmed — your wallet has been credited.'],
  pending: [false, 'Not confirmed yet. If you were debited, it usually clears within minutes — we keep checking automatically.'],
  failed: [false, 'That payment was not completed. If you were debited, open a support ticket with the reference.'],
  not_found: [false, 'We couldn’t find that payment on your account.'],
};

export default async function FundsPage({ searchParams }: { searchParams: { recheck?: string } }) {
  const [user, s] = await Promise.all([requireUser(), getSettings()]);

  // Payment recovery: quietly ask the gateway about this customer's recent pending payments.
  const { credited } = await recheckPendingPayments({ userId: user.id, days: 2, limit: 5 }).catch(() => ({ credited: 0 }));
  const fresh = credited > 0 ? (await sql`SELECT balance FROM users WHERE id = ${user.id}`)[0] : null;
  const balance = fresh ? Number(fresh.balance) : user.balance;

  const payments = await sql`SELECT * FROM payments WHERE user_id = ${user.id} ORDER BY id DESC LIMIT 10`;
  const gateways = [
    s.paystack_enabled && { id: 'paystack', name: 'Paystack', note: 'Card, bank transfer, USSD' },
    s.flutterwave_enabled && { id: 'flutterwave', name: 'Flutterwave', note: 'Card, bank transfer, USSD' },
  ].filter(Boolean) as { id: string; name: string; note: string }[];
  const msg = searchParams.recheck ? RECHECK_MSG[searchParams.recheck] : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Add funds</h1>
        <p className="mt-1 text-muted">Your wallet is credited automatically once the payment is confirmed.</p>
      </div>

      {credited > 0 && (
        <p role="status" className="flex items-center gap-3 rounded-2xl bg-[#E7F6EE] px-4 py-3 text-sm font-semibold text-[#1E6B45]">
          <Icon name="check" size={18} />We found {credited === 1 ? 'a delayed payment' : `${credited} delayed payments`} and credited your wallet.
        </p>
      )}
      {msg && (
        <p role="status" className={`rounded-2xl px-4 py-3 text-sm font-semibold ${msg[0] ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-[#FFF2DB] text-[#8A5300]'}`}>{msg[1]}</p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <AddFundsForm gateways={gateways} minDeposit={s.min_deposit} />
        <aside className="flex flex-col gap-4">
          <div className="rounded-3xl bg-ink p-6 text-white">
            <span className="text-sm font-semibold text-mist">Current balance</span>
            <p className="mt-1 font-display text-4xl font-extrabold tracking-tight">{naira(balance)}</p>
          </div>

          <section className="card overflow-hidden">
            <h2 className="px-6 pt-5 text-lg font-bold">Recent payments</h2>
            {payments.length === 0 ? (
              <p className="px-6 pb-6 pt-2 text-sm text-muted">No payments yet.</p>
            ) : (
              <ul className="mt-3">
                {payments.map((p) => (
                  <li key={p.id} className="flex flex-col gap-2 border-t border-line px-6 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 flex-col">
                        <span className="font-bold">{naira(p.amount)}</span>
                        <span className="truncate text-xs text-sub">{p.gateway === 'paystack' ? 'Paystack' : 'Flutterwave'} · {dateTime(p.created_at)}</span>
                      </span>
                      <StatusBadge status={p.status} />
                    </div>
                    {p.status === 'pending' && (
                      <div className="flex items-center justify-between gap-3 rounded-xl bg-blush px-3 py-2">
                        <span className="truncate font-mono text-[11px] text-sub" title="Payment reference">{p.reference}</span>
                        <form action={recheckMyPaymentAction}>
                          <input type="hidden" name="reference" value={p.reference} />
                          <SubmitButton className="btn-ghost px-3 py-1.5 text-xs" pendingText="Checking…">
                            <Icon name="refresh" size={14} />Check again
                          </SubmitButton>
                        </form>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="shield" size={18} className="text-rose" />Paid but not credited?</h2>
            <p className="mb-4 mt-1 text-sm leading-relaxed text-muted">
              Sometimes Paystack or Flutterwave takes a few minutes to confirm. Paste the reference from your receipt or
              debit alert and we’ll check it right now.
            </p>
            <ActionForm action={recoverPaymentAction} className="flex flex-col gap-3">
              <label className="label">
                Payment reference
                <input name="reference" className="input font-mono text-sm" required placeholder="PS_… or FW_… or Flutterwave ID" autoComplete="off" />
              </label>
              <SubmitButton className="btn-dark" pendingText="Checking…">Recover my payment</SubmitButton>
            </ActionForm>
          </section>
        </aside>
      </div>
    </div>
  );
}
