import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { sql } from '@/lib/db';
import { timeAgo } from '@/lib/format';
import { reviewModerateAction } from '../actions';

export const metadata = { title: 'Reviews' };

export default async function ReviewsAdmin({ searchParams }: { searchParams: { tab?: string } }) {
  await requireAdmin();
  const tab = searchParams.tab === 'approved' ? 'approved' : 'pending';
  const [rows, counts] = await Promise.all([
    sql`SELECT r.*, u.username, o.service_name FROM reviews r JOIN users u ON u.id = r.user_id JOIN orders o ON o.id = r.order_id
        WHERE r.approved = ${tab === 'approved'} ORDER BY r.id DESC LIMIT 100`,
    sql`SELECT count(*) FILTER (WHERE NOT approved) AS pending, count(*) FILTER (WHERE approved) AS approved,
               COALESCE(round(avg(rating)::numeric, 1), 0) AS avg FROM reviews`,
  ]);
  const c = counts[0];
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Reviews</h1>
        <p className="mt-1 text-muted">Customers can rate an order once it’s delivered. Approved reviews show on the home page. Average rating: <strong className="text-ink">{String(c.avg)} ★</strong></p>
      </div>
      <nav className="flex gap-2">
        <Link href="/admin/reviews" className={tab === 'pending' ? 'chip-on' : 'chip-off'}>Waiting <span className="ml-1 opacity-70">{String(c.pending)}</span></Link>
        <Link href="/admin/reviews?tab=approved" className={tab === 'approved' ? 'chip-on' : 'chip-off'}>On the home page <span className="ml-1 opacity-70">{String(c.approved)}</span></Link>
      </nav>
      <section className="card overflow-hidden">
        {rows.length === 0 ? (
          <p className="p-8 text-center text-muted">{tab === 'pending' ? 'No reviews waiting. New ones will show up here.' : 'No approved reviews yet.'}</p>
        ) : (
          <ul>
            {rows.map((r, i) => (
              <li key={r.id} className={`flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-start ${i ? 'border-t border-line' : ''}`}>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-xl text-[#F5A524]" aria-label={`${r.rating} stars`}>{'★'.repeat(r.rating)}<span className="text-mist">{'★'.repeat(5 - r.rating)}</span></span>
                  {r.body ? <p className="text-ink">“{r.body}”</p> : <p className="text-sm italic text-sub">No comment</p>}
                  <span className="text-xs text-sub">@{r.username} · {r.service_name} · order #{r.order_id} · {timeAgo(r.created_at)}</span>
                </div>
                <form action={reviewModerateAction} className="flex flex-wrap gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  {r.approved
                    ? <button name="op" value="hide" className="btn-ghost px-4 py-2 text-sm">Hide from home page</button>
                    : <button name="op" value="approve" className="btn-primary px-4 py-2 text-sm">Show on home page</button>}
                  <button name="op" value="delete" className="btn-ghost px-4 py-2 text-sm text-[#A3123F]">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
