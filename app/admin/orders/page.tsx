import Link from 'next/link';
import { query, sql, num } from '@/lib/db';
import { naira, int, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';
import ActionForm from '@/components/ActionForm';
import SubmitButton from '@/components/SubmitButton';
import Icon from '@/components/Icon';
import { adminOrderAction, syncAllOrdersAction } from '../actions';

export const metadata = { title: 'Orders' };

const TABS = [
  ['all', 'All'], ['attention', 'Needs attention'], ['active', 'Active'], ['completed', 'Completed'],
  ['partial', 'Partial'], ['canceled', 'Canceled / failed'],
] as const;
const PER = 30;

export default async function AdminOrders({ searchParams }: { searchParams: { tab?: string; q?: string; page?: string } }) {
  const tab = searchParams.tab || 'all';
  const q = (searchParams.q || '').trim();
  const page = Math.max(1, Number(searchParams.page) || 1);
  const where: string[] = ['true'];
  const params: unknown[] = [];
  if (tab === 'attention') where.push(`(o.status = 'pending' AND o.provider_order_id IS NULL)`);
  if (tab === 'active') where.push(`o.status IN ('pending','processing','in_progress')`);
  if (tab === 'completed') where.push(`o.status = 'completed'`);
  if (tab === 'partial') where.push(`o.status = 'partial'`);
  if (tab === 'canceled') where.push(`o.status IN ('canceled','failed')`);
  if (q) {
    params.push(`%${q}%`, q.replace('#', ''));
    where.push(`(o.link ILIKE $1 OR u.username ILIKE $1 OR u.email ILIKE $1 OR o.id::text = $2 OR o.provider_order_id = $2)`);
  }
  const w = where.join(' AND ');
  const [rows, count, attention] = await Promise.all([
    query(`SELECT o.*, u.username FROM orders o JOIN users u ON u.id = o.user_id WHERE ${w}
           ORDER BY o.id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`, params),
    query(`SELECT count(*) AS n FROM orders o JOIN users u ON u.id = o.user_id WHERE ${w}`, params),
    sql`SELECT count(*) AS n FROM orders WHERE status = 'pending' AND provider_order_id IS NULL`,
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Orders</h1>
          <p className="mt-1 text-muted">{int(count[0].n)} orders match · {int(attention[0].n)} need attention (manual or not sent).</p>
        </div>
        <ActionForm action={syncAllOrdersAction} className="flex flex-col items-end gap-2">
          <SubmitButton className="btn-dark" pendingText="Checking…"><Icon name="refresh" size={18} />Refresh statuses</SubmitButton>
        </ActionForm>
      </div>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <nav aria-label="Filter orders" className="no-scrollbar flex gap-2 overflow-x-auto">
            {TABS.map(([k, l]) => (
              <Link key={k} href={`/admin/orders?tab=${k}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
                className={`${tab === k ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>{l}</Link>
            ))}
          </nav>
          <form className="relative w-full sm:w-80">
            <input type="hidden" name="tab" value={tab} />
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
            <input name="q" defaultValue={q} className="input py-2.5 pl-11" placeholder="ID, link, username, provider ID" aria-label="Search orders" />
          </form>
        </div>
        {rows.length === 0 ? <p className="px-6 py-12 text-center text-muted">No orders found.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-sm">
              <thead className="table-head">
                <tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Service</th><th className="th">Link</th>
                  <th className="th">Qty / remains</th><th className="th">Charge</th><th className="th">Status</th><th className="th">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="td"><span className="font-bold">#{o.id}</span><span className="block text-xs text-sub">{dateTime(o.created_at)}</span>
                      <span className="block text-xs text-sub">Provider: {o.provider_order_id || '—'}</span></td>
                    <td className="td"><Link href={`/admin/users/${o.user_id}`} className="font-bold">@{o.username}</Link></td>
                    <td className="td max-w-[200px] font-semibold">{o.service_name}{o.error && <span className="mt-1 block text-xs font-semibold text-[#A3123F]">{o.error}</span>}</td>
                    <td className="td max-w-[180px]"><a href={o.link.startsWith('http') ? o.link : undefined} target="_blank" rel="noopener noreferrer" className="block truncate">{o.link}</a></td>
                    <td className="td">{int(o.quantity)}<span className="block text-xs text-sub">{o.remains != null ? `${int(o.remains)} left` : ''}</span></td>
                    <td className="td font-semibold">{naira(o.charge)}{num(o.refunded) > 0 && <span className="block text-xs text-[#1E6B45]">−{naira(o.refunded)} refunded</span>}</td>
                    <td className="td"><StatusBadge status={o.status} /></td>
                    <td className="td">
                      {['pending', 'processing', 'in_progress'].includes(o.status) ? (
                        <form action={adminOrderAction} className="flex items-center gap-2">
                          <input type="hidden" name="id" value={o.id} />
                          <select name="op" className="input w-auto py-2 text-xs" aria-label={`Action for order ${o.id}`} defaultValue="">
                            <option value="" disabled>Choose…</option>
                            {!o.provider_order_id && <option value="resend">Send to provider</option>}
                            <option value="processing">Mark in progress</option>
                            <option value="complete">Mark completed</option>
                            <option value="cancel_refund">Cancel &amp; refund</option>
                          </select>
                          <button className="btn-dark px-3 py-2 text-xs">Go</button>
                        </form>
                      ) : <span className="text-xs text-sub">—</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} pages={Math.ceil(num(count[0].n) / PER)} base="/admin/orders" params={{ tab, q }} />
      </div>
    </div>
  );
}
