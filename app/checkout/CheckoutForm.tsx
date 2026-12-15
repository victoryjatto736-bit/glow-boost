'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { checkoutAction, previewCouponAction } from './actions';
import FormMessage from '@/components/FormMessage';
import Icon from '@/components/Icon';
import Step from '@/components/guide/Step';
import LinkHelp, { linkExample } from '@/components/guide/LinkHelp';

type Service = {
  id: number; name: string; platform: string; category: string; description: string | null;
  price: number; min_qty: number; max_qty: number; refill: boolean;
};

const fmt = (n: number) => '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function PayButton({ mode, children, className }: { mode: string; children: React.ReactNode; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name="mode" value={mode} disabled={pending} className={className}>
      {pending ? 'Please wait…' : children}
    </button>
  );
}

export default function CheckoutForm({ service, initialQty, initialLink, user, gateways, minDeposit }: {
  service: Service; initialQty: number; initialLink: string;
  user: { name: string; balance: number } | null;
  gateways: { id: string; name: string }[]; minDeposit: number;
}) {
  const [state, action] = useFormState(checkoutAction, undefined);
  const [qty, setQty] = useState(initialQty);
  const [link, setLink] = useState(initialLink);

  const subtotal = Math.round(((service.price * qty) / 1000) * 100) / 100;
  const [couponInput, setCouponInput] = useState('');
  const [coupon, setCoupon] = useState<{ code: string; percent: number } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const discount = coupon ? Math.max(0, Math.min(subtotal - 0.01, Math.round(subtotal * coupon.percent) / 100)) : 0;
  const charge = Math.round((subtotal - discount) * 100) / 100;

  async function applyCoupon() {
    if (!couponInput.trim()) return;
    setChecking(true); setCouponMsg(null);
    const r = await previewCouponAction(couponInput, service.id, qty).catch(() => null);
    setChecking(false);
    if (r && r.ok) { setCoupon({ code: r.code, percent: r.percent }); setCouponInput(r.code); }
    else { setCoupon(null); setCouponMsg(r && !r.ok ? r.error : 'Could not check that coupon. Try again.'); }
  }
  const qtyOk = Number.isInteger(qty) && qty >= service.min_qty && qty <= service.max_qty;
  const balance = user?.balance ?? 0;
  const enough = !!user && balance >= charge;
  const shortfall = Math.max(0, charge - balance);
  const payNow = Math.ceil(Math.max(shortfall, minDeposit));
  const here = `/checkout?service=${service.id}&qty=${qty}${link ? `&link=${encodeURIComponent(link)}` : ''}`;

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <input type="hidden" name="service" value={service.id} />

      <section className="flex flex-col gap-6">
        <div className="card flex flex-col gap-4 p-5 sm:p-6">
          <Step n={1} title="Check your service" hint="Make sure this is what you want. Tap Change to pick another." />
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-rose">{service.platform} · {service.category}</span>
              <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{service.name}</h1>
            </div>
            <Link href={`/services?platform=${encodeURIComponent(service.platform)}`} className="flex-none text-sm font-bold">Change</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 rounded-2xl bg-soft p-4 text-sm sm:grid-cols-4">
            {[['Per 1,000', fmt(service.price)], ['Min', service.min_qty.toLocaleString()], ['Max', service.max_qty.toLocaleString()], ['Refill', service.refill ? 'Yes' : 'No']].map(([k, v]) => (
              <div key={k} className="flex flex-col"><span className="font-semibold text-sub">{k}</span><span className="font-bold">{v}</span></div>
            ))}
          </div>
          {service.description && <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{service.description}</p>}
        </div>

        <div className="card flex flex-col gap-7 p-5 sm:p-6">
          <Step n={2} title="Paste your link" htmlFor="link" hint="The account or post must be public. Never share your password.">
            <input id="link" className="input" name="link" required value={link} onChange={(e) => setLink(e.target.value)}
              placeholder={linkExample(service.platform)} autoComplete="off" />
            <LinkHelp platform={service.platform} serviceName={service.name} />
          </Step>
          <Step n={3} title="Choose how many" htmlFor="quantity" hint={`Between ${service.min_qty.toLocaleString()} and ${service.max_qty.toLocaleString()}. Use − / + or tap a number.`}>
          <div className="flex flex-col gap-2">
            <div className="flex items-stretch gap-2">
              <button type="button" aria-label="Less" onClick={() => setQty((q) => Math.max(service.min_qty, q - 100))}
                className="btn-ghost w-12 flex-none px-0 text-xl">−</button>
              <input id="quantity" className="input text-center font-bold" type="number" name="quantity" inputMode="numeric" required
                min={service.min_qty} max={service.max_qty} value={qty} onChange={(e) => setQty(Math.max(0, Math.floor(Number(e.target.value) || 0)))} />
              <button type="button" aria-label="More" onClick={() => setQty((q) => Math.min(service.max_qty, q + 100))}
                className="btn-ghost w-12 flex-none px-0 text-xl">+</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {[100, 500, 1000, 2500, 5000, 10000].filter((p) => p >= service.min_qty && p <= service.max_qty).map((p) => (
                <button key={p} type="button" onClick={() => setQty(p)} className={qty === p ? 'chip-on' : 'chip-off'}>{p.toLocaleString()}</button>
              ))}
            </div>
            {!qtyOk && <span className="text-sm font-bold text-[#A3123F]">Choose between {service.min_qty.toLocaleString()} and {service.max_qty.toLocaleString()}.</span>}
          </div>
          </Step>
        </div>
      </section>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-3xl bg-ink p-6 text-white">
          <h2 className="text-lg font-bold">Summary</h2>
          <dl className="mt-4 flex flex-col gap-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-mist">Quantity</dt><dd className="font-semibold">{qty.toLocaleString()}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-mist">Price per 1,000</dt><dd className="font-semibold">{fmt(service.price)}</dd></div>
            {coupon && (
              <>
                <div className="flex justify-between gap-4"><dt className="text-mist">Subtotal</dt><dd className="font-semibold">{fmt(subtotal)}</dd></div>
                <div className="flex justify-between gap-4"><dt className="text-rose-light">Coupon {coupon.code} (−{coupon.percent}%)</dt><dd className="font-bold text-rose-light">−{fmt(discount)}</dd></div>
              </>
            )}
            {user && <div className="flex justify-between gap-4"><dt className="text-mist">Wallet balance</dt><dd className="font-semibold">{fmt(balance)}</dd></div>}
            <div className="flex items-end justify-between gap-4 border-t border-plum pt-3">
              <dt className="font-bold">Total</dt>
              <dd className="font-display text-3xl font-extrabold tracking-tight" aria-live="polite">{fmt(charge)}</dd>
            </div>
          </dl>
        </div>

        {user && (
          <div className="card flex flex-col gap-3 p-5">
            <label htmlFor="coupon" className="font-bold">Have a coupon code?</label>
            <input type="hidden" name="coupon" value={coupon?.code || ''} />
            <div className="flex gap-2">
              <input id="coupon" className="input min-w-0 flex-1 uppercase" value={couponInput} autoComplete="off" placeholder="e.g. GLOW10"
                onChange={(e) => { setCouponInput(e.target.value); if (coupon) setCoupon(null); setCouponMsg(null); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyCoupon(); } }} />
              {coupon ? (
                <button type="button" className="btn-ghost flex-none px-4" onClick={() => { setCoupon(null); setCouponInput(''); }}>Remove</button>
              ) : (
                <button type="button" className="btn-dark flex-none px-4" onClick={applyCoupon} disabled={checking || !couponInput.trim()}>{checking ? '…' : 'Apply'}</button>
              )}
            </div>
            {coupon && <p className="text-sm font-bold text-[#1E6B45]">✓ {coupon.percent}% off applied — you save {fmt(discount)}</p>}
            {couponMsg && <p className="text-sm font-semibold text-[#A3123F]" role="alert">{couponMsg}</p>}
          </div>
        )}

        <div className="card flex flex-col gap-3 p-5">
          <Step n={4} title={!user ? 'Log in to pay' : enough ? 'Confirm and pay' : 'Pay the difference'}
            hint={!user ? 'Create a free account or log in — your order is kept.' : enough ? 'The money comes from your wallet and your order starts right away.' : 'Pay by card, transfer or USSD. Your order is placed automatically after payment.'} />
          <FormMessage state={state} />
          {!user ? (
            <>
              <p className="text-sm text-muted">Log in or create a free account to pay. Your order details will be kept.</p>
              <Link href={`/signup?next=${encodeURIComponent(here)}`} className="btn-primary py-4">Create account &amp; continue</Link>
              <Link href={`/login?next=${encodeURIComponent(here)}`} className="btn-ghost py-3.5">I already have an account</Link>
            </>
          ) : enough ? (
            <>
              <PayButton mode="wallet" className="btn-primary py-4 text-base">
                <Icon name="wallet" size={18} />Pay {fmt(charge)} from wallet
              </PayButton>
              <p className="text-center text-xs text-sub">Your order starts as soon as you confirm.</p>
            </>
          ) : (
            <>
              <p className="rounded-2xl bg-soft p-3 text-sm text-muted">
                Your wallet is <strong className="text-ink">{fmt(shortfall)}</strong> short.
                {payNow > Math.ceil(shortfall) && <> The minimum top-up is ₦{minDeposit.toLocaleString('en-NG')}; the rest stays in your wallet.</>}
              </p>
              {gateways.length === 0 && <p className="text-sm font-semibold text-[#A3123F]">Payments are unavailable right now. Please contact support.</p>}
              {gateways.map((g, i) => (
                <PayButton key={g.id} mode={g.id} className={`${i === 0 ? 'btn-primary' : 'btn-ghost'} py-4 text-base`}>
                  <Icon name="shield" size={18} />Pay ₦{payNow.toLocaleString('en-NG')} with {g.name}
                </PayButton>
              ))}
              <p className="text-center text-xs text-sub">After payment your order is placed automatically.</p>
            </>
          )}
        </div>

        <ul className="flex flex-col gap-2 px-1 text-sm text-muted">
          {['No password needed', 'Starts automatically', 'Auto refund if canceled or partial'].map((t) => (
            <li key={t} className="flex items-center gap-2"><Icon name="check" size={16} className="text-rose" />{t}</li>
          ))}
        </ul>
      </aside>
    </form>
  );
}
