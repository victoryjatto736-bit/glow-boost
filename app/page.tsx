import Link from 'next/link';
import { sql, num } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { timeAgo } from '@/lib/format';
import Icon from '@/components/Icon';
import Logo from '@/components/Logo';
import SiteHeader from '@/components/home/SiteHeader';
import SisterSite from '@/components/SisterSite';
import PlatformBadge from '@/components/PlatformBadge';
import HeroCard from '@/components/home/HeroCard';
import PriceCalculator, { type PublicService } from '@/components/home/PriceCalculator';
import PlatformShowcase from '@/components/home/PlatformShowcase';
import LiveFeed, { type FeedItem } from '@/components/home/LiveFeed';
import Reveal from '@/components/home/Reveal';
import RotatingWord from '@/components/home/RotatingWord';
import CountUp from '@/components/home/CountUp';
import MobileCTA from '@/components/home/MobileCTA';

export const dynamic = 'force-dynamic';

const PLATFORMS = ['Instagram', 'TikTok', 'X (Twitter)', 'Facebook', 'YouTube', 'Telegram', 'Snapchat', 'Spotify', 'Threads', 'Audiomack', 'Boomplay', 'LinkedIn'];

const FAQS = [
  ['Do you need my password?', 'Never. You only paste the public link to your profile or post. Make sure the account is public while the order runs.'],
  ['How fast does my order start?', 'Most services start automatically within minutes. Each service shows its own start time and speed in your dashboard.'],
  ['How do I pay?', 'Fund your wallet with Paystack or Flutterwave (card, bank transfer or USSD). Your balance updates as soon as the payment is confirmed.'],
  ['What if my order is canceled or only part is delivered?', 'You get money back automatically: the full amount for canceled orders, and the undelivered part for partial ones.'],
  ['What if followers drop?', 'Services marked with refill can be refilled for free from your Orders page during the refill period.'],
  ['Can I resell your services?', 'Yes. Every account gets a personal API key in the standard SMM panel format, so you can connect your own panel.'],
  ['Is this allowed by the platforms?', 'Paid engagement is against most platforms’ rules. Platforms can remove boosted followers or likes, and accounts that use these services can be restricted. Order at your own discretion.'],
];

async function loadReviews() {
  try {
    const [rows, agg] = await Promise.all([
      sql`SELECT r.rating, r.body, r.created_at, u.name, o.service_name, s.platform
          FROM reviews r JOIN users u ON u.id = r.user_id JOIN orders o ON o.id = r.order_id JOIN services s ON s.id = o.service_id
          WHERE r.approved = true ORDER BY (r.body IS NOT NULL) DESC, r.rating DESC, r.id DESC LIMIT 6`,
      sql`SELECT count(*) AS n, COALESCE(avg(rating), 0) AS avg FROM reviews WHERE approved = true`,
    ]);
    return { items: rows, count: num(agg[0].n), avg: Math.round(num(agg[0].avg) * 10) / 10 };
  } catch {
    return { items: [] as any[], count: 0, avg: 0 };
  }
}

async function loadData() {
  try {
    const [services, stats, recent] = await Promise.all([
      sql`SELECT id, name, platform, category, price, min_qty, max_qty, refill
          FROM services WHERE enabled = true AND price > 0 ORDER BY sort, platform, price LIMIT 400`,
      sql`SELECT (SELECT count(*) FROM users) AS users,
                 (SELECT count(*) FROM orders WHERE status = 'completed') AS completed,
                 (SELECT COALESCE(sum(quantity), 0) FROM orders WHERE status IN ('completed','partial')) AS delivered,
                 (SELECT count(*) FROM services WHERE enabled = true) AS services`,
      sql`SELECT service_name, quantity, updated_at FROM orders
          WHERE status = 'completed' AND updated_at > now() - interval '7 days' ORDER BY updated_at DESC LIMIT 12`,
    ]);
    const s = stats[0];
    return {
      services: services.map((r) => ({ ...r, price: num(r.price) })) as PublicService[],
      stats: { users: num(s.users), completed: num(s.completed), delivered: num(s.delivered), services: num(s.services) },
      feed: recent.map((r) => ({ service: r.service_name, quantity: r.quantity, ago: timeAgo(r.updated_at) })) as FeedItem[],
    };
  } catch {
    return { services: [] as PublicService[], stats: { users: 0, completed: 0, delivered: 0, services: 0 }, feed: [] as FeedItem[] };
  }
}

