import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import NewTicketForm from './NewTicketForm';
import PageSteps from '@/components/guide/PageSteps';

export const metadata = { title: 'Support' };

export default async function TicketsPage({ searchParams }: { searchParams: { order?: string } }) {
  const user = await requireUser();
  const tickets = await sql`
    SELECT t.*, (SELECT count(*) FROM ticket_messages m WHERE m.ticket_id = t.id) AS messages
    FROM tickets t WHERE t.user_id = ${user.id} ORDER BY t.updated_at DESC LIMIT 50`;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Support</h1>
        <p className="mt-1 text-muted">Open a ticket and we’ll reply right here. For quick questions you can also tap the WhatsApp button.</p>
      </div>
      <PageSteps title="Getting help"
        steps={['Choose what the problem is', 'Add the order number if it’s about an order', 'Describe what happened and send', 'Check back here for our reply']} />
      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <NewTicketForm orderId={searchParams.order || ''} />
        <section className="card overflow-hidden">
          <h2 className="px-6 pt-5 text-lg font-bold">Your tickets</h2>
          {tickets.length === 0 ? (
            <p className="px-6 pb-6 pt-2 text-muted">No tickets yet.</p>
          ) : (
            <ul className="mt-3">
              {tickets.map((t) => (
                <li key={t.id} className="border-t border-line">
                  <Link href={`/dashboard/tickets/${t.id}`} className="flex items-center justify-between gap-3 px-6 py-4 text-ink hover:bg-blush">
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-bold">{t.subject}</span>
                      <span className="text-xs text-sub">#{t.id}{t.order_id ? ` · order #${t.order_id}` : ''} · updated {timeAgo(t.updated_at)}</span>
                    </span>
                    <StatusBadge status={t.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
