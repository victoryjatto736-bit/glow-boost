'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';

export type PublicService = {
  id: number; name: string; platform: string; category: string; price: number; min_qty: number; max_qty: number; refill: boolean;
};

const fmt = (n: number) => '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function PriceCalculator({ services }: { services: PublicService[] }) {
  const platforms = useMemo(() => Array.from(new Set(services.map((s) => s.platform))), [services]);
  const [platform, setPlatform] = useState(platforms[0] || '');
  const list = services.filter((s) => s.platform === platform);
  const [serviceId, setServiceId] = useState<number | null>(list[0]?.id ?? null);
  const svc = list.find((s) => s.id === serviceId) || list[0];
  const [qty, setQty] = useState(1000);

  if (services.length === 0) {
    return (
      <div className="card p-8 text-center text-muted">
        Services are being set up. Check back soon or <Link href="/signup" className="font-bold">create your account</Link> now.
      </div>
    );
  }

  const valid = svc && qty >= svc.min_qty && qty <= svc.max_qty;
  const total = svc ? (svc.price * qty) / 1000 : 0;
  const presets = [100, 500, 1000, 5000, 10000].filter((p) => !svc || (p >= svc.min_qty && p <= svc.max_qty));

  return (
    <div className="grid gap-6 rounded-[32px] border border-line bg-white p-6 shadow-card sm:p-8 lg:grid-cols-[1.3fr_1fr]">
      <div className="flex flex-col gap-5">
        <div role="group" aria-label="Platform" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
          {platforms.map((p) => (
            <button key={p} type="button" onClick={() => { setPlatform(p); setServiceId(null); }}
              className={`${p === platform ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>{p}</button>
          ))}
        </div>
        <label className="label">
          Service
          <select className="input" value={svc?.id ?? ''} onChange={(e) => setServiceId(Number(e.target.value))}>
            {list.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="label">
          Quantity
          <input className="input" type="number" inputMode="numeric" value={qty} min={svc?.min_qty} max={svc?.max_qty}
            onChange={(e) => setQty(Math.max(0, Number(e.target.value) || 0))} />
        </label>
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button key={p} type="button" onClick={() => setQty(p)} className={qty === p ? 'chip-on' : 'chip-off'}>
              {p.toLocaleString()}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col justify-between gap-6 rounded-3xl bg-ink p-6 text-white">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-mist">You pay</span>
          <span className="font-display text-5xl font-extrabold tracking-tight" aria-live="polite">{fmt(total)}</span>
          {svc && (
            <span className="text-sm text-mist">
              {fmt(svc.price)} per 1,000 · min {svc.min_qty.toLocaleString()} · max {svc.max_qty.toLocaleString()}
              {svc.refill ? ' · refill available' : ''}
            </span>
          )}
          {svc && !valid && <span className="text-sm font-bold text-rose-light">Quantity must be between {svc.min_qty.toLocaleString()} and {svc.max_qty.toLocaleString()}.</span>}
        </div>
        <Link href={svc ? `/dashboard/new-order?service=${svc.id}&qty=${qty}` : '/signup'} className="btn-primary py-4">
          Order this now
        </Link>
      </div>
    </div>
  );
}
