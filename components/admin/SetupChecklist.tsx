import Link from 'next/link';
import { sql, num } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import Icon from '../Icon';

// Shows the admin what is still needed before the site can take real orders. Hides itself once everything is done.
export default async function SetupChecklist({ providerOk }: { providerOk: boolean }) {
  const s = await getSettings();
  const svc = (await sql`SELECT count(*) AS total, count(*) FILTER (WHERE enabled) AS live FROM services`)[0];
  const total = num(svc.total);
  const live = num(svc.live);
  const paystack = !!process.env.PAYSTACK_SECRET_KEY;
  const flutter = !!process.env.FLUTTERWAVE_SECRET_KEY;

  const items: { done: boolean; title: string; text: string; href?: string; cta?: string }[] = [
    { done: !!s.provider_key, title: 'Add your BlaqViral API key', text: 'Admin → Settings → Provider API. Orders can’t be sent without it.', href: '/admin/settings', cta: 'Open settings' },
    { done: providerOk, title: 'Provider connected', text: providerOk ? 'BlaqViral answered with your balance.' : 'Once the key is saved, this turns green when BlaqViral answers.' },
    { done: total > 0, title: 'Sync services', text: 'Pull the full service list and prices from BlaqViral.', href: '/admin/services', cta: 'Go to services' },
    { done: live > 0, title: 'Turn on services to sell', text: total > 0 ? `${live} of ${total} services are live. New ones start hidden.` : 'After syncing, switch on the ones you want customers to see.', href: '/admin/services?show=off', cta: 'Choose services' },
    { done: paystack || flutter, title: 'Connect payments', text: `${paystack ? 'Paystack ✓' : 'Paystack key missing'} · ${flutter ? 'Flutterwave ✓' : 'Flutterwave key missing'}. Keys go in Vercel → Environment Variables.` },
    { done: !!s.whatsapp, title: 'WhatsApp support number', text: s.whatsapp ? `Chat button opens +${s.whatsapp}.` : 'Add a number so customers can reach you.', href: '/admin/settings', cta: 'Set number' },
  ];
  const doneCount = items.filter((i) => i.done).length;
  if (doneCount === items.length) return null;

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-blush px-6 py-5">
        <div>
          <h2 className="text-xl font-bold">Finish setting up your store</h2>
          <p className="text-sm text-sub">{doneCount} of {items.length} done — customers can order once everything is green.</p>
        </div>
        <div className="h-2 w-40 overflow-hidden rounded-full bg-white">
          <div className="h-full rounded-full bg-rose" style={{ width: `${(doneCount / items.length) * 100}%` }} />
        </div>
      </div>
      <ul>
        {items.map((it) => (
          <li key={it.title} className="flex flex-wrap items-center gap-4 border-t border-line px-6 py-4 first:border-t-0">
            <span className={`flex h-8 w-8 flex-none items-center justify-center rounded-full ${it.done ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-soft text-sub'}`}>
              <Icon name={it.done ? 'check' : 'clock'} size={16} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={`font-bold ${it.done ? 'text-sub line-through' : ''}`}>{it.title}</span>
              <span className="text-sm text-muted">{it.text}</span>
            </span>
            {!it.done && it.href && <Link href={it.href} className="btn-ghost px-4 py-2 text-sm">{it.cta}</Link>}
          </li>
        ))}
      </ul>
    </section>
  );
}
