import { requireAdmin } from '@/lib/auth';
import { sql, num } from '@/lib/db';
import { naira, int, dateTime } from '@/lib/format';
import CopyButton from '@/components/CopyButton';
import CouponForm from './CouponForm';
import { couponToggleAction } from '../actions';

export const metadata = { title: 'Coupons' };

export default async function CouponsPage() {
  await requireAdmin();
  const rows = await sql`SELECT c.*, COALESCE((SELECT sum(discount) FROM coupon_redemptions r WHERE r.code = c.code), 0) AS given
                         FROM coupons c ORDER BY c.created_at DESC`;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Coupons</h1>
        <p className="mt-1 text-muted">Give customers a % off their order. They type the code at checkout. Share codes on your Instagram, TikTok or WhatsApp status.</p>
      </div>
      <CouponForm />
      <section className="card overflow-hidden">
        <h2 className="px-6 pt-5 text-lg font-bold">Your coupons</h2>
        {rows.length === 0 ? (
          <p className="px-6 pb-6 pt-2 text-muted">No coupons yet. Create your first one above.</p>
        ) : (
          <ul className="mt-3">
            {rows.map((c) => {
              const expired = c.expires_at && new Date(c.expires_at).getTime() < Date.now();
              const full = c.max_uses != null && c.used_count >= c.max_uses;
              const live = c.active && !expired && !full;
              return (
                <li key={c.code} className="flex flex-col gap-3 border-t border-line px-6 py-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded-xl bg-soft px-3 py-1 font-mono text-base font-extrabold text-rose-deep">{c.code}</code>
                      <span className="font-bold">{num(c.percent)}% off</span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${live ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-[#F1ECEE] text-[#5A3848]'}`}>
                        {live ? 'Live' : !c.active ? 'Paused' : expired ? 'Expired' : 'Used up'}
                      </span>
                    </div>
                    <span className="text-xs text-sub">
                      Used {int(c.used_count)}{c.max_uses != null ? ` / ${int(c.max_uses)}` : ''} times · {naira(num(c.given))} discount given
                      {num(c.min_order) > 0 ? ` · min order ${naira(num(c.min_order))}` : ''}
                      {c.once_per_user ? ' · once per customer' : ''}
                      {c.expires_at ? ` · ends ${dateTime(c.expires_at)}` : ''}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <CopyButton text={c.code} label="Copy" />
                    <form action={couponToggleAction}>
                      <input type="hidden" name="code" value={c.code} />
                      <button name="op" value="toggle" className="btn-ghost px-4 py-2 text-sm">{c.active ? 'Pause' : 'Turn on'}</button>
                    </form>
                    {c.used_count === 0 && (
                      <form action={couponToggleAction}>
                        <input type="hidden" name="code" value={c.code} />
                        <button name="op" value="delete" className="btn-ghost px-4 py-2 text-sm text-[#A3123F]">Delete</button>
                      </form>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
