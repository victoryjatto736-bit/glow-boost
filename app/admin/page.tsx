import Link from 'next/link';
import { sql, num } from '@/lib/db';
import { provider } from '@/lib/provider';
import { retryQueuedOrders } from '@/lib/wallet';
import { naira, nairaShort, int, timeAgo } from '@/lib/format';
import StatCard from '@/components/StatCard';
import BarChart from '@/components/BarChart';
import StatusBadge from '@/components/StatusBadge';
import SetupChecklist from '@/components/admin/SetupChecklist';

export const metadata = { title: 'Admin overview' };

export default async function AdminOverview() {
  await retryQueuedOrders(undefined, 20).catch(() => 0);
  const [today, totals, daily, top, recent, pending, providerBal] = await Promise.all([
    sql`SELECT
          COALESCE((SELECT sum(charge - refunded) FROM orders WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos'), 0) AS revenue,
          COALESCE((SELECT sum(o.charge - o.refunded - o.cost * (SELECT value::numeric FROM settings WHERE key = 'fx_rate'))
                    FROM orders o WHERE o.status NOT IN ('canceled','failed')
                    AND o.created_at >= date_trunc('day', now() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos'), 0) AS profit,
          (SELECT count(*) FROM orders WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos') AS orders,
          (SELECT count(*) FROM users WHERE created_at >= date_trunc('day', now() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos') AS users,
          COALESCE((SELECT sum(amount) FROM payments WHERE status = 'success' AND paid_at >= date_trunc('day', now() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos'), 0) AS deposits`,
    sql`SELECT (SELECT count(*) FROM users) AS users,
               (SELECT COALESCE(sum(balance), 0) FROM users) AS wallets,
               (SELECT count(*) FROM orders) AS orders,
               (SELECT COALESCE(sum(amount), 0) FROM payments WHERE status = 'success') AS deposits,
               (SELECT count(*) FROM tickets WHERE status = 'open') AS open_tickets,
               (SELECT count(*) FROM orders WHERE status IN ('pending','processing','in_progress')) AS active`,
    sql`SELECT to_char(d, 'DD Mon') AS label,
               COALESCE((SELECT sum(amount) FROM payments WHERE status = 'success'
                         AND (paid_at AT TIME ZONE 'Africa/Lagos')::date = d), 0) AS value
        FROM generate_series((now() AT TIME ZONE 'Africa/Lagos')::date - 29, (now() AT TIME ZONE 'Africa/Lagos')::date, '1 day') AS d`,
    sql`SELECT service_name, count(*) AS n, sum(charge - refunded) AS revenue FROM orders
        WHERE created_at > now() - interval '30 days' AND status NOT IN ('canceled','failed')
        GROUP BY service_name ORDER BY revenue DESC LIMIT 5`,
    sql`SELECT o.id, o.service_name, o.charge, o.status, o.created_at, u.username
        FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.id DESC LIMIT 8`,
    sql`SELECT count(*) AS n FROM orders WHERE provider_order_id IS NULL AND status = 'pending'`,
    provider.balance().catch(() => null),
  ]);
  const t = today[0];
  const T = totals[0];
  const chart = daily.map((d) => ({ label: d.label, value: num(d.value) }));
  const topMax = Math.max(1, ...top.map((x) => num(x.revenue)));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="mt-1 text-muted">Today at a glance (Lagos time).</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/services" className="btn-ghost">Manage services</Link>
          <Link href="/admin/orders?tab=attention" className="btn-primary">Orders needing attention · {int(pending[0].n)}</Link>
        </div>
      </div>

      <SetupChecklist providerOk={!!providerBal} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="Revenue today" value={nairaShort(t.revenue)} icon="chart" tone="ink" />
        <StatCard label="Est. profit today" value={nairaShort(t.profit)} icon="sparkle" tone="petal" hint="Revenue minus provider cost" />
        <StatCard label="Deposits today" value={nairaShort(t.deposits)} icon="wallet" />
        <StatCard label="Orders today" value={int(t.orders)} icon="list" />
        <StatCard label="New users today" value={int(t.users)} icon="users" />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Deposits · last 30 days</h2>
            <span className="font-bold text-rose-deep">{naira(chart.reduce((a, b) => a + b.value, 0))}</span>
          </div>
          <BarChart data={chart} format={(n) => naira(n)} label="Daily deposits over the last 30 days" />
        </section>
        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-xl font-bold">Business</h2>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Customers', int(T.users)],
              ['All orders', int(T.orders)],
              ['Active orders', int(T.active)],
              ['Open tickets', int(T.open_tickets)],
              ['All-time deposits', nairaShort(T.deposits)],
              ['Customer wallets', nairaShort(T.wallets)],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-blush p-3"><dt className="font-semibold text-sub">{k}</dt><dd className="mt-1 font-display text-xl font-extrabold">{v}</dd></div>
            ))}
          </dl>
          <div className={`rounded-2xl p-4 text-sm font-semibold ${providerBal ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-[#FFE1E8] text-[#A3123F]'}`}>
            {providerBal ? <>Provider balance: <strong>{providerBal.balance} {providerBal.currency}</strong></> : <>Provider not reachable. <Link href="/admin/settings" className="underline">Check API settings</Link></>}
          </div>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="mb-4 text-xl font-bold">Top services · 30 days</h2>
          {top.length === 0 ? <p className="text-muted">No orders yet.</p> : (
            <ul className="flex flex-col gap-4">
              {top.map((x) => (
                <li key={x.service_name} className="flex flex-col gap-1.5">
                  <div className="flex justify-between gap-3 text-sm"><span className="truncate font-semibold">{x.service_name}</span><span className="font-bold">{nairaShort(x.revenue)}</span></div>
                  <div className="h-2 rounded-full bg-soft"><div className="h-2 rounded-full bg-rose" style={{ width: `${(num(x.revenue) / topMax) * 100}%` }} /></div>
                  <span className="text-xs text-sub">{int(x.n)} orders</span>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between px-6 py-5"><h2 className="text-xl font-bold">Latest orders</h2><Link href="/admin/orders" className="font-bold">All orders</Link></div>
          <ul>
            {recent.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 border-t border-line px-6 py-3 text-sm">
                <span className="flex min-w-0 flex-col"><span className="truncate font-semibold">#{o.id} · {o.service_name}</span><span className="text-xs text-sub">@{o.username} · {timeAgo(o.created_at)} · {naira(o.charge)}</span></span>
                <StatusBadge status={o.status} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
