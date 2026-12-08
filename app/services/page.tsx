import Link from 'next/link';
import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { enabledServices } from '@/lib/services';
import SiteHeader from '@/components/home/SiteHeader';
import ServicesBrowser from '@/components/services/ServicesBrowser';
import Icon from '@/components/Icon';
import PageSteps from '@/components/guide/PageSteps';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Services & prices' };

export default async function PublicServices({ searchParams }: { searchParams: { platform?: string } }) {
  const [user, s] = await Promise.all([getUser(), getSettings()]);
  const services = await enabledServices().catch(() => []);
  const platforms = new Set(services.map((x) => x.platform)).size;

  return (
    <div className="min-h-screen">
      <SiteHeader name={s.site_name} loggedIn={!!user} isAdmin={user?.role === 'admin'} whatsapp={s.whatsapp} />
      <section className="relative">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-petal to-transparent" />
        <div className="mx-auto max-w-6xl px-5 pb-6 pt-10">
          <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-rose-deep">Services &amp; prices</span>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight sm:text-5xl">Everything we can boost</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted">
            {services.length > 0
              ? `${services.length.toLocaleString()} live services across ${platforms} platforms. Prices are per 1,000 — tap Order to check out.`
              : 'Our service list is being set up. Check back very soon.'}
          </p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-muted">
            {['No password needed', 'Starts automatically', 'Auto refunds'].map((t) => (
              <span key={t} className="flex items-center gap-2"><Icon name="check" size={16} className="text-rose" />{t}</span>
            ))}
          </div>
        </div>
      </section>
      <main className="mx-auto max-w-6xl px-5 pb-24">
        {services.length > 0 && (
          <div className="mb-5">
            <PageSteps title="How to order"
              steps={['Pick a platform or search for a service', 'Tap Order next to the one you want', 'Paste your link and choose how many', 'Create a free account and pay — it starts automatically']} />
          </div>
        )}
        {services.length > 0 ? (
          <ServicesBrowser services={services} initialPlatform={searchParams.platform} />
        ) : (
          <div className="card flex flex-col items-center gap-4 p-10 text-center">
            <p className="text-muted">No services yet. Create your account now so you’re ready when they go live.</p>
            <Link href="/signup" className="btn-primary">Create free account</Link>
          </div>
        )}
      </main>
    </div>
  );
}
