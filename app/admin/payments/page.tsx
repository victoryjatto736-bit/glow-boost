import Link from 'next/link';
import { query, num } from '@/lib/db';
import { naira, int, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';

export const metadata = { title: 'Payments' };
const PER = 40;

export default async function AdminPayments({ searchParams }: { searchParams: { status?: string; gateway?: string; q?: string; page?: string } }) {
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
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Payments</h1>
        <p className="mt-1 text-muted">Every top-up attempt. Successful ones are credited automatically.</p>
      </div>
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
          <table className="w-full min-w-[820px] text-sm">
            <thead className="table-head"><tr><th className="th">Date</th><th className="th">Customer</th><th className="th">Gateway</th><th className="th">Reference</th><th className="th">Amount</th><th className="th">Status</th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-line">
                  <td className="td text-sub">{dateTime(p.created_at)}</td>
                  <td className="td"><Link href={`/admin/users/${p.user_id}`} className="font-bold">@{p.username}</Link><span className="block text-xs text-sub">{p.email}</span></td>
                  <td className="td">{p.gateway === 'paystack' ? 'Paystack' : 'Flutterwave'}</td>
                  <td className="td font-mono text-xs">{p.reference}</td>
                  <td className="td font-bold">{naira(p.amount)}</td>
                  <td className="td"><StatusBadge status={p.status} /></td>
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
