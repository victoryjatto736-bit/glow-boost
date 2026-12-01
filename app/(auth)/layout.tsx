import Logo from '@/components/Logo';
import Icon from '@/components/Icon';
import { getSettings } from '@/lib/settings';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings();
  return (
    <div className="flex min-h-screen flex-wrap">
      <div className="flex min-w-0 flex-[1_1_480px] flex-col px-6 py-8 sm:px-12">
        <Logo name={s.site_name} />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">{children}</div>
      </div>
      <aside className="relative hidden flex-[1_1_420px] overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div aria-hidden className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-rose/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-[#7E1340]/50 blur-3xl" />
        <div className="relative flex flex-col gap-4">
          <span className="self-start rounded-full bg-plum px-4 py-2 text-xs font-bold uppercase tracking-wider text-rose-light">
            Followers · Likes · Views
          </span>
          <h2 className="max-w-md text-5xl font-extrabold leading-[1.05] tracking-tight">
            Your glow‑up starts with one order.
          </h2>
        </div>
        <ul className="relative flex flex-col gap-5">
          {[
            ['bolt', 'Orders start automatically', 'Sent to the provider the moment you pay.'],
            ['wallet', 'Naira wallet', 'Top up with Paystack or Flutterwave.'],
            ['refresh', 'Automatic refunds', 'Canceled or partial orders refund the difference.'],
            ['shield', 'No password needed', 'You only ever share a public link.'],
          ].map(([icon, title, text]) => (
            <li key={title} className="flex gap-4">
              <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-plum text-rose-light">
                <Icon name={icon} />
              </span>
              <span className="flex flex-col">
                <span className="font-bold">{title}</span>
                <span className="text-sm text-mist">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
