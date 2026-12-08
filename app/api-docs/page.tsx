import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import SiteHeader from '@/components/home/SiteHeader';
import ApiDocs from '@/components/api/ApiDocs';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Reseller API',
  description: 'Connect your SMM panel to ElmaBoost. Standard API v2 — services, orders, status, refill and balance, with prices in naira.',
};

export default async function PublicApiDocs() {
  const [user, s] = await Promise.all([getUser(), getSettings()]);
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  return (
    <div className="min-h-screen">
      <SiteHeader name={s.site_name} loggedIn={!!user} isAdmin={user?.role === 'admin'} whatsapp={s.whatsapp} />
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-petal to-transparent" />
        <div className="mx-auto max-w-5xl px-5 pb-6 pt-10">
          <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-rose-deep">For resellers</span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Reseller API</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">Sell our services on your own SMM panel or app. Standard API — connect in about 5 minutes.</p>
        </div>
      </section>
      <main className="mx-auto max-w-5xl px-5 pb-24">
        <ApiDocs endpoint={`${site}/api/v2`} apiKey={user?.api_key || null} />
      </main>
    </div>
  );
}
