import Link from 'next/link';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Terms of service' };

export default async function Terms() {
  const s = await getSettings();
  const name = s.site_name;
  const items = [
    ['Using the service', `${name} sells social media engagement services (followers, likes, views and similar). You must be at least 18, or have a parent’s permission, to use ${name}.`],
    ['Platform rules', 'Buying engagement is against the rules of most social platforms. Platforms may remove delivered followers, likes or views, or restrict accounts that use these services. You use the services at your own risk.'],
    ['Your links', 'You only provide public links or usernames. Never share your password. Accounts must stay public until an order completes, or the order may be marked partial.'],
    ['Wallet and refunds', 'Wallet funds can only be spent on services. Canceled orders are refunded in full to your wallet, and partial orders refund the undelivered part. Wallet balances are not withdrawable as cash unless the admin agrees.'],
    ['Refills', 'Only services marked “refill” can be refilled, and only during the stated refill period.'],
    ['Prohibited use', 'Do not use the services to harass people, impersonate others, promote illegal content or mislead people for money.'],
    ['Changes', `${name} may change prices, add or remove services, or update these terms at any time.`],
  ];
  return (
    <main className="mx-auto max-w-3xl px-5 py-16">
      <Link href="/" className="font-bold">← Back home</Link>
      <h1 className="mt-6 text-5xl font-extrabold tracking-tight">Terms of service</h1>
      <div className="mt-10 flex flex-col gap-8">
        {items.map(([t, d]) => (
          <section key={t}>
            <h2 className="text-2xl font-bold">{t}</h2>
            <p className="mt-2 leading-relaxed text-muted">{d}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
