import Link from 'next/link';
import StatusBadge from './StatusBadge';
import PlatformBadge from './PlatformBadge';
import { naira, int, timeAgo } from '@/lib/format';

const OPEN = ['pending', 'processing', 'in_progress'];

/** One order as a tappable card with a progress bar — easier to read on phones than a wide table. */
export default function OrderCard({ o }: { o: any }) {
  const remains = o.remains != null ? Number(o.remains) : o.status === 'completed' ? 0 : Number(o.quantity);
  const delivered = Math.max(0, Number(o.quantity) - remains);
  const pct = o.status === 'completed' ? 100 : Math.min(100, Math.round((delivered / Math.max(1, Number(o.quantity))) * 100));
  const open = OPEN.includes(o.status);
  return (
    <Link href={`/dashboard/orders/${o.id}`}
      className="group flex flex-col gap-3 rounded-3xl border border-line bg-white p-4 text-ink no-underline transition hover:-translate-y-0.5 hover:border-rose/40 hover:shadow-card">
      <div className="flex items-start gap-3">
        <PlatformBadge platform={o.platform} />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-bold">{o.service_name}</span>
          <span className="truncate text-xs text-sub">#{o.id} · {timeAgo(o.created_at)}{o.link ? ` · ${o.link.replace(/^https?:\/\/(www\.)?/, '')}` : ''}</span>
        </div>
        <StatusBadge status={o.status} />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="h-2 overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Order ${o.id} progress`}>
          <div className={`h-full rounded-full ${open ? 'bg-gradient-to-r from-rose to-rose-light' : o.status === 'completed' ? 'bg-[#1E6B45]' : 'bg-mist'} ${open && pct === 0 ? 'w-1/4 animate-pulse' : ''}`}
            style={open && pct === 0 ? undefined : { width: `${pct}%` }} />
        </div>
        <div className="flex items-center justify-between text-xs font-semibold text-sub">
          <span>{int(delivered)} / {int(o.quantity)} delivered</span>
          <span className="font-bold text-ink">{naira(o.charge)}</span>
        </div>
      </div>
    </Link>
  );
}
