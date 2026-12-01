import Link from 'next/link';
import { notFound } from 'next/navigation';
import { sql } from '@/lib/db';
import { naira } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import TicketThread from '@/components/TicketThread';
import SubmitButton from '@/components/SubmitButton';
import { adminReplyAction } from '../../actions';

export default async function AdminTicket({ params }: { params: { id: string } }) {
  const t = (await sql`SELECT t.*, u.username, u.name, u.balance FROM tickets t JOIN users u ON u.id = t.user_id WHERE t.id = ${Number(params.id)}`)[0];
  if (!t) notFound();
  const [messages, order] = await Promise.all([
    sql`SELECT id, is_admin, body, created_at FROM ticket_messages WHERE ticket_id = ${t.id} ORDER BY id`,
    t.order_id ? sql`SELECT * FROM orders WHERE id = ${t.order_id} AND user_id = ${t.user_id}` : Promise.resolve([]),
  ]);
  const o = order[0];
  return (
    <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
      <div className="flex flex-col gap-6">
        <Link href="/admin/tickets" className="font-bold">← All tickets</Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="page-title">{t.subject}</h1>
          <StatusBadge status={t.status} />
        </div>
        <TicketThread messages={messages.map((m) => ({ ...m, name: t.name }))} viewerIsAdmin />
        <form action={adminReplyAction} className="card flex flex-col gap-4 p-5">
          <input type="hidden" name="ticket" value={t.id} />
          <label className="label">Reply<textarea name="body" rows={4} className="input" placeholder="Write your reply…" /></label>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="close" className="h-4 w-4 accent-rose" />Close ticket after sending</label>
            <SubmitButton pendingText="Sending…">Send</SubmitButton>
          </div>
        </form>
      </div>
      <aside className="flex flex-col gap-4">
        <section className="card p-5 text-sm">
          <h2 className="mb-3 text-lg font-bold">Customer</h2>
          <p><Link href={`/admin/users/${t.user_id}`} className="font-bold">{t.name} (@{t.username})</Link></p>
          <p className="mt-1 text-muted">Balance: <strong className="text-ink">{naira(t.balance)}</strong></p>
        </section>
        {o && (
          <section className="card flex flex-col gap-2 p-5 text-sm">
            <h2 className="mb-1 text-lg font-bold">Order #{o.id}</h2>
            <p className="font-semibold">{o.service_name}</p>
            <p className="break-all text-muted">{o.link}</p>
            <p>Qty {o.quantity} · {naira(o.charge)} · <StatusBadge status={o.status} /></p>
            <p className="text-sub">Provider ID: {o.provider_order_id || '—'}</p>
            <Link href={`/admin/orders?q=${o.id}`} className="font-bold">Manage order →</Link>
          </section>
        )}
      </aside>
    </div>
  );
}
