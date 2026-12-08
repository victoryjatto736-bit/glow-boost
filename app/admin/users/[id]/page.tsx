import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { naira, int, dateTime, timeAgo } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import StatCard from '@/components/StatCard';
import ActionForm from '@/components/ActionForm';
import SubmitButton from '@/components/SubmitButton';
import { adjustBalanceAction, userStatusAction, resetPasswordAction } from '../../actions';

export default async function AdminUser({ params }: { params: { id: string } }) {
  const admin = await requireAdmin();
  const u = (await sql`SELECT * FROM users WHERE id = ${Number(params.id)}`)[0];
  if (!u) notFound();
  const [orders, txns, stats] = await Promise.all([
    sql`SELECT id, service_name, quantity, charge, status, created_at FROM orders WHERE user_id = ${u.id} ORDER BY id DESC LIMIT 10`,
    sql`SELECT * FROM transactions WHERE user_id = ${u.id} ORDER BY id DESC LIMIT 10`,
    sql`SELECT count(*) AS orders, COALESCE((SELECT sum(amount) FROM payments WHERE user_id = ${u.id} AND status = 'success'), 0) AS deposits
        FROM orders WHERE user_id = ${u.id}`,
  ]);
  const self = u.id === admin.id;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/users" className="font-bold">← All users</Link>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-title">{u.name}</h1>
          <p className="mt-1 text-muted">@{u.username} · {u.email}{u.phone ? ` · ${u.phone}` : ''}</p>
          <p className="text-sm text-sub">Joined {dateTime(u.created_at)}{u.last_login_at ? ` · last login ${timeAgo(u.last_login_at)}` : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={u.status} />
          {u.role === 'admin' && <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold text-white">Admin</span>}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Balance" value={naira(u.balance)} icon="wallet" tone="ink" />
        <StatCard label="Total spent" value={naira(u.total_spent)} icon="chart" />
        <StatCard label="Deposits" value={naira(stats[0].deposits)} icon="receipt" />
        <StatCard label="Orders" value={int(stats[0].orders)} icon="list" tone="petal" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-bold">Adjust balance</h2>
          <ActionForm action={adjustBalanceAction}>
            <input type="hidden" name="user" value={u.id} />
            <div className="flex gap-2">
              <label className="chip-off flex cursor-pointer items-center gap-2 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white">
                <input type="radio" name="dir" value="add" defaultChecked className="sr-only" />Add
              </label>
              <label className="chip-off flex cursor-pointer items-center gap-2 has-[:checked]:border-ink has-[:checked]:bg-ink has-[:checked]:text-white">
                <input type="radio" name="dir" value="deduct" className="sr-only" />Deduct
              </label>
            </div>
            <label className="label">Amount (₦)<input className="input" name="amount" type="number" step="0.01" min="0.01" required /></label>
            <label className="label">Reason (customer sees this)<input className="input" name="reason" required placeholder="e.g. Bank transfer received" /></label>
            <SubmitButton className="btn-primary self-start" pendingText="Saving…">Apply</SubmitButton>
          </ActionForm>
        </section>
        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-lg font-bold">Account controls</h2>
          {self ? <p className="text-sm text-muted">You can’t change your own status or role here.</p> : (
            <div className="flex flex-wrap gap-2">
              {[
                u.status === 'active' ? ['suspend', 'Suspend account', 'btn-danger'] : ['activate', 'Reactivate account', 'btn-dark'],
                u.role === 'admin' ? ['remove_admin', 'Remove admin', 'btn-ghost'] : ['make_admin', 'Make admin', 'btn-ghost'],
              ].map(([op, label, cls]) => (
                <form key={op} action={userStatusAction}>
                  <input type="hidden" name="id" value={u.id} />
                  <input type="hidden" name="op" value={op} />
                  <button className={cls}>{label}</button>
                </form>
              ))}
            </div>
          )}
          <p className="text-sm text-sub">Suspended customers can’t log in or use the API. Their balance is kept.</p>
          {!self && (
            <div className="flex flex-col gap-3 border-t border-line pt-4">
              <h3 className="font-bold">Reset password</h3>
              <p className="text-sm text-muted">For customers who forgot their password. Leave the box empty to create one automatically, then send it to them on WhatsApp.</p>
              <ActionForm action={resetPasswordAction} className="flex flex-col gap-3">
                <input type="hidden" name="user" value={u.id} />
                <input className="input" name="password" autoComplete="off" placeholder="New password (optional, 8+ characters)" />
                <SubmitButton className="btn-dark self-start" pendingText="Resetting…">Reset password</SubmitButton>
              </ActionForm>
            </div>
          )}
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="card overflow-hidden">
          <h2 className="px-6 pt-5 text-lg font-bold">Recent orders</h2>
          <ul className="mt-3">
            {orders.length === 0 && <li className="px-6 pb-6 text-sm text-muted">No orders.</li>}
            {orders.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 border-t border-line px-6 py-3 text-sm">
                <span className="min-w-0"><span className="block truncate font-semibold">#{o.id} · {o.service_name}</span><span className="text-xs text-sub">{int(o.quantity)} · {naira(o.charge)} · {timeAgo(o.created_at)}</span></span>
                <StatusBadge status={o.status} />
              </li>
            ))}
          </ul>
        </section>
        <section className="card overflow-hidden">
          <h2 className="px-6 pt-5 text-lg font-bold">Recent transactions</h2>
          <ul className="mt-3">
            {txns.length === 0 && <li className="px-6 pb-6 text-sm text-muted">No transactions.</li>}
            {txns.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 border-t border-line px-6 py-3 text-sm">
                <span className="min-w-0"><span className="block truncate font-semibold">{t.description}</span><span className="text-xs text-sub">{dateTime(t.created_at)}</span></span>
                <span className={`font-bold ${Number(t.amount) >= 0 ? 'text-[#1E6B45]' : ''}`}>{Number(t.amount) >= 0 ? '+' : '−'}{naira(Math.abs(Number(t.amount)))}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
