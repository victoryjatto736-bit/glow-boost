'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFormState } from 'react-dom';
import { placeOrderAction, type OrderState } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';
import Icon from '@/components/Icon';
import type { Svc } from '@/lib/services';

const fmt = (n: number) => '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const LINK_HINTS: Record<string, string> = {
  Instagram: 'https://instagram.com/username or a post link',
  TikTok: 'https://tiktok.com/@username or a video link',
  X: 'https://x.com/username or a post link',
  YouTube: 'https://youtube.com/@channel or a video link',
  Facebook: 'https://facebook.com/page or a post link',
  Telegram: 'https://t.me/channel',
};

export default function NewOrderForm({ services, balance, initialService, initialQty }: {
  services: Svc[]; balance: number; initialService?: number; initialQty?: number;
}) {
  const start = services.find((s) => s.id === initialService) || services[0];
  const platforms = useMemo(() => Array.from(new Set(services.map((s) => s.platform))), [services]);
  const [platform, setPlatform] = useState(start?.platform || '');
  const categories = useMemo(
    () => Array.from(new Set(services.filter((s) => s.platform === platform).map((s) => s.category))),
    [services, platform],
  );
  const [category, setCategory] = useState(start?.category || '');
  const [serviceId, setServiceId] = useState<number | undefined>(start?.id);
  const [search, setSearch] = useState('');
  const [qty, setQty] = useState<number>(initialQty || start?.min_qty || 1000);
  const [state, action] = useFormState<OrderState, FormData>(placeOrderAction, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) {
      const link = formRef.current?.querySelector<HTMLInputElement>('input[name=link]');
      if (link) link.value = '';
    }
  }, [state]);

  const searching = search.trim().length > 1;
  const list = searching
    ? services.filter((s) => `${s.id} ${s.name} ${s.category}`.toLowerCase().includes(search.toLowerCase()))
    : services.filter((s) => s.platform === platform && s.category === category);
  const svc = services.find((s) => s.id === serviceId) || list[0];
  const charge = svc ? (svc.price * qty) / 1000 : 0;
  const qtyOk = svc && qty >= svc.min_qty && qty <= svc.max_qty;
  const short = charge > balance;

  function choosePlatform(p: string) {
    setPlatform(p);
    setSearch('');
    const first = services.find((s) => s.platform === p);
    setCategory(first?.category || '');
    setServiceId(first?.id);
    if (first) setQty(Math.max(first.min_qty, Math.min(qty, first.max_qty)));
  }
  function chooseCategory(c: string) {
    setCategory(c);
    const first = services.find((s) => s.platform === platform && s.category === c);
    setServiceId(first?.id);
  }
  function chooseService(id: number) {
    setServiceId(id);
    const s = services.find((x) => x.id === id);
    if (s) {
      setPlatform(s.platform);
      setCategory(s.category);
      setQty((q) => Math.max(s.min_qty, Math.min(q, s.max_qty)));
    }
  }

  if (services.length === 0) {
    return <div className="card p-8 text-muted">No services are available yet. Please check back soon.</div>;
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <form ref={formRef} action={action} className="card flex flex-col gap-5 p-6">
        <FormMessage state={state} />
        {state?.ok && (
          <div className="-mt-2 flex gap-3 text-sm font-bold">
            <Link href="/dashboard/orders">View my orders →</Link>
          </div>
        )}

        <div className="relative">
          <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
          <input className="input pl-11" type="search" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search all services by name or ID" aria-label="Search services" />
        </div>

        {!searching && (
          <>
            <div role="group" aria-label="Platform" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {platforms.map((p) => (
                <button key={p} type="button" onClick={() => choosePlatform(p)}
                  className={`${p === platform ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>{p}</button>
              ))}
            </div>
            <label className="label">
              Category
              <select className="input" value={category} onChange={(e) => chooseCategory(e.target.value)}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
          </>
        )}

        <label className="label">
          Service {searching && <span className="font-medium text-sub">({list.length} found)</span>}
          <select className="input" name="service" value={svc?.id ?? ''} onChange={(e) => chooseService(Number(e.target.value))} required>
            {list.length === 0 && <option value="">No services match</option>}
            {list.map((s) => (
              <option key={s.id} value={s.id}>#{s.id} · {s.name} — {fmt(s.price)}/1k</option>
            ))}
          </select>
        </label>

        {svc && (
          <div className="grid gap-3 rounded-2xl bg-soft p-4 text-sm sm:grid-cols-4">
            {[
              ['Price / 1k', fmt(svc.price)],
              ['Min', svc.min_qty.toLocaleString()],
              ['Max', svc.max_qty.toLocaleString()],
              ['Refill', svc.refill ? 'Yes' : 'No'],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col"><span className="font-semibold text-sub">{k}</span><span className="font-bold">{v}</span></div>
            ))}
            {svc.description && <p className="whitespace-pre-line leading-relaxed text-muted sm:col-span-4">{svc.description}</p>}
          </div>
        )}

        <label className="label">
          Link
          <input className="input" name="link" required placeholder={LINK_HINTS[svc?.platform || ''] || 'Paste the profile or post link'} autoComplete="off" />
        </label>

        <div className="label">
          <label htmlFor="quantity">Quantity</label>
          <input id="quantity" className="input" type="number" name="quantity" inputMode="numeric" required
            min={svc?.min_qty} max={svc?.max_qty} value={qty} onChange={(e) => setQty(Math.max(0, Number(e.target.value) || 0))} />
          <div className="flex flex-wrap gap-2">
            {[100, 500, 1000, 2500, 5000, 10000].filter((p) => svc && p >= svc.min_qty && p <= svc.max_qty).map((p) => (
              <button key={p} type="button" onClick={() => setQty(p)} className={qty === p ? 'chip-on' : 'chip-off'}>{p.toLocaleString()}</button>
            ))}
          </div>
          {svc && !qtyOk && <span className="text-sm font-bold text-[#A3123F]">Must be between {svc.min_qty.toLocaleString()} and {svc.max_qty.toLocaleString()}.</span>}
        </div>

        <SubmitButton className="btn-primary py-4 text-base" pendingText="Placing order…">
          Place order · {fmt(charge)}
        </SubmitButton>
      </form>

      <aside className="flex flex-col gap-4">
        <div className="rounded-3xl bg-ink p-6 text-white">
          <span className="text-sm font-semibold text-mist">Order summary</span>
          <dl className="mt-4 flex flex-col gap-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-mist">Service</dt><dd className="text-right font-semibold">{svc?.name || '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-mist">Quantity</dt><dd className="font-semibold">{qty.toLocaleString()}</dd></div>
            <div className="flex justify-between"><dt className="text-mist">Wallet</dt><dd className="font-semibold">{fmt(balance)}</dd></div>
            <div className="flex justify-between border-t border-plum pt-3 text-base"><dt className="font-bold">Charge</dt><dd className="font-display text-2xl font-extrabold">{fmt(charge)}</dd></div>
          </dl>
          {short && (
            <Link href="/dashboard/funds" className="btn-primary mt-5 w-full">Top up {fmt(charge - balance)} more</Link>
          )}
        </div>
        <div className="card flex flex-col gap-3 p-6 text-sm leading-relaxed text-muted">
          <h2 className="text-lg font-bold text-ink">Before you order</h2>
          <p>• Make sure the account or post is <strong className="text-ink">public</strong>.</p>
          <p>• Don’t place a second order for the same link until the first one finishes.</p>
          <p>• Never share your password — only the link.</p>
          <p>• Canceled or partial orders refund to your wallet automatically.</p>
        </div>
      </aside>
    </div>
  );
}
