'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import Icon from '../Icon';
import type { PublicService } from './PriceCalculator';

const fmt = (n: number) => '₦' + n.toLocaleString('en-NG', { maximumFractionDigits: 2 });

// Tabs per platform showing that platform's cheapest live services with real prices.
export default function PlatformShowcase({ services }: { services: PublicService[] }) {
  const platforms = useMemo(() => {
    const counts = new Map<string, number>();
    services.forEach((s) => counts.set(s.platform, (counts.get(s.platform) || 0) + 1));
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).map(([p, n]) => ({ p, n }));
  }, [services]);
  const [active, setActive] = useState(platforms[0]?.p || '');

  if (platforms.length === 0) return null;
  const list = services.filter((s) => s.platform === active).sort((a, b) => a.price - b.price).slice(0, 6);
  const count = platforms.find((x) => x.p === active)?.n || 0;

  return (
    <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
      <div role="tablist" aria-label="Platforms" className="no-scrollbar flex max-w-full gap-2 overflow-x-auto lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {platforms.map(({ p, n }) => (
          <button key={p} role="tab" aria-selected={p === active} type="button" onClick={() => setActive(p)}
            className={`flex flex-none items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left font-bold transition ${
              p === active ? 'bg-ink text-white shadow-glow' : 'border border-line bg-white text-ink hover:border-rose'}`}>
            <span>{p}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-xs ${p === active ? 'bg-plum text-rose-light' : 'bg-soft text-rose-deep'}`}>{n}</span>
          </button>
        ))}
      </div>
      <div role="tabpanel" className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-5">
          <div>
            <h3 className="text-2xl font-bold">{active}</h3>
            <p className="text-sm text-sub">{count} services · cheapest shown first</p>
          </div>
          <Link href={`/services?platform=${encodeURIComponent(active)}`} className="btn-ghost px-4 py-2 text-sm">See all <Icon name="arrow" size={16} /></Link>
        </div>
        <ul>
          {list.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4 first:border-t-0">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-semibold">{s.name}</span>
                <span className="text-xs text-sub">
                  Min {s.min_qty.toLocaleString()} · Max {s.max_qty.toLocaleString()}{s.refill ? ' · Refill' : ''}
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="text-right">
                  <span className="block font-display text-lg font-extrabold text-rose-deep">{fmt(s.price)}</span>
                  <span className="block text-[11px] font-semibold text-sub">per 1,000</span>
                </span>
                <Link href={`/checkout?service=${s.id}`} className="btn-primary px-4 py-2 text-sm">Order</Link>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
