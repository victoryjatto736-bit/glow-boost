import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { query, num } from '@/lib/db';
import { naira, dateTime } from '@/lib/format';
import Pagination from '@/components/Pagination';

export const metadata = { title: 'Transactions' };

const TYPES = [['all', 'All'], ['deposit', 'Deposits'], ['order', 'Orders'], ['refund', 'Refunds'], ['referral', 'Referral bonus']] as const;
const LABEL: Record<string, string> = {
  deposit: 'Deposit', order: 'Order', refund: 'Refund', admin_credit: 'Credit', admin_debit: 'Adjustment', referral: 'Referral bonus',
};
const PER = 25;

export default async function TransactionsPage({ searchParams }: { searchParams: { type?: string; page?: string } }) {
  const user = await requireUser();
  const type = searchParams.type || 'all';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const params: unknown[] = [user.id];
  let where = 'user_id = $1';
  if (type !== 'all') { params.push(type); where += ` AND type = $2`; }
  const [rows, count, sums] = await Promise.all([
    query(`SELECT * FROM transactions WHERE ${where} ORDER BY id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`, params),
    query(`SELECT count(*) AS n FROM transactions WHERE ${where}`, params),
    query(`SELECT COALESCE(sum(amount) FILTER (WHERE type = 'deposit'), 0) AS dep,
                  COALESCE(sum(amount) FILTER (WHERE type = 'refund'), 0) AS ref
           FROM transactions WHERE user_id = $1`, [user.id]),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Transactions</h1>
        <p className="mt-1 text-muted">Every naira in and out of your wallet.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5"><span className="text-sm font-semibold text-sub">Balance</span><p className="mt-1 font-display text-2xl font-extrabold">{naira(user.balance)}</p></div>
        <div className="card p-5"><span className="text-sm font-semibold text-sub">Total deposited</span><p className="mt-1 font-display text-2xl font-extrabold">{naira(sums[0].dep)}</p></div>
        <div className="card p-5"><span className="text-sm font-semibold text-sub">Total refunded</span><p className="mt-1 font-display text-2xl font-extrabold">{naira(sums[0].ref)}</p></div>
      </div>
      <div className="card overflow-hidden">
        <nav aria-label="Filter" className="no-scrollbar flex gap-2 overflow-x-auto border-b border-line p-4">
          {TYPES.map(([k, l]) => (
            <Link key={k} href={`/dashboard/transactions?type=${k}`} className={`${type === k ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>{l}</Link>
          ))}
        </nav>
        {rows.length === 0 ? (
          <p className="px-6 py-12 text-center text-muted">No transactions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="table-head"><tr><th className="th">Date</th><th className="th">Type</th><th className="th">Description</th><th className="th text-right">Amount</th><th className="th text-right">Balance after</th></tr></thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-t border-line">
                    <td className="td whitespace-nowrap text-sub">{dateTime(t.created_at)}</td>
                    <td className="td font-semibold">{LABEL[t.type] || t.type}</td>
                    <td className="td">{t.description}</td>
                    <td className={`td text-right font-bold ${num(t.amount) >= 0 ? 'text-[#1E6B45]' : 'text-ink'}`}>
                      {num(t.amount) >= 0 ? '+' : '−'}{naira(Math.abs(num(t.amount)))}
                    </td>
                    <td className="td text-right text-sub">{naira(t.balance_after)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(num(count[0].n) / PER)} base="/dashboard/transactions" params={{ type }} />
      </div>
    </div>
  );
}
