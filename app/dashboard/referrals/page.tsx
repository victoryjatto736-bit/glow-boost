import { requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { sql, num } from '@/lib/db';
import { naira, int, timeAgo } from '@/lib/format';
import CopyButton from '@/components/CopyButton';
import StatCard from '@/components/StatCard';
import PageSteps from '@/components/guide/PageSteps';
import Icon from '@/components/Icon';

export const metadata = { title: 'Refer & earn' };

const mask = (u: string) => (u.length <= 3 ? u[0] + '**' : u.slice(0, 2) + '•••' + u.slice(-1));

export default async function ReferralsPage() {
  const user = await requireUser();
  const s = await getSettings();
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.elmaboost.space').replace(/\/$/, '');
  const link = `${site}/signup?ref=${user.username}`;

  const [stats, people] = await Promise.all([
    sql`SELECT
          (SELECT count(*) FROM users WHERE referred_by = ${user.id}) AS invited,
          (SELECT count(DISTINCT p.user_id) FROM payments p JOIN users u ON u.id = p.user_id
             WHERE u.referred_by = ${user.id} AND p.status = 'success') AS funded,
          (SELECT COALESCE(sum(amount), 0) FROM transactions WHERE user_id = ${user.id} AND type = 'referral') AS earned`,
    sql`SELECT u.username, u.created_at,
          COALESCE((SELECT sum(t.amount) FROM transactions t WHERE t.user_id = ${user.id} AND t.type = 'referral'
                    AND t.description LIKE '%@' || u.username || ' %'), 0) AS earned
        FROM users u WHERE u.referred_by = ${user.id} ORDER BY u.id DESC LIMIT 50`,
  ]);
  const st = stats[0];
  const pct = s.referral_percent;
  const share = encodeURIComponent(`I boost my followers, likes and views on ${s.site_name} 💖 Sign up with my link: ${link}`);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Refer &amp; earn</h1>
        <p className="mt-1 text-muted">
          {pct > 0
            ? <>Invite friends and get <strong className="text-ink">{pct}% of every top-up</strong> they make — paid straight into your wallet, forever.</>
            : 'The referral program is paused right now. Your link still works and will earn again when it’s back.'}
        </p>
      </div>

      <section className="relative overflow-hidden rounded-[32px] bg-ink p-6 text-white sm:p-8">
        <div aria-hidden className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-rose/40 blur-3xl" />
        <div className="relative flex flex-col gap-4">
          <span className="text-xs font-bold uppercase tracking-wider text-rose-light">Your invite link</span>
          <code className="break-all rounded-2xl bg-plum px-4 py-3 font-mono text-sm font-bold">{link}</code>
          <div className="flex flex-wrap gap-2">
            <CopyButton text={link} label="Copy link" />
            <a href={`https://wa.me/?text=${share}`} target="_blank" rel="noopener noreferrer" className="btn bg-[#25D366] px-4 py-2 text-sm text-white hover:brightness-95">
              Share on WhatsApp
            </a>
            <a href={`https://twitter.com/intent/tweet?text=${share}`} target="_blank" rel="noopener noreferrer" className="btn border-[1.5px] border-white/40 px-4 py-2 text-sm text-white hover:bg-white/10">
              Share on X
            </a>
          </div>
          <p className="text-sm text-mist">Your code is <strong className="text-white">@{user.username}</strong> — friends can also type it when they sign up through your link.</p>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Friends invited" value={int(st.invited)} icon="users" />
        <StatCard label="Friends who topped up" value={int(st.funded)} icon="wallet" tone="petal" />
        <StatCard label="You’ve earned" value={naira(num(st.earned))} icon="chart" tone="ink" hint="Already added to your wallet" />
      </div>

      <PageSteps title="How it works" steps={[
        'Share your link with friends',
        'They create a free account with it',
        `Every time they top up, you get ${pct}% in your wallet`,
        'Spend it on orders like normal money',
      ]} />

      <section className="card overflow-hidden">
        <h2 className="px-6 pt-5 text-lg font-bold">Your referrals</h2>
        {people.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-3xl bg-petal text-rose-deep"><Icon name="users" size={26} /></span>
            <p className="font-bold">No referrals yet</p>
            <p className="max-w-xs text-sm text-muted">Share your link on your WhatsApp status or Instagram story to get started.</p>
          </div>
        ) : (
          <ul className="mt-3">
            {people.map((p) => (
              <li key={p.username} className="flex items-center justify-between gap-3 border-t border-line px-6 py-4">
                <span className="flex min-w-0 flex-col">
                  <span className="font-bold">@{mask(p.username)}</span>
                  <span className="text-xs text-sub">Joined {timeAgo(p.created_at)}</span>
                </span>
                <span className={`font-bold ${num(p.earned) > 0 ? 'text-[#1E6B45]' : 'text-sub'}`}>
                  {num(p.earned) > 0 ? `+${naira(num(p.earned))}` : 'No top-up yet'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
