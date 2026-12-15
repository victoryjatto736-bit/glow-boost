import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { query, sql, num } from '@/lib/db';
import { syncOrders, retryQueuedOrders } from '@/lib/wallet';
import { naira, int, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import Pagination from '@/components/Pagination';
import Icon from '@/components/Icon';
import StatusGuide from '@/components/guide/StatusGuide';
import OrderCard from '@/components/OrderCard';
import LiveRefresh from '@/components/LiveRefresh';
import { refillAction } from '../actions';

export const metadata = { title: 'My orders' };

const TABS = [
  ['all', 'All'], ['active', 'Active'], ['completed', 'Completed'], ['partial', 'Partial'], ['canceled', 'Canceled'],
] as const;
const MSG: Record<string, [boolean, string]> = {
  'refill-ok': [true, 'Refill requested. It usually starts within 24 hours.'],
  'refill-wait': [false, 'You can request a refill once every 24 hours per order.'],
  'refill-failed': [false, 'The provider did not accept the refill right now. Try again later.'],
  'refill-unavailable': [false, 'Refill isn’t available for that order.'],
};
const PER = 20;

export default async function OrdersPage({ searchParams }: { searchParams: { tab?: string; q?: string; page?: string; msg?: string } }) {
  const user = await requireUser();

  // Refresh this customer's open orders if they haven't been checked in the last 3 minutes.
  const stale = await sql`SELECT 1 FROM orders WHERE user_id = ${user.id} AND provider_order_id IS NOT NULL
    AND status IN ('pending','processing','in_progress') AND updated_at < now() - interval '3 minutes' LIMIT 1`;
  if (stale[0]) await syncOrders(user.id, 50).catch(() => 0);
  await retryQueuedOrders(user.id, 10).catch(() => 0);

  const tab = searchParams.tab || 'all';
  const q = (searchParams.q || '').trim();
  const page = Math.max(1, Number(searchParams.page) || 1);

  const where = ['o.user_id = $1'];
  const params: unknown[] = [user.id];
  if (tab === 'active') where.push(`o.status IN ('pending','processing','in_progress')`);
  else if (tab === 'canceled') where.push(`o.status IN ('canceled','failed')`);
  else if (tab === 'completed' || tab === 'partial') { params.push(tab); where.push(`o.status = $${params.length}`); }
  if (q) {
    params.push(`%${q}%`);
    where.push(`(o.link ILIKE $${params.length} OR o.service_name ILIKE $${params.length} OR o.id::text = $${params.length + 1})`);
    params.push(q.replace('#', ''));
  }
  const w = where.join(' AND ');
  const [rows, count, tabCounts] = await Promise.all([
    query(`SELECT o.*, s.refill, s.platform FROM orders o JOIN services s ON s.id = o.service_id WHERE ${w}
           ORDER BY o.id DESC LIMIT ${PER} OFFSET ${(page - 1) * PER}`, params),
    query(`SELECT count(*) AS n FROM orders o WHERE ${w}`, params),
    sql`SELECT count(*) AS "all",
          count(*) FILTER (WHERE status IN ('pending','processing','in_progress')) AS active,
          count(*) FILTER (WHERE status = 'completed') AS completed,
          count(*) FILTER (WHERE status = 'partial') AS partial,
          count(*) FILTER (WHERE status IN ('canceled','failed')) AS canceled
        FROM orders WHERE user_id = ${user.id}`,
  ]);
  const pages = Math.ceil(num(count[0].n) / PER);
  const msg = searchParams.msg ? MSG[searchParams.msg] : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">My orders</h1>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-muted">Statuses update by themselves while you’re here. <LiveRefresh active={num(tabCounts[0].active) > 0} every={20} /></p>
        </div>
        <Link href="/dashboard/new-order" className="btn-primary"><Icon name="plus" size={18} />New order</Link>
      </div>

      <StatusGuide />

      {msg && (
        <p role="status" className={`rounded-2xl px-4 py-3 text-sm font-semibold ${msg[0] ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-[#FFE1E8] text-[#A3123F]'}`}>{msg[1]}</p>
      )}

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <nav aria-label="Filter orders" className="no-scrollbar flex gap-2 overflow-x-auto">
            {TABS.map(([k, l]) => (
              <Link key={k} href={`/dashboard/orders?tab=${k}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
                aria-current={tab === k ? 'page' : undefined}
                className={`${tab === k ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>
                {l} <span className="ml-1 opacity-70">{int(tabCounts[0][k])}</span>
              </Link>
            ))}
          </nav>
          <form className="relative w-full sm:w-72">
            <input type="hidden" name="tab" value={tab} />
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
            <input name="q" defaultValue={q} className="input py-2.5 pl-11" placeholder="Search ID, link or service" aria-label="Search orders" />
          </form>
        </div>

        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-petal text-rose-deep"><Icon name="list" size={26} /></span>
            <p className="font-bold">{q ? 'No orders match your search' : 'No orders here yet'}</p>
            <p className="max-w-xs text-sm text-muted">{q ? 'Try a different order number, link or service name.' : 'When you place an order it shows up here with live progress.'}</p>
            {!q && <Link href="/dashboard/new-order" className="btn-primary mt-1"><Icon name="plus" size={18} />Place an order</Link>}
          </div>
        ) : (
          <>
          <div className="grid gap-3 p-4 md:hidden">
            {rows.map((o) => <OrderCard key={o.id} o={o} />)}
          </div>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="table-head">
                <tr><th className="th">ID</th><th className="th">Service</th><th className="th">Link</th><th className="th">Qty</th>
                  <th className="th">Start</th><th className="th">Remains</th><th className="th">Charge</th><th className="th">Status</th><th className="th"><span className="sr-only">Actions</span></th></tr>
              </thead>
              <tbody>
                {rows.map((o) => (
                  <tr key={o.id} className="border-t border-line">
                    <td className="td"><Link href={`/dashboard/orders/${o.id}`} className="font-bold">#{o.id}</Link><span className="block text-xs text-sub">{dateTime(o.created_at)}</span></td>
                    <td className="td max-w-[220px] font-semibold">{o.service_name}</td>
                    <td className="td max-w-[200px]"><a href={o.link.startsWith('http') ? o.link : undefined} target="_blank" rel="noopener noreferrer" className="block truncate font-semibold">{o.link}</a></td>
                    <td className="td">{int(o.quantity)}</td>
                    <td className="td">{o.start_count != null ? int(o.start_count) : '—'}</td>
                    <td className="td">{o.remains != null ? int(o.remains) : '—'}</td>
                    <td className="td font-semibold">{naira(o.charge)}{num(o.refunded) > 0 && <span className="block text-xs font-bold text-[#1E6B45]">+{naira(o.refunded)} refunded</span>}</td>
                    <td className="td"><StatusBadge status={o.status} /></td>
                    <td className="td">
                      {o.status === 'completed' && o.refill ? (
                        <form action={refillAction}>
                          <input type="hidden" name="order" value={o.id} />
                          <button className="btn-ghost px-3 py-1.5 text-xs"><Icon name="refresh" size={14} />Refill</button>
                        </form>
                      ) : (
                        <Link href={`/dashboard/orders/${o.id}`} className="text-xs font-bold">Details</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
        <Pagination page={page} pages={pages} base="/dashboard/orders" params={{ tab, q }} />
      </div>
    </div>
  );
}
