import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { sql, num } from '@/lib/db';
import { naira, nairaShort, int } from '@/lib/format';
import StatCard from '@/components/StatCard';
import BarChart from '@/components/BarChart';
import Icon from '@/components/Icon';
import GettingStarted from '@/components/guide/GettingStarted';
import SisterSite from '@/components/SisterSite';
import OrderCard from '@/components/OrderCard';
import LiveRefresh from '@/components/LiveRefresh';

export const metadata = { title: 'Overview' };

export default async function Overview({ searchParams }: { searchParams: { welcome?: string } }) {
  const user = await requireUser();
  const s = await getSettings();

  const [counts, daily, recent] = await Promise.all([
    sql`SELECT count(*) AS total,
               count(*) FILTER (WHERE status IN ('pending','processing','in_progress')) AS active,
               count(*) FILTER (WHERE status = 'completed') AS completed,
               count(*) FILTER (WHERE status = 'partial') AS partial,
               count(*) FILTER (WHERE status IN ('canceled','failed')) AS canceled
        FROM orders WHERE user_id = ${user.id}`,
    sql`SELECT to_char(d, 'DD Mon') AS label,
               COALESCE((SELECT sum(charge - refunded) FROM orders
                         WHERE user_id = ${user.id} AND (created_at AT TIME ZONE 'Africa/Lagos')::date = d), 0) AS value
        FROM generate_series((now() AT TIME ZONE 'Africa/Lagos')::date - 13, (now() AT TIME ZONE 'Africa/Lagos')::date, '1 day') AS d`,
    sql`SELECT o.id, o.service_name, o.quantity, o.remains, o.link, o.charge, o.status, o.created_at, s.platform
        FROM orders o JOIN services s ON s.id = o.service_id
        WHERE o.user_id = ${user.id} ORDER BY o.id DESC LIMIT 6`,
  ]);
  const c = counts[0];
  const total = num(c.total);
  const chart = daily.map((d) => ({ label: d.label, value: num(d.value) }));
  const spent14 = chart.reduce((a, b) => a + b.value, 0);
  const breakdown = [
    ['Completed', num(c.completed), '#1E6B45'],
    ['Active', num(c.active), '#1F4FA8'],
    ['Partial', num(c.partial), '#C2255C'],
    ['Canceled', num(c.canceled), '#7A5566'],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      {s.announcement && (
        <div className="flex items-start gap-3 rounded-3xl bg-ink p-5 text-white">
          <Icon name="megaphone" className="mt-0.5 flex-none text-rose-light" />
          <p className="font-semibold">{s.announcement}</p>
        </div>
      )}

      <section className="relative overflow-hidden rounded-[32px] bg-rose p-7 text-white sm:p-9">
        <div aria-hidden className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-white/85">{searchParams.welcome ? 'Welcome to ' + s.site_name : 'Welcome back'},</span>
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">{user.name.split(' ')[0]} ✦</h1>
            <p className="max-w-md text-white/90">
              {user.balance > 0 ? 'Your wallet is ready. What are we boosting today?' : 'Fund your wallet to place your first order.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/new-order" className="btn bg-white text-rose-deep hover:bg-petal"><Icon name="plus" size={18} />New order</Link>
            <Link href="/dashboard/funds" className="btn border-[1.5px] border-white/50 text-white hover:bg-white/10"><Icon name="wallet" size={18} />Add funds</Link>
          </div>
        </div>
      </section>

      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([
          ['/dashboard/new-order', 'plus', 'New order', 'Boost in a minute'],
          ['/dashboard/funds', 'wallet', 'Add funds', 'Card, transfer, USSD'],
          ['/dashboard/services', 'grid', 'Services', 'Prices & limits'],
          ['/dashboard/tickets', 'chat', 'Get help', 'We reply fast'],
        ] as const).map(([href, icon, t, d]) => (
          <Link key={href} href={href}
            className="group flex flex-col gap-3 rounded-3xl border border-line bg-white p-4 text-ink no-underline transition hover:-translate-y-0.5 hover:border-rose/40 hover:shadow-card">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-petal text-rose-deep transition group-hover:bg-rose group-hover:text-white"><Icon name={icon} size={20} /></span>
            <span className="flex flex-col"><span className="font-bold">{t}</span><span className="text-xs text-sub">{d}</span></span>
          </Link>
        ))}
      </nav>

      <GettingStarted funded={user.balance > 0} ordered={total > 0} completed={num(c.completed) > 0 || num(c.partial) > 0} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Wallet balance" value={naira(user.balance)} icon="wallet" tone="ink" hint="Available to spend" />
        <StatCard label="Total spent" value={nairaShort(user.total_spent)} icon="chart" hint={`${nairaShort(spent14)} in the last 14 days`} />
        <StatCard label="Total orders" value={int(total)} icon="list" hint={`${int(c.completed)} completed`} />
        <StatCard label="Active orders" value={int(c.active)} icon="clock" tone="petal" hint="Pending or in progress" />
      </div>

      <SisterSite compact />

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold">Spending · last 14 days</h2>
            <span className="font-bold text-rose-deep">{naira(spent14)}</span>
          </div>
          <BarChart data={chart} format={(n) => naira(n)} label="Daily spending over the last 14 days" />
        </section>

        <section className="card flex flex-col gap-5 p-6">
          <h2 className="text-xl font-bold">Order health</h2>
          {total === 0 ? (
            <p className="text-muted">No orders yet. Your order stats will show up here.</p>
          ) : (
            <>
              <div className="flex h-3 overflow-hidden rounded-full bg-soft">
                {breakdown.map(([l, v, col]) => v > 0 && (
                  <span key={l} style={{ width: `${(v / total) * 100}%`, background: col }} />
                ))}
              </div>
              <ul className="grid grid-cols-2 gap-3">
                {breakdown.map(([l, v, col]) => (
                  <li key={l} className="flex items-center gap-2 text-sm font-semibold text-muted">
                    <span className="h-3 w-3 rounded-full" style={{ background: col }} />{l}
                    <span className="ml-auto font-bold text-ink">{int(v)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-auto rounded-2xl bg-soft p-4 text-sm leading-relaxed text-muted">
            <strong className="text-ink">Tip:</strong> keep the account public until the order completes, and don’t order the same link twice at once.
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5">
          <h2 className="flex flex-wrap items-center gap-3 text-xl font-bold">Recent orders <LiveRefresh active={num(c.active) > 0} every={25} /></h2>
          <Link href="/dashboard/orders" className="font-bold">See all</Link>
        </div>
        {recent.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 pb-10 text-center">
            <p className="text-muted">You haven’t placed any orders yet.</p>
            <Link href="/dashboard/new-order" className="btn-primary">Place your first order</Link>
          </div>
        ) : (
          <div className="grid gap-3 px-4 pb-5 sm:px-6 md:grid-cols-2">
            {recent.map((o) => <OrderCard key={o.id} o={o} />)}
          </div>
        )}
      </section>
    </div>
  );
}
