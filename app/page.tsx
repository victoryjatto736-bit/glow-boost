import Link from 'next/link';
import { sql, num } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { int } from '@/lib/format';
import Icon from '@/components/Icon';
import Logo from '@/components/Logo';
import SiteHeader from '@/components/home/SiteHeader';
import HeroCard from '@/components/home/HeroCard';
import PriceCalculator, { type PublicService } from '@/components/home/PriceCalculator';

export const dynamic = 'force-dynamic';

const PLATFORMS = ['Instagram', 'TikTok', 'X (Twitter)', 'Facebook', 'YouTube', 'Telegram', 'Snapchat', 'Spotify', 'Threads', 'Audiomack'];

const FEATURES = [
  ['bolt', 'Instant auto start', 'Orders go straight to the provider the moment you pay — no waiting for anyone to approve.'],
  ['wallet', 'Naira wallet', 'Top up once with Paystack or Flutterwave and order as many times as you like.'],
  ['refresh', 'Refills & automatic refunds', 'Request refills on drops. Canceled or partial orders refund the difference to your wallet.'],
  ['chart', 'Live order tracking', 'See start count, what’s left and the status of every order in your dashboard.'],
  ['stack', 'Mass orders', 'Paste many links at once and place dozens of orders in one go.'],
  ['code', 'Reseller API', 'Plug every service into your own panel with a personal API key.'],
];

const FAQS = [
  ['Do you need my password?', 'Never. You only paste the public link to your profile or post. Make sure the account is public while the order runs.'],
  ['How fast does my order start?', 'Most services start automatically within minutes. Each service shows its own start time and speed in your dashboard.'],
  ['How do I pay?', 'Fund your wallet with Paystack or Flutterwave (card, bank transfer or USSD). Your balance updates as soon as the payment is confirmed.'],
  ['What if my order is canceled or only part is delivered?', 'You get money back automatically: the full amount for canceled orders, and the undelivered part for partial ones.'],
  ['What if followers drop?', 'Services marked with refill can be refilled for free from your Orders page during the refill period.'],
  ['Is this allowed by the platforms?', 'Paid engagement is against most platforms’ rules. Platforms can remove boosted followers or likes, and accounts that use these services can be restricted. Order at your own discretion.'],
];

async function loadData() {
  try {
    const services = await sql`
      SELECT id, name, platform, category, price, min_qty, max_qty, refill
      FROM services WHERE enabled = true AND price > 0 ORDER BY sort, platform, price LIMIT 300`;
    const stats = (await sql`
      SELECT (SELECT count(*) FROM users) AS users,
             (SELECT count(*) FROM orders WHERE status = 'completed') AS completed,
             (SELECT count(*) FROM services WHERE enabled = true) AS services`)[0];
    return {
      services: services.map((s) => ({ ...s, price: num(s.price) })) as PublicService[],
      stats: { users: num(stats.users), completed: num(stats.completed), services: num(stats.services) },
    };
  } catch {
    return { services: [] as PublicService[], stats: { users: 0, completed: 0, services: 0 } };
  }
}