function SectionHead({ eyebrow, title, text, center = false }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={`flex flex-col gap-3 ${center ? 'items-center text-center' : ''}`}>
      <span className={`${center ? 'self-center' : 'self-start'} rounded-full bg-petal px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-rose-deep`}>
        {eyebrow}
      </span>
      <h2 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">{title}</h2>
      {text && <p className="max-w-2xl text-lg text-muted">{text}</p>}
    </div>
  );
}

export default async function Home() {
  const [settings, user, { services, stats, feed }, reviews] = await Promise.all([getSettings(), getUser(), loadData(), loadReviews()]);
  const name = settings.site_name;
  const startHref = user ? '/dashboard/new-order' : '/signup';
  const minPrice = services.length ? Math.min(...services.map((s) => s.price)) : 0;
  const platformCount = new Set(services.map((s) => s.platform)).size;

  return (
    <div className="overflow-x-clip">
      {settings.announcement && (
        <div className="bg-ink px-5 py-2.5 text-center text-sm font-semibold text-white">
          <Icon name="megaphone" size={16} className="mr-2 inline text-rose-light" />{settings.announcement}
        </div>
      )}
      <SiteHeader name={name} loggedIn={!!user} isAdmin={user?.role === 'admin'} whatsapp={settings.whatsapp} />

      {/* ───────── HERO ───────── */}
      <section id="top" className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <div className="absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full bg-petal blur-3xl" />
          <div className="absolute -right-32 top-20 h-[420px] w-[420px] rounded-full bg-[#F9D2E1] blur-3xl" />
          <div className="absolute inset-0 opacity-[0.35] [background-image:radial-gradient(#E9C3D2_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,#000,transparent_85%)]" />
        </div>
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
          <div className="flex animate-fadeup flex-col gap-7">
            <span className="flex items-center gap-2 self-start rounded-full border border-line bg-white/80 py-1.5 pl-1.5 pr-4 text-sm font-semibold text-muted backdrop-blur">
              <span className="rounded-full bg-rose px-2.5 py-1 text-xs font-bold text-white">New</span>
              Naira wallet · auto start · auto refunds
            </span>
            <h1 className="text-[44px] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[72px]">
              Get more <RotatingWord words={['followers', 'likes', 'views', 'subscribers', 'comments']} /><br />
              the <span className="italic">pretty</span> way.
            </h1>
            <p className="max-w-xl text-lg leading-relaxed text-muted">
              Boost Instagram, TikTok, X, YouTube and more from one soft little dashboard. Fund your wallet,
              paste a link, and watch your order start on its own.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={startHref} className="btn-primary px-7 py-4 text-base shadow-glow">
                Start boosting <Icon name="arrow" size={18} />
              </Link>
              <a href="#calculator" className="btn-ghost px-7 py-4 text-base">Check prices</a>
            </div>
            <dl className="flex flex-wrap gap-x-8 gap-y-3">
              {minPrice > 0 && (
                <div><dt className="text-xs font-bold uppercase tracking-wider text-sub">Prices from</dt>
                  <dd className="font-display text-2xl font-extrabold">₦{minPrice.toLocaleString('en-NG', { maximumFractionDigits: 0 })}<span className="text-sm font-semibold text-sub"> /1k</span></dd></div>
              )}
              {platformCount > 0 && (
                <div><dt className="text-xs font-bold uppercase tracking-wider text-sub">Platforms</dt>
                  <dd className="font-display text-2xl font-extrabold">{platformCount}</dd></div>
              )}
              <div><dt className="text-xs font-bold uppercase tracking-wider text-sub">Password needed</dt>
                <dd className="font-display text-2xl font-extrabold">Never</dd></div>
            </dl>
          </div>
          <div className="relative">
            <HeroCard />
            {feed.length > 0 && (
              <div className="mx-auto mt-6 w-full max-w-[360px] lg:absolute lg:-bottom-10 lg:-left-10 lg:mt-0">
                <LiveFeed items={feed} />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ───────── PLATFORM MARQUEE ───────── */}
      <section aria-label="Supported platforms" className="border-y border-line bg-white py-6">
        <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max animate-marquee items-center gap-12 motion-reduce:animate-none">
            {[...PLATFORMS, ...PLATFORMS].map((p, i) => (
              <span key={i} aria-hidden={i >= PLATFORMS.length} className="flex items-center gap-12 whitespace-nowrap font-display text-2xl font-bold text-ink/80">
                {p}<span className="text-rose">✦</span>
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── REAL STATS ───────── */}
      {stats.completed > 0 && (
        <section className="mx-auto grid max-w-6xl gap-4 px-5 pt-16 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [stats.completed, 'orders completed'],
            [stats.delivered, 'followers, likes & views delivered'],
            [stats.users, 'customers'],
            [stats.services, 'services live'],
          ].map(([v, l], i) => (
            <Reveal key={l as string} delay={i * 80}>
              <div className="card flex h-full flex-col gap-1 p-6">
                <span className="font-display text-4xl font-extrabold tracking-tight text-rose"><CountUp value={v as number} />+</span>
                <span className="font-semibold text-muted">{l}</span>
              </div>
            </Reveal>
          ))}
        </section>
      )}

      {/* ───────── BENTO FEATURES ───────── */}
      <section id="features" className="mx-auto max-w-6xl px-5 pt-24">
        <Reveal><SectionHead eyebrow="Inside your dashboard" title="Everything you need to grow, in one place." /></Reveal>
        <div className="mt-10 grid auto-rows-[minmax(220px,auto)] gap-4 md:grid-cols-6">
          {/* Wallet */}
          <Reveal className="md:col-span-3 md:row-span-2">
            <article className="relative flex h-full flex-col justify-between overflow-hidden rounded-[32px] bg-ink p-7 text-white">
              <div aria-hidden className="absolute -right-16 -top-16 h-60 w-60 rounded-full bg-rose/40 blur-2xl" />
              <div className="relative flex flex-col gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-plum text-rose-light"><Icon name="wallet" size={22} /></span>
                <h3 className="text-3xl font-extrabold">A naira wallet that refunds itself</h3>
                <p className="max-w-sm text-mist">Top up with Paystack or Flutterwave. Canceled or partly delivered orders put money straight back.</p>
              </div>
              <div className="relative mt-8 rounded-3xl bg-gradient-to-br from-rose to-[#7E1340] p-6 shadow-glow">
                <div className="flex items-center justify-between text-sm font-semibold text-white/80"><span>Wallet balance</span><Icon name="sparkle" /></div>
                <p className="mt-2 font-display text-4xl font-extrabold tracking-tight">₦ • • • • •</p>
                <div className="mt-6 grid grid-cols-3 gap-2 text-xs font-bold">
                  <span className="rounded-xl bg-white/15 px-3 py-2 text-center">Card</span>
                  <span className="rounded-xl bg-white/15 px-3 py-2 text-center">Transfer</span>
                  <span className="rounded-xl bg-white/15 px-3 py-2 text-center">USSD</span>
                </div>
              </div>
            </article>
          </Reveal>
          {/* Tracking */}
          <Reveal className="md:col-span-3" delay={80}>
            <article className="flex h-full items-center gap-6 rounded-[32px] border border-line bg-white p-7">
              <svg viewBox="0 0 36 36" className="h-24 w-24 flex-none -rotate-90" aria-hidden>
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#FCE1EA" strokeWidth="4" />
                <circle cx="18" cy="18" r="15.5" fill="none" stroke="#C2255C" strokeWidth="4" strokeLinecap="round" strokeDasharray="72 100" />
              </svg>
              <div className="flex flex-col gap-2">
                <h3 className="text-2xl font-bold">Live order tracking</h3>
                <p className="text-muted">Start count, what’s left and the status of every order — refreshed automatically.</p>
              </div>
            </article>
          </Reveal>
          {/* Auto start */}
          <Reveal className="md:col-span-3" delay={160}>
            <article className="flex h-full flex-col justify-between gap-6 rounded-[32px] bg-petal p-7">
              <div className="flex flex-col gap-2">
                <h3 className="text-2xl font-bold">Starts on its own</h3>
                <p className="text-muted">No waiting for anyone to approve. Your order goes to the provider the second you place it.</p>
              </div>
              <ol className="flex items-center gap-2 text-xs font-bold">
                {['Pay', 'Order', 'Sent', 'Delivering'].map((s, i) => (
                  <li key={s} className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1.5 ${i === 3 ? 'bg-rose text-white' : 'bg-white text-rose-deep'}`}>{s}</span>
                    {i < 3 && <Icon name="arrow" size={14} className="text-rose" />}
                  </li>
                ))}
              </ol>
            </article>
          </Reveal>
          {/* Mass order */}
          <Reveal className="md:col-span-2" delay={80}>
            <article className="flex h-full flex-col gap-4 rounded-[32px] border border-line bg-white p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-soft text-rose"><Icon name="stack" /></span>
              <h3 className="text-xl font-bold">Mass orders</h3>
              <pre className="overflow-hidden rounded-2xl bg-blush p-3 font-mono text-[11px] leading-relaxed text-muted">{'12 | instagram.com/you | 1000\n45 | tiktok.com/@you/… | 5000\n31 | youtube.com/@you | 500'}</pre>
            </article>
          </Reveal>
          {/* Refill */}
          <Reveal className="md:col-span-2" delay={160}>
            <article className="flex h-full flex-col gap-4 rounded-[32px] border border-line bg-white p-7">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-soft text-rose"><Icon name="refresh" /></span>
              <h3 className="text-xl font-bold">One-tap refills</h3>
              <p className="text-muted">Followers dropped? Refill eligible orders from your Orders page.</p>
            </article>
          </Reveal>
          {/* Support */}
          <Reveal className="md:col-span-2" delay={240}>
            <article className="flex h-full flex-col gap-3 rounded-[32px] border border-line bg-white p-7">
              <h3 className="text-xl font-bold">Real support</h3>
              <div className="flex flex-col gap-2 text-sm">
                <span className="self-start rounded-2xl rounded-bl-md bg-blush px-4 py-2 text-muted">My order hasn’t started 😥</span>
                <span className="self-end rounded-2xl rounded-br-md bg-rose px-4 py-2 text-white">On it — checking now 💗</span>
              </div>
              <p className="mt-auto text-sm text-muted">Open a ticket on any order and get answers in your dashboard.</p>
            </article>
          </Reveal>
        </div>
      </section>

      {/* ───────── PLATFORM SHOWCASE ───────── */}
      <section id="services" className="mx-auto max-w-6xl px-5 pt-24">
        <Reveal>
          <SectionHead eyebrow="Services" title="Pick your platform." text="Real services and real prices, straight from the live list." />
        </Reveal>
        <div className="mt-10">
          {services.length > 0 ? (
            <Reveal><PlatformShowcase services={services} /></Reveal>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {['Instagram', 'TikTok', 'YouTube', 'X (Twitter)'].map((p) => (
                <div key={p} className="card flex flex-col gap-4 p-6">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-rose"><Icon name="sparkle" size={22} /></span>
                  <span className="font-display text-2xl font-bold">{p}</span>
                  <span className="text-sm font-semibold text-sub">Followers, likes, views</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ───────── HOW IT WORKS ───────── */}
      <section id="how" className="mx-auto max-w-6xl px-5 pt-24">
        <Reveal><SectionHead eyebrow="How it works" title="Three steps. That’s it." center /></Reveal>
        <div className="relative mt-12 grid gap-6 md:grid-cols-3">
          <div aria-hidden className="absolute left-[16%] right-[16%] top-8 hidden h-0.5 bg-gradient-to-r from-petal via-rose/50 to-petal md:block" />
          {[
            ['user', 'Create your account', 'Sign up free in under a minute — just your name, email and a password.'],
            ['wallet', 'Fund your wallet', 'Pay with card, bank transfer or USSD through Paystack or Flutterwave.'],
            ['bolt', 'Place your order', 'Choose a service, paste your link, and track it live until it’s delivered.'],
          ].map(([ic, t, d], i) => (
            <Reveal key={t} delay={i * 120}>
              <div className="relative flex flex-col items-center gap-4 text-center">
                <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-white text-rose shadow-card ring-8 ring-blush">
                  <Icon name={ic} size={26} />
                  <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span>
                </span>
                <h3 className="text-2xl font-bold">{t}</h3>
                <p className="max-w-xs leading-relaxed text-muted">{d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ───────── CALCULATOR ───────── */}
      <section id="calculator" className="mx-auto max-w-6xl px-5 pt-24">
        <Reveal>
          <div className="mb-8"><SectionHead eyebrow="Price calculator" title="See your price before you sign up." /></div>
          <PriceCalculator services={services} />
        </Reveal>
      </section>

      {/* ───────── SAFETY ───────── */}
      <section className="mx-auto max-w-6xl px-5 pt-24">
        <Reveal>
          <div className="grid gap-8 rounded-[40px] bg-ink p-8 text-white sm:p-14 lg:grid-cols-[1fr_1.3fr]">
            <div className="flex flex-col gap-4">
              <span className="self-start rounded-full bg-plum px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-rose-light">Peace of mind</span>
              <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Safe by design.</h2>
              <p className="text-lg text-mist">We built {name} so you never have to hand over anything you’d regret.</p>
            </div>
            <ul className="grid gap-6 sm:grid-cols-2">
              {[
                ['shield', 'No passwords, ever', 'You only paste a public link or username.'],
                ['wallet', 'Secure payments', 'Card and bank details are handled by Paystack or Flutterwave, never stored here.'],
                ['refresh', 'Money-back by default', 'Canceled and partial orders refund your wallet automatically.'],
                ['eye', 'Honest about the risks', 'Platforms can remove boosted engagement — we tell you upfront.'],
              ].map(([ic, t, d]) => (
                <li key={t} className="flex gap-4">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-plum text-rose-light"><Icon name={ic} /></span>
                  <span className="flex flex-col gap-1"><span className="font-bold">{t}</span><span className="text-sm leading-relaxed text-mist">{d}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* ───────── RESELLER API ───────── */}
      <section id="api" className="mx-auto max-w-6xl px-5 pt-24">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <SectionHead eyebrow="For resellers" title="Run your own panel on top of ours."
              text="Every account gets a personal API key in the standard SMM format — services, add, status, refill and balance." />
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href={user ? '/dashboard/api' : '/signup'} className="btn-dark">Get your API key</Link>
              <Link href="/api-docs" className="btn-ghost">Read the API guide</Link>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="overflow-hidden rounded-[28px] bg-ink shadow-glow">
              <div className="flex items-center gap-2 border-b border-plum px-5 py-3">
                <span className="h-3 w-3 rounded-full bg-[#F7A8C4]" /><span className="h-3 w-3 rounded-full bg-[#E8CBD7]" /><span className="h-3 w-3 rounded-full bg-plum" />
                <span className="ml-2 font-mono text-xs text-mist">POST /api/v2</span>
              </div>
              <pre className="overflow-x-auto p-6 font-mono text-[13px] leading-relaxed text-mist">
{`key      = YOUR_API_KEY
action   = add
service  = 12
link     = https://instagram.com/you
quantity = 1000

`}<span className="text-rose-light">{`→ { "order": 1042 }`}</span>
              </pre>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ───────── REVIEWS ───────── */}
      {reviews.items.length > 0 && (
        <section id="reviews" className="mx-auto max-w-6xl px-5 pt-24">
          <Reveal>
            <SectionHead eyebrow="Reviews" title="Loved by creators."
              text={`${reviews.avg.toFixed(1)} out of 5 from ${reviews.count.toLocaleString()} verified order${reviews.count === 1 ? '' : 's'}.`} />
          </Reveal>
          <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reviews.items.map((r: any, i: number) => (
              <Reveal key={i} delay={i * 60}>
                <figure className="flex h-full flex-col gap-4 rounded-3xl border border-line bg-white p-6 shadow-card">
                  <span className="text-xl tracking-wide text-[#F5A524]" aria-label={`${r.rating} out of 5 stars`}>
                    {'★'.repeat(r.rating)}<span className="text-mist">{'★'.repeat(5 - r.rating)}</span>
                  </span>
                  <blockquote className="flex-1 text-lg leading-relaxed text-ink">
                    {r.body ? `“${r.body}”` : <span className="text-muted">Rated {r.rating} stars.</span>}
                  </blockquote>
                  <figcaption className="flex items-center gap-3">
                    <PlatformBadge platform={r.platform} size={36} />
                    <span className="flex min-w-0 flex-col">
                      <span className="font-bold">{String(r.name).split(' ')[0]}</span>
                      <span className="truncate text-xs text-sub">Verified order · {r.service_name}</span>
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* ───────── SISTER SITE ───────── */}
      <section className="mx-auto max-w-6xl px-5 pt-24">
        <Reveal><SisterSite /></Reveal>
      </section>

      {/* ───────── FAQ ───────── */}
      <section id="faq" className="mx-auto max-w-3xl px-5 pt-24">
        <Reveal><SectionHead eyebrow="FAQ" title="Questions, answered" center /></Reveal>
        <div className="mt-10 flex flex-col gap-3">
          {FAQS.map(([q, a], i) => (
            <Reveal key={q} delay={i * 40}>
              <details className="group card p-6 open:shadow-card">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">
                  {q}
                  <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-soft text-rose transition group-open:rotate-45">
                    <Icon name="plus" size={18} />
                  </span>
                </summary>
                <p className="mt-3 leading-relaxed text-muted">{a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ───────── CTA ───────── */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <div className="relative overflow-hidden rounded-[40px] bg-gradient-to-br from-rose via-[#B01F55] to-[#7E1340] p-10 text-center text-white sm:p-16">
            <div aria-hidden className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
            <div aria-hidden className="absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-white/10" />
            <h2 className="relative text-4xl font-extrabold tracking-tight sm:text-6xl">Ready for your glow‑up?</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/90">Create your free account and place your first order in minutes.</p>
            <div className="relative mt-8 flex flex-wrap justify-center gap-3">
              <Link href={startHref} className="btn bg-white px-8 py-4 text-base text-rose-deep hover:bg-petal">
                {user ? 'Place an order' : 'Create free account'}
              </Link>
              <a href="#calculator" className="btn border-[1.5px] border-white/50 px-8 py-4 text-base text-white hover:bg-white/10">See prices</a>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ───────── FOOTER ───────── */}
      <footer className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="flex flex-col gap-4">
            <Logo name={name} />
            <p className="max-w-xs text-sm leading-relaxed text-muted">Followers, likes and views for every platform — with a naira wallet and automatic refunds.</p>
          </div>
          {[
            ['Product', [['/services', 'All services'], ['#calculator', 'Prices'], ['/api-docs', 'Reseller API']]],
            ['Account', [['/signup', 'Sign up'], ['/login', 'Log in'], ['/dashboard', 'Dashboard']]],
            ['Help', [['#faq', 'FAQ'], ['/terms', 'Terms'], ['/dashboard/tickets', 'Support']]],
          ].map(([h, links]) => (
            <nav key={h as string} aria-label={h as string} className="flex flex-col gap-3 text-sm">
              <span className="font-bold">{h as string}</span>
              {(links as string[][]).map(([href, l]) => (
                <a key={l} href={href} className="font-semibold text-muted hover:text-rose">{l}</a>
              ))}
            </nav>
          ))}
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-6 text-sm text-sub">
            <span>© {new Date().getFullYear()} {name}. Not affiliated with any social media platform.</span>
            {settings.support_contact && <span>Support: {settings.support_contact}</span>}
          </div>
        </div>
      </footer>

      <MobileCTA href={startHref} label={user ? 'Place an order' : 'Start boosting — it’s free'} />
    </div>
  );
}
