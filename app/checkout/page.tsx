import Link from 'next/link';
import { sql, num } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import Logo from '@/components/Logo';
import Icon from '@/components/Icon';
import CheckoutForm from './CheckoutForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Checkout' };

export default async function CheckoutPage({ searchParams }: { searchParams: { service?: string; qty?: string; link?: string } }) {
  const [user, s] = await Promise.all([getUser(), getSettings()]);
  const id = Number(searchParams.service);
  const row = id ? (await sql`
    SELECT id, name, platform, category, description, price, min_qty, max_qty, refill
    FROM services WHERE id = ${id} AND enabled = true`)[0] : null;

  const gateways = [
    s.paystack_enabled && { id: 'paystack', name: 'Paystack' },
    s.flutterwave_enabled && { id: 'flutterwave', name: 'Flutterwave' },
  ].filter(Boolean) as { id: string; name: string }[];

  return (
    <div className="min-h-screen bg-blush">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4">
          <Logo name={s.site_name} />
          <span className="flex items-center gap-2 text-sm font-semibold text-sub"><Icon name="shield" size={18} className="text-rose" />Secure checkout</span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-8 sm:py-12">
        <ol aria-label="Steps" className="mb-8 flex flex-wrap items-center gap-2 text-sm font-bold">
          {['Choose service', 'Checkout', 'Delivering'].map((t, i) => (
            <li key={t} className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${i === 0 ? 'bg-rose text-white' : i === 1 ? 'bg-ink text-white' : 'bg-white text-sub ring-1 ring-line'}`}>
                {i === 0 ? <Icon name="check" size={14} /> : i + 1}
              </span>
              <span className={i === 1 ? 'text-ink' : 'text-sub'}>{t}</span>
              {i < 2 && <span className="mx-1 h-px w-6 bg-line" aria-hidden />}
            </li>
          ))}
        </ol>

        {!row ? (
          <div className="card flex flex-col items-center gap-4 p-10 text-center">
            <h1 className="page-title">Pick a service first</h1>
            <p className="max-w-md text-muted">That service isn’t available. Choose one from the services list to continue.</p>
            <Link href="/services" className="btn-primary">Browse services</Link>
          </div>
        ) : (
          <CheckoutForm
            service={{ ...row, price: num(row.price) }}
            initialQty={Number(searchParams.qty) || Math.max(row.min_qty, Math.min(1000, row.max_qty))}
            initialLink={searchParams.link || ''}
            user={user ? { name: user.name.split(' ')[0], balance: user.balance } : null}
            gateways={gateways}
            minDeposit={s.min_deposit}
          />
        )}
      </main>
    </div>
  );
}
