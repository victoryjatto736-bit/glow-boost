import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { sql, num, query } from '@/lib/db';
import { naira, int } from '@/lib/format';
import StatCard from '@/components/StatCard';
import BarChart from '@/components/BarChart';

export const metadata = { title: 'Profit report' };
export const dynamic = 'force-dynamic';

const RANGES: [string, string, number | null][] = [
  ['today', 'Today', 0], ['7d', 'Last 7 days', 6], ['30d', 'Last 30 days', 29], ['month', 'This month', null], ['all', 'All time', -1],
];

export default async function ReportsPage({ searchParams }: { searchParams: { range?: string } }) {
  await requireAdmin();
  const range = RANGES.find((r) => r[0] === searchParams.range) ? searchParams.range! : '30d';
  const [, label, days] = RANGES.find((r) => r[0] === range)!;

  // Start date (Lagos time) for the chosen range.
  const startRow = await sql`SELECT
      (CASE
         WHEN ${range} = 'all' THEN COALESCE((SELECT min((created_at AT TIME ZONE 'Africa/Lagos')::date) FROM orders), (now() AT TIME ZONE 'Africa/Lagos')::date)
         WHEN ${range} = 'month' THEN date_trunc('month', now() AT TIME ZONE 'Africa/Lagos')::date
         ELSE (now() AT TIME ZONE 'Africa/Lagos')::date - ${days ?? 0}::int
       END) AS d`;
  const start: string = new Date(startRow[0].d).toISOString().slice(0, 10);

  // What a delivered order really cost us: provider cost × the share that wasn't refunded.
  const costExpr = `o.cost * COALESCE((SELECT value::numeric FROM settings WHERE key = 'fx_rate'), 1)
                    * CASE WHEN o.charge > 0 THEN (o.charge - o.refunded) / o.charge ELSE 0 END`;
  const since = `(o.created_at AT TIME ZONE 'Africa/Lagos')::date >= $1::date`;

  const [sum, daily, top, deposits, referral] = await Promise.all([
    query(`SELECT count(*) AS orders,
                  count(*) FILTER (WHERE o.status NOT IN ('canceled','failed')) AS paid_orders,
                  COALESCE(sum(o.charge - o.refunded) FILTER (WHERE o.status NOT IN ('canceled','failed')), 0) AS revenue,
                  COALESCE(sum(${costExpr}) FILTER (WHERE o.status NOT IN ('canceled','failed')), 0) AS cost
           FROM orders o WHERE ${since}`, [start]),
    query(`SELECT to_char(d, 'DD Mon') AS label,
                  COALESCE((SELECT sum(o.charge - o.refunded - ${costExpr}) FROM orders o
                            WHERE o.status NOT IN ('canceled','failed') AND (o.created_at AT TIME ZONE 'Africa/Lagos')::date = d), 0) AS value
           FROM generate_series(GREATEST($1::date, (now() AT TIME ZONE 'Africa/Lagos')::date - 29), (now() AT TIME ZONE 'Africa/Lagos')::date, '1 day') AS d`, [start]),
    query(`SELECT o.service_name, count(*) AS n,
                  sum(o.charge - o.refunded) AS revenue, sum(o.charge - o.refunded - ${costExpr}) AS profit
           FROM orders o WHERE ${since} AND o.status NOT IN ('canceled','failed')
           GROUP BY o.service_name ORDER BY profit DESC LIMIT 10`, [start]),
    query(`SELECT COALESCE(sum(amount), 0) AS total, count(*) AS n FROM payments
           WHERE status = 'success' AND (paid_at AT TIME ZONE 'Africa/Lagos')::date >= $1::date`, [start]),
    query(`SELECT COALESCE(sum(amount), 0) AS total FROM transactions
           WHERE type = 'referral' AND (created_at AT TIME ZONE 'Africa/Lagos')::date >= $1::date`, [start]),
  ]);

  const revenue = num(sum[0].revenue);
  const cost = num(sum[0].cost);
  const gross = revenue - cost;
  const refPaid = num(referral[0].total);
  const net = gross - refPaid;
  const margin = revenue > 0 ? Math.round((gross / revenue) * 100) : 0;
  const chart = daily.map((d) => ({ label: d.label, value: Math.round(num(d.value) * 100) / 100 }));
  const best = Math.max(1, ...top.map((t) => num(t.profit)));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Profit report</h1>
          <p className="mt-1 text-muted">{label} · what customers paid, what BlaqViral cost, and what you kept.</p>
        </div>
      </div>

      <nav aria-label="Date range" className="no-scrollbar flex max-w-full gap-2 overflow-x-auto">
        {RANGES.map(([k, l]) => (
          <Link key={k} href={`/admin/reports?range=${k}`} aria-current={k === range ? 'page' : undefined}
            className={`${k === range ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>{l}</Link>
        ))}
      </nav>

      <section className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-white sm:p-8">
        <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-rose/40 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="text-sm font-bold uppercase tracking-wider text-rose-light">Your profit · {label}</span>
            <p className="mt-2 font-display text-5xl font-extrabold tracking-tight">{naira(net)}</p>
            <p className="mt-2 text-sm text-mist">{naira(revenue)} sales − {naira(cost)} BlaqViral cost{refPaid > 0 ? ` − ${naira(refPaid)} referral bonuses` : ''}</p>
          </div>
          <div className="rounded-2xl bg-plum px-5 py-3 text-center">
            <span className="block text-xs font-bold uppercase tracking-wider text-rose-light">Margin</span>
            <span className="font-display text-3xl font-extrabold">{margin}%</span>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Sales (orders)" value={naira(revenue)} icon="chart" hint={`${int(sum[0].paid_orders)} orders`} />
        <StatCard label="BlaqViral cost" value={naira(cost)} icon="layers" tone="petal" hint="Only for what was delivered" />
        <StatCard label="Wallet top-ups" value={naira(num(deposits[0].total))} icon="wallet" hint={`${int(deposits[0].n)} payments`} />
        <StatCard label="Referral bonuses paid" value={naira(refPaid)} icon="heart" tone="petal" />
      </div>

      <section className="card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Profit per day</h2>
          <span className="text-sm text-sub">{chart.length > 1 ? `${chart[0].label} – ${chart[chart.length - 1].label}` : chart[0]?.label}</span>
        </div>
        <BarChart data={chart} format={(n) => naira(n)} label="Profit per day" />
      </section>

      <section className="card overflow-hidden">
        <h2 className="px-6 pt-5 text-xl font-bold">Most profitable services</h2>
        {top.length === 0 ? (
          <p className="px-6 pb-8 pt-3 text-muted">No orders in this period yet.</p>
        ) : (
          <ul className="mt-3">
            {top.map((t) => (
              <li key={t.service_name} className="flex flex-col gap-2 border-t border-line px-6 py-4">
                <div className="flex items-start justify-between gap-4">
                  <span className="min-w-0 font-semibold">{t.service_name}<span className="block text-xs text-sub">{int(t.n)} orders · {naira(num(t.revenue))} sales</span></span>
                  <span className="flex-none font-bold text-[#1E6B45]">{naira(num(t.profit))}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-soft">
                  <div className="h-full rounded-full bg-gradient-to-r from-rose to-rose-light" style={{ width: `${Math.max(2, (num(t.profit) / best) * 100)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-sm text-sub">
        Canceled and failed orders are left out because the customer got their money back. Partial orders only count the part that was delivered.
        Cost uses the BlaqViral price at the moment each order was placed.
      </p>
    </div>
  );
}
