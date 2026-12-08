import Link from 'next/link';
import { query, num } from '@/lib/db';
import { naira, int, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';
import ActionForm from '@/components/ActionForm';
import SubmitButton from '@/components/SubmitButton';
import Icon from '@/components/Icon';
import { adminRecheckPaymentAction, recheckAllPaymentsAction, adminMarkPaidAction } from '../actions';

const RECHECK: Record<string, [boolean, string]> = {
  success: [true, 'Confirmed by the gateway — wallet credited.'],
  pending: [false, 'Still not confirmed by the gateway.'],
  failed: [false, 'The gateway says this payment failed or the amount didn’t match.'],
  not_found: [false, 'Payment not found.'],
  manual: [true, 'Marked as paid and credited to the customer.'],
};

export const metadata = { title: 'Payments' };
const PER = 40;

export default async function AdminPayments({ searchParams }: { searchParams: { status?: string; gateway?: string; q?: string; page?: string; recheck?: string } }) {
  const status = searchParams.status || '';
  const gateway = searchParams.gateway || '';
  const q = (searchParams.q || '').trim();
  const page = Math.max(1, Number(searchParams.page) || 1);
  const where: string[] = ['true'];
  const params: unknown[] = [];
  if (status) { params.push(status); where.push(`p.status = $${params.length}`); }
  if (gateway) { params.push(gateway); where.push(`p.gateway = $${params.length}`); }
  if (q) { params.push(`%${q}%`); where.push(`(p.reference ILIKE $${params.length} OR u.username ILIKE $${params.length} OR u.email ILIKE $${params.length})`); }
  const w = where.join(' AND ');
  const [rows, count, sums] = await Promise.all([
    query(`SELECT p.*, u.username, u.email FROM payments p JOIN users u ON u.id = p.user_id WHERE ${w}
           ORDER BY p.id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`, params),
    query(`SELECT count(*) AS n FROM payments p JOIN users u ON u.id = p.user_id WHERE ${w}`, params),
    query(`SELECT gateway, COALESCE(sum(amount), 0) AS total, count(*) AS n FROM payments WHERE status = 'success' GROUP BY gateway`),
  ]);
  const pending = (await query(`SELECT count(*) AS n, COALESCE(sum(amount), 0) AS total FROM payments WHERE status = 'pending' AND created_at > now() - interval '7 days'`))[0];
  const msg = searchParams.recheck ? RECHECK[searchParams.recheck] : null;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Payments</h1>
        <p className="mt-1 text-muted">Every top-up attempt. Successful ones are credited automatically.</p>
      </div>
      {msg && (
        <p role="status" className={`rounded-2xl px-4 py-3 text-sm font-semibold ${msg[0] ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-[#FFF2DB] text-[#8A5300]'}`}>{msg[1]}</p>
      )}

      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-rose"><Icon name="refresh" /></span>
          <div>
            <h2 className="text-lg font-bold">Payment recovery</h2>
            <p className="text-sm text-muted">
              {num(pending.n) > 0
                ? <>{int(pending.n)} pending payment{num(pending.n) === 1 ? '' : 's'} in the last 7 days ({naira(pending.total)}). Re-check asks Paystack/Flutterwave directly and credits anything that was paid.</>
                : 'No stuck payments. Pending payments are also re-checked automatically when customers open Add funds and by the daily job.'}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/payments?status=pending" className="btn-ghost">View pending</Link>
          <ActionForm action={recheckAllPaymentsAction} className="flex flex-col items-end gap-2">
            <SubmitButton className="btn-primary" pendingText="Checking…"><Icon name="refresh" size={18} />Re-check all pending</SubmitButton>
          </ActionForm>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {['paystack', 'flutterwave'].map((g) => {
          const s = sums.find((x) => x.gateway === g);
          return (
            <div key={g} className="card p-5">
              <span className="text-sm font-semibold text-sub">{g === 'paystack' ? 'Paystack' : 'Flutterwave'} · all time</span>
              <p className="mt-1 font-display text-2xl font-extrabold">{naira(s?.total || 0)}</p>
              <span className="text-xs text-sub">{int(s?.n || 0)} successful payments</span>
            </div>
          );
        })}
      </div>
      <div className="card overflow-hidden">
        <form className="flex flex-wrap gap-3 border-b border-line p-4">
          <input name="q" defaultValue={q} className="input min-w-0 flex-[1_1_220px] py-2.5" placeholder="Reference, username or email" aria-label="Search payments" />
          <select name="status" defaultValue={status} className="input w-auto py-2.5" aria-label="Status">
            <option value="">Any status</option><option value="success">Success</option><option value="pending">Pending</option><option value="failed">Failed</option>
          </select>
          <select name="gateway" defaultValue={gateway} className="input w-auto py-2.5" aria-label="Gateway">
            <option value="">Any gateway</option><option value="paystack">Paystack</option><option value="flutterwave">Flutterwave</option>
          </select>
          <button className="btn-dark py-2.5">Filter</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-sm">
            <thead className="table-head"><tr><th className="th">Date</th><th className="th">Customer</th><th className="th">Gateway</th><th className="th">Reference</th><th className="th">Amount</th><th className="th">Status</th><th className="th">Recovery</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="td text-sub">{dateTime(p.created_at)}</td>
                  <td className="td"><Link href={`/admin/users/${p.user_id}`} className="font-bold">@{p.username}</Link><span className="block text-xs text-sub">{p.email}</span></td>
                  <td className="td">{p.gateway === 'paystack' ? 'Paystack' : 'Flutterwave'}</td>
                  <td className="td font-mono text-xs">{p.reference}</td>
                  <td className="td font-bold">{naira(p.amount)}</td>
                  <td className="td"><StatusBadge status={p.status} />
                    {p.status === 'pending' && num(p.check_count) > 0 && <span className="mt-1 block text-xs text-sub">checked {int(p.check_count)}×</span>}
                    {p.pending_order_id && <Link href={`/admin/orders?q=${p.pending_order_id}`} className="mt-1 block text-xs font-bold">→ order #{p.pending_order_id}</Link>}
                  </td>
                  <td className="td">
                    {p.status === 'pending' ? (
                      <div className="flex flex-col items-start gap-2">
                        <form action={adminRecheckPaymentAction}>
                          <input type="hidden" name="reference" value={p.reference} />
                          <SubmitButton className="btn-ghost px-3 py-1.5 text-xs" pendingText="Checking…"><Icon name="refresh" size={14} />Re-check</SubmitButton>
                        </form>
                        <details className="text-xs">
                          <summary className="cursor-pointer font-bold text-sub">Mark as paid…</summary>
                          <form action={adminMarkPaidAction} className="mt-2 flex w-56 flex-col gap-2 rounded-xl bg-blush p-3">
                            <input type="hidden" name="reference" value={p.reference} />
                            <span className="text-muted">Only if you’ve confirmed this money arrived in your Paystack/Flutterwave dashboard.</span>
                            <SubmitButton className="btn-danger px-3 py-1.5 text-xs" pendingText="Saving…">Yes, credit {naira(p.amount)}</SubmitButton>
                          </form>
                        </details>
                      </div>
                    ) : <span className="text-xs text-sub">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="px-6 py-12 text-center text-muted">No payments found.</p>}
        <Pagination page={page} pages={Math.ceil(num(count[0].n) / PER)} base="/admin/payments" params={{ status, gateway, q }} />
      </div>
    </div>
  );
}
