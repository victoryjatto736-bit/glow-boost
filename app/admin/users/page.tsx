import Link from 'next/link';
import { query, num } from '@/lib/db';
import { naira, int, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';
import Icon from '@/components/Icon';

export const metadata = { title: 'Users' };
const PER = 30;
const SORTS: Record<string, string> = {
  newest: 'u.id DESC', spent: 'u.total_spent DESC', balance: 'u.balance DESC', orders: 'orders DESC',
};

export default async function AdminUsers({ searchParams }: { searchParams: { q?: string; sort?: string; page?: string } }) {
  const q = (searchParams.q || '').trim();
  const sort = SORTS[searchParams.sort || ''] ? searchParams.sort! : 'newest';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const params: unknown[] = [];
  let where = 'true';
  if (q) { params.push(`%${q}%`); where = `(u.username ILIKE $1 OR u.email ILIKE $1 OR u.name ILIKE $1 OR u.phone ILIKE $1)`; }
  const [rows, count] = await Promise.all([
    query(`SELECT u.*, (SELECT count(*) FROM orders o WHERE o.user_id = u.id) AS orders
           FROM users u WHERE ${where} ORDER BY ${SORTS[sort]} LIMIT ${PER} OFFSET ${(page - 1) * PER}`, params),
    query(`SELECT count(*) AS n FROM users u WHERE ${where}`, params),
  ]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Users</h1>
        <p className="mt-1 text-muted">{int(count[0].n)} customers.</p>
      </div>
      <div className="card overflow-hidden">
        <form className="flex flex-wrap gap-3 border-b border-line p-4">
          <div className="relative min-w-0 flex-[1_1_260px]">
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
            <input name="q" defaultValue={q} className="input py-2.5 pl-11" placeholder="Name, username, email or phone" aria-label="Search users" />
          </div>
          <select name="sort" defaultValue={sort} className="input w-auto py-2.5" aria-label="Sort">
            <option value="newest">Newest</option>
            <option value="spent">Top spenders</option>
            <option value="balance">Highest balance</option>
            <option value="orders">Most orders</option>
          </select>
          <button className="btn-dark py-2.5">Apply</button>
        </form>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="table-head"><tr><th className="th">Customer</th><th className="th">Joined</th><th className="th">Orders</th><th className="th">Spent</th><th className="th">Balance</th><th className="th">Status</th></tr></thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-t border-line">
                  <td className="td">
                    <Link href={`/admin/users/${u.id}`} className="font-bold">{u.name}</Link>
                    <span className="block text-xs text-sub">@{u.username} · {u.email}</span>
                  </td>
                  <td className="td text-sub">{dateTime(u.created_at)}</td>
                  <td className="td">{int(u.orders)}</td>
                  <td className="td font-semibold">{naira(u.total_spent)}</td>
                  <td className="td font-bold text-rose-deep">{naira(u.balance)}</td>
                  <td className="td"><div className="flex gap-1"><StatusBadge status={u.status} />{u.role === 'admin' && <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">Admin</span>}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pages={Math.ceil(num(count[0].n) / PER)} base="/admin/users" params={{ q, sort }} />
      </div>
    </div>
  );
}
