import Link from 'next/link';
import { query } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';

export const metadata = { title: 'Tickets' };

export default async function AdminTickets({ searchParams }: { searchParams: { status?: string } }) {
  const status = searchParams.status || 'open';
  const rows = await query(
    `SELECT t.*, u.username FROM tickets t JOIN users u ON u.id = t.user_id
     ${status === 'all' ? '' : 'WHERE t.status = $1'} ORDER BY t.updated_at ${status === 'open' ? 'ASC' : 'DESC'} LIMIT 100`,
    status === 'all' ? [] : [status],
  );
  return (
    <div className="flex flex-col gap-6">
      <h1 className="page-title">Tickets</h1>
      <div className="card overflow-hidden">
        <nav aria-label="Filter" className="flex gap-2 border-b border-line p-4">
          {[['open', 'Waiting for reply'], ['answered', 'Answered'], ['closed', 'Closed'], ['all', 'All']].map(([k, l]) => (
            <Link key={k} href={`/admin/tickets?status=${k}`} className={status === k ? 'chip-on' : 'chip-off'}>{l}</Link>
          ))}
        </nav>
        {rows.length === 0 ? <p className="px-6 py-12 text-center text-muted">Nothing here. 🎉</p> : (
          <ul>
            {rows.map((t) => (
              <li key={t.id} className="border-t border-line first:border-t-0">
                <Link href={`/admin/tickets/${t.id}`} className="flex items-center justify-between gap-3 px-6 py-4 text-ink hover:bg-blush">
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{t.subject}</span>
                    <span className="text-xs text-sub">#{t.id} · @{t.username}{t.order_id ? ` · order #${t.order_id}` : ''} · {timeAgo(t.updated_at)}</span>
                  </span>
                  <StatusBadge status={t.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
