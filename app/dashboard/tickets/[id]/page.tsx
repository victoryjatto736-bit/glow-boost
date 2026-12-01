import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import StatusBadge from '@/components/StatusBadge';
import TicketThread from '@/components/TicketThread';
import SubmitButton from '@/components/SubmitButton';
import { replyTicketAction } from '../../actions';

export default async function TicketPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const t = (await sql`SELECT * FROM tickets WHERE id = ${Number(params.id)} AND user_id = ${user.id}`)[0];
  if (!t) notFound();
  const messages = await sql`SELECT id, is_admin, body, created_at FROM ticket_messages WHERE ticket_id = ${t.id} ORDER BY id`;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Link href="/dashboard/tickets" className="font-bold">← All tickets</Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="page-title">{t.subject}</h1>
          <p className="mt-1 text-sm text-sub">Ticket #{t.id}{t.order_id ? ` · order #${t.order_id}` : ''}</p>
        </div>
        <StatusBadge status={t.status} />
      </div>
      <TicketThread messages={messages.map((m) => ({ ...m, name: 'You' }))} viewerIsAdmin={false} />
      {t.status !== 'closed' ? (
        <form action={replyTicketAction} className="card flex flex-col gap-4 p-5">
          <input type="hidden" name="ticket" value={t.id} />
          <label className="label">
            Reply
            <textarea name="body" rows={4} required className="input" placeholder="Write a reply…" />
          </label>
          <SubmitButton className="btn-primary self-end" pendingText="Sending…">Send reply</SubmitButton>
        </form>
      ) : (
        <p className="card p-5 text-center text-muted">This ticket is closed. Open a new one if you still need help.</p>
      )}
    </div>
  );
}