export default async function Home() {
  const [settings, user, { services, stats }] = await Promise.all([getSettings(), getUser(), loadData()]);
  const name = settings.site_name;

  // Cheapest service per platform for the "starting from" cards.
  const fromPrice = new Map<string, number>();
  services.forEach((s) => {
    if (!fromPrice.has(s.platform) || s.price < (fromPrice.get(s.platform) as number)) fromPrice.set(s.platform, s.price);
  });

  return (
    <div className="overflow-x-clip">
      {settings.announcement && (
        <div className="bg-ink px-5 py-2.5 text-center text-sm font-semibold text-white">
          <Icon name="megaphone" size={16} className="mr-2 inline text-rose-light" />{settings.announcement}
        </div>
      )}
      <SiteHeader name={name} loggedIn={!!user} isAdmin={user?.role === 'admin'} />

      {/* HERO */}
      <section id="top" className="mx-auto grid max-w-6xl items-center gap-14 px-5 pb-20 pt-10 lg:grid-cols-[1.15fr_1fr] lg:pt-16">
        <div className="flex animate-fadeup flex-col gap-7">
          <span className="self-start rounded-full bg-petal px-4 py-2 text-xs font-bold uppercase tracking-wider text-rose-deep">
            Followers · Likes · Views · Comments
          </span>
          <h1 className="text-[44px] font-extrabold leading-[1.02] tracking-[-0.035em] sm:text-6xl lg:text-[72px]">
            Grow your socials,<br />the <span className="text-rose">pretty</span> way.
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted">
            Boost followers, likes and views on Instagram, TikTok, X, YouTube and more. Fund your wallet in seconds,
            place an order, and watch it start delivering on its own.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={user ? '/dashboard/new-order' : '/signup'} className="btn-primary px-7 py-4 text-base">
              Start boosting <Icon name="arrow" size={18} />
            </Link>
            <a href="#calculator" className="btn-ghost px-7 py-4 text-base">Check prices</a>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-muted">
            {['No password needed', 'Paystack & Flutterwave', 'Auto refunds'].map((t) => (
              <li key={t} className="flex items-center gap-2"><Icon name="check" size={18} className="text-rose" />{t}</li>
            ))}
          </ul>
        </div>
        <HeroCard />
      </section>

      {/* PLATFORM MARQUEE */}
      <section aria-label="Supported platforms" className="border-y border-line bg-white py-6">
        <div className="relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
          <div className="flex w-max animate-marquee gap-14 motion-reduce:animate-none">
            {[...PLATFORMS, ...PLATFORMS].map((p, i) => (
              <span key={i} aria-hidden={i >= PLATFORMS.length} className="whitespace-nowrap font-display text-2xl font-bold text-ink/80">{p}</span>
            ))}
          </div>
        </div>
      </section>

      {/* REAL STATS (only shown once there is something to show) */}
      {stats.completed > 0 && (
        <section className="mx-auto grid max-w-6xl gap-4 px-5 pt-16 sm:grid-cols-3">
          {[
            [int(stats.completed), 'orders completed'],
            [int(stats.users), 'customers'],
            [int(stats.services), 'services available'],
          ].map(([v, l]) => (
            <div key={l} className="card flex flex-col gap-1 p-6 text-center">
              <span className="font-display text-4xl font-extrabold tracking-tight text-rose">{v}</span>
              <span className="font-semibold text-muted">{l}</span>
            </div>
          ))}
        </section>
      )}

      {/* PLATFORM CARDS */}
      <section id="services" className="mx-auto max-w-6xl px-5 pt-20">
        <div className="flex flex-col gap-3">
          <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Everything you need to glow</h2>
          <p className="max-w-2xl text-lg text-muted">Pick a platform, choose the service, paste your link. That’s the whole job.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(fromPrice.size ? Array.from(fromPrice.keys()) : ['Instagram', 'TikTok', 'YouTube', 'X']).slice(0, 8).map((p) => (
            <a key={p} href="#calculator" className="group card flex flex-col gap-4 p-6 transition hover:-translate-y-1 hover:shadow-card">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-rose transition group-hover:bg-rose group-hover:text-white">
                <Icon name="sparkle" size={22} />
              </span>
              <span className="font-display text-2xl font-bold">{p}</span>
              <span className="text-sm font-semibold text-sub">
                {fromPrice.has(p) ? <>From <span className="text-rose-deep">₦{(fromPrice.get(p) as number).toLocaleString('en-NG')}</span> / 1k</> : 'Followers, likes, views'}
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="mx-auto max-w-6xl px-5 pt-24">
        <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">Three steps. That’s it.</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ['Create your account', 'Sign up free in under a minute — just your name, email and a password.'],
            ['Fund your wallet', 'Pay with card, bank transfer or USSD through Paystack or Flutterwave.'],
            ['Place your order', 'Choose a service, paste your link, and track it live until it’s delivered.'],
          ].map(([t, d], i) => (
            <li key={t} className="card relative flex flex-col gap-3 overflow-hidden p-7">
              <span aria-hidden className="absolute -right-3 -top-6 font-display text-[120px] font-extrabold leading-none text-petal">{i + 1}</span>
              <span className="relative font-display text-sm font-bold uppercase tracking-wider text-rose">Step {i + 1}</span>
              <h3 className="relative text-2xl font-bold">{t}</h3>
              <p className="relative leading-relaxed text-muted">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CALCULATOR */}
      <section id="calculator" className="mx-auto max-w-6xl px-5 pt-24">
        <div className="mb-8 flex flex-col gap-3">
          <h2 className="text-4xl font-extrabold tracking-tight sm:text-5xl">See your price before you sign up</h2>
          <p className="text-lg text-muted">Real prices, straight from our service list.</p>
        </div>
        <PriceCalculator services={services} />
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-6xl px-5 pt-24">
        <div className="rounded-[40px] bg-ink p-8 text-white sm:p-14">
          <h2 className="max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">Built for people who post with intention.</h2>
          <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([ic, t, d]) => (
              <div key={t} className="flex flex-col gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-plum text-rose-light"><Icon name={ic} size={22} /></span>
                <h3 className="text-xl font-bold">{t}</h3>
                <p className="leading-relaxed text-mist">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-5 pt-24">
        <h2 className="text-center text-4xl font-extrabold tracking-tight sm:text-5xl">Questions, answered</h2>
        <div className="mt-10 flex flex-col gap-3">
          {FAQS.map(([q, a]) => (
            <details key={q} className="group card p-6 open:shadow-card">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-bold">
                {q}
                <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-soft text-rose transition group-open:rotate-45">
                  <Icon name="plus" size={18} />
                </span>
              </summary>
              <p className="mt-3 leading-relaxed text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-24">
        <div className="relative overflow-hidden rounded-[40px] bg-rose p-10 text-center text-white sm:p-16">
          <div aria-hidden className="absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/10" />
          <div aria-hidden className="absolute -bottom-24 -right-10 h-80 w-80 rounded-full bg-white/10" />
          <h2 className="relative text-4xl font-extrabold tracking-tight sm:text-5xl">Ready for your glow‑up?</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-white/90">Create your free account and place your first order in minutes.</p>
          <Link href={user ? '/dashboard/new-order' : '/signup'} className="btn relative mt-8 bg-white px-8 py-4 text-base text-rose-deep hover:bg-petal">
            {user ? 'Place an order' : 'Create free account'}
          </Link>
        </div>
      </section>

      <footer className="bg-petal">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 py-10">
          <Logo name={name} />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
            <a href="#services">Services</a>
            <a href="#faq">FAQ</a>
            <Link href="/terms">Terms</Link>
            {settings.support_contact && <span className="text-muted">Support: {settings.support_contact}</span>}
          </nav>
          <p className="w-full text-sm text-sub">© {new Date().getFullYear()} {name}. Not affiliated with any social media platform.</p>
        </div>
      </footer>
    </div>
  );
}
