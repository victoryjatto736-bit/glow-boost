import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth';
import { sql, num } from '@/lib/db';
import { syncOrders, retryQueuedOrders } from '@/lib/wallet';
import { naira, int, dateTime } from '@/lib/format';
import StatusBadge from '@/components/StatusBadge';
import PlatformBadge from '@/components/PlatformBadge';
import LiveRefresh from '@/components/LiveRefresh';
import ReviewForm from '@/components/reviews/ReviewForm';
import Icon from '@/components/Icon';
import { refillAction } from '../../actions';

export const metadata = { title: 'Order' };

export default async function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { placed?: string } }) {
  const user = await requireUser();
  const id = Number(params.id);
  let o = (await sql`SELECT o.*, s.refill, s.platform FROM orders o JOIN services s ON s.id = o.service_id
                     WHERE o.id = ${id} AND o.user_id = ${user.id}`)[0];
  if (!o) notFound();

  // Fresh status from the provider if it hasn't been checked in the last minute.
  if (o.provider_order_id && ['pending', 'processing', 'in_progress'].includes(o.status)
      && Date.now() - new Date(o.updated_at).getTime() > 60_000) {
    await syncOrders(user.id, 50).catch(() => 0);
    o = (await sql`SELECT o.*, s.refill, s.platform FROM orders o JOIN services s ON s.id = o.service_id WHERE o.id = ${id}`)[0];
  }
  if (!o.provider_order_id && o.status === 'pending') {
    await retryQueuedOrders(user.id, 5).catch(() => 0);
    o = (await sql`SELECT o.*, s.refill, s.platform FROM orders o JOIN services s ON s.id = o.service_id WHERE o.id = ${id}`)[0];
  }
  const refills = await sql`SELECT * FROM refills WHERE order_id = ${id} ORDER BY id DESC LIMIT 5`;
  const review = (await sql`SELECT rating, body FROM reviews WHERE order_id = ${id}`)[0];

  const remains = o.remains != null ? Number(o.remains) : (o.status === 'completed' ? 0 : o.quantity);
  const delivered = Math.max(0, o.quantity - remains);
  const pct = o.status === 'completed' ? 100 : Math.round((delivered / o.quantity) * 100);
  const open = ['pending', 'processing', 'in_progress'].includes(o.status);
  const done = ['completed', 'partial', 'canceled', 'failed'].includes(o.status);

  const steps = [
    { label: 'Order placed', at: o.created_at, done: true },
    { label: 'Sent to provider', at: o.provider_order_id ? o.created_at : null, done: !!o.provider_order_id || o.status !== 'pending' },
    { label: 'Delivering', at: null, done: o.status === 'in_progress' || done },
    { label: o.status === 'canceled' || o.status === 'failed' ? 'Canceled' : o.status === 'partial' ? 'Partly delivered' : 'Completed',
      at: done ? o.updated_at : null, done },
  ];
  const reorder = `/checkout?service=${o.service_id}&qty=${o.quantity}&link=${encodeURIComponent(o.link)}`;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Link href="/dashboard/orders" className="font-bold">← My orders</Link>

      {searchParams.placed && (
        <div role="status" className="flex items-center gap-3 rounded-3xl bg-[#E7F6EE] p-5 text-[#1E6B45]">
          <Icon name="check" size={22} />
          <p className="font-semibold">Order placed! {naira(o.charge)} was charged from your wallet. We’ll keep this page updated.</p>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
        <PlatformBadge platform={o.platform} size={52} />
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-wider text-rose">{o.platform} · Order #{o.id}</p>
          <h1 className="page-title mt-1">{o.service_name}</h1>
          <p className="mt-1 text-sm text-sub">Placed {dateTime(o.created_at)}</p>
        </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <StatusBadge status={o.status} />
          <LiveRefresh active={open} every={20} />
        </div>
      </div>

      <section className="card flex flex-col gap-5 p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span className="text-sm font-semibold text-sub">Delivered</span>
            <p className="font-display text-4xl font-extrabold tracking-tight">{int(delivered)} <span className="text-lg text-sub">/ {int(o.quantity)}</span></p>
          </div>
          <span className="font-display text-2xl font-extrabold text-rose">{pct}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-soft" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Delivery progress">
          <div className={`h-full rounded-full ${o.status === 'canceled' || o.status === 'failed' ? 'bg-[#B9A5AE]' : 'bg-gradient-to-r from-rose to-rose-light'} transition-[width] duration-700 ${open && pct === 0 ? 'animate-pulse' : ''}`} style={{ width: `${open && pct === 0 ? 12 : pct}%` }} />
        </div>
        <ol className="grid gap-4 sm:grid-cols-4">
          {steps.map((st, i) => (
            <li key={st.label} className="flex items-start gap-3 sm:flex-col sm:gap-2">
              <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-xs font-bold ${st.done ? 'bg-rose text-white' : 'bg-soft text-sub'}`}>
                {st.done ? <Icon name="check" size={14} /> : i + 1}
              </span>
              <span className="flex flex-col">
                <span className={`text-sm font-bold ${st.done ? 'text-ink' : 'text-sub'}`}>{st.label}</span>
                {st.at && <span className="text-xs text-sub">{dateTime(st.at)}</span>}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="mb-4 text-lg font-bold">Details</h2>
          <dl className="flex flex-col gap-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-sub">Link</dt>
              <dd className="min-w-0 truncate text-right font-semibold"><a href={o.link.startsWith('http') ? o.link : undefined} target="_blank" rel="noopener noreferrer">{o.link}</a></dd></div>
            <div className="flex justify-between gap-4"><dt className="text-sub">Quantity</dt><dd className="font-semibold">{int(o.quantity)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-sub">Start count</dt><dd className="font-semibold">{o.start_count != null ? int(o.start_count) : '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-sub">Remaining</dt><dd className="font-semibold">{int(remains)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-sub">Charged</dt><dd className="font-semibold">{naira(o.charge)}</dd></div>
            {num(o.refunded) > 0 && <div className="flex justify-between gap-4"><dt className="text-sub">Refunded to wallet</dt><dd className="font-bold text-[#1E6B45]">+{naira(o.refunded)}</dd></div>}
            {o.status === 'failed' && (
              <div className="rounded-2xl bg-[#FFE1E8] p-3 font-semibold text-[#A3123F]">This order couldn’t start, so the full amount went back to your wallet.</div>
            )}
            {open && !o.provider_order_id && (
              <div className="rounded-2xl bg-soft p-3 font-semibold text-muted">Your order is in the queue and will start shortly. No need to order again.</div>
            )}
          </dl>
        </section>
        <section className="card flex flex-col gap-3 p-6">
          <h2 className="text-lg font-bold">Actions</h2>
          <Link href={reorder} className="btn-primary"><Icon name="refresh" size={18} />Order again</Link>
          {o.status === 'completed' && o.refill && (
            <form action={refillAction}>
              <input type="hidden" name="order" value={o.id} />
              <button className="btn-ghost w-full">Request refill</button>
            </form>
          )}
          <Link href={`/dashboard/tickets?order=${o.id}`} className="btn-ghost"><Icon name="chat" size={18} />Get help with this order</Link>
          {open && <p className="text-xs text-sub">Most orders start within minutes. This page refreshes the status each time you open it.</p>}
          {refills.length > 0 && (
            <p className="text-xs text-sub">Last refill requested {dateTime(refills[0].created_at)}.</p>
          )}
        </section>
      </div>

      {['completed', 'partial'].includes(o.status) && (
        <section className="card flex flex-col gap-4 p-6">
          <div>
            <h2 className="text-lg font-bold">{review ? 'Your review' : 'How did we do?'}</h2>
            {!review && <p className="mt-1 text-sm text-muted">Rate this order — it takes 5 seconds and helps other customers.</p>}
          </div>
          {review ? (
            <div className="flex flex-col gap-2">
              <span className="text-2xl text-[#F5A524]" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}<span className="text-mist">{'★'.repeat(5 - review.rating)}</span></span>
              {review.body && <p className="text-muted">“{review.body}”</p>}
              <p className="text-xs text-sub">Thanks for your feedback 💖</p>
            </div>
          ) : (
            <ReviewForm orderId={o.id} />
          )}
        </section>
      )}
    </div>
  );
}
