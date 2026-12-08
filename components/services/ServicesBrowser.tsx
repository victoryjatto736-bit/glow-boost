'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import type { Svc } from '@/lib/services';

const fmt = (n: number) => '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ServicesBrowser({ services, initialPlatform }: { services: Svc[]; initialPlatform?: string }) {
  const platforms = useMemo(() => ['All', ...Array.from(new Set(services.map((s) => s.platform)))], [services]);
  const [platform, setPlatform] = useState(initialPlatform && services.some((s) => s.platform === initialPlatform) ? initialPlatform : 'All');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'default' | 'cheap' | 'pricey'>('default');

  const list = services
    .filter((s) => platform === 'All' || s.platform === platform)
    .filter((s) => !q || `${s.id} ${s.name} ${s.category}`.toLowerCase().includes(q.toLowerCase()));
  if (sort === 'cheap') list.sort((a, b) => a.price - b.price);
  if (sort === 'pricey') list.sort((a, b) => b.price - a.price);

  const groups = new Map<string, Svc[]>();
  list.forEach((s) => groups.set(s.category, [...(groups.get(s.category) || []), s]));

  return (
    <div className="flex flex-col gap-5">
      <div className="card flex flex-col gap-4 p-4">
        <div role="group" aria-label="Platform" className="no-scrollbar flex gap-2 overflow-x-auto">
          {platforms.map((p) => (
            <button key={p} type="button" onClick={() => setPlatform(p)} className={`${p === platform ? 'chip-on' : 'chip-off'} whitespace-nowrap`}>{p}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="relative min-w-0 flex-[1_1_260px]">
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
            <input className="input pl-11" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services" aria-label="Search services" />
          </div>
          <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as any)} aria-label="Sort">
            <option value="default">Recommended</option>
            <option value="cheap">Price: low to high</option>
            <option value="pricey">Price: high to low</option>
          </select>
        </div>
      </div>

      {groups.size === 0 && <p className="card p-10 text-center text-muted">No services match your search.</p>}

      {Array.from(groups.entries()).map(([cat, items]) => (
        <section key={cat} className="card overflow-hidden">
          <h2 className="border-b border-line bg-blush px-5 py-3 text-base font-bold">{cat}</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="table-head"><tr><th className="th">ID</th><th className="th">Service</th><th className="th">Per 1k</th><th className="th">Min / Max</th><th className="th">Refill</th><th className="th"><span className="sr-only">Order</span></th></tr></thead>
              <tbody>
                {items.map((s) => (
                  <tr key={s.id} className="border-t border-line">
                    <td className="td font-bold">{s.id}</td>
                    <td className="td max-w-[360px]">
                      <span className="font-semibold">{s.name}</span>
                      {s.description && (
                        <details className="mt-1 text-xs text-sub">
                          <summary className="cursor-pointer font-bold text-rose">Details</summary>
                          <p className="mt-1 whitespace-pre-line leading-relaxed">{s.description}</p>
                        </details>
                      )}
                    </td>
                    <td className="td font-bold text-rose-deep">{fmt(s.price)}</td>
                    <td className="td">{s.min_qty.toLocaleString()} / {s.max_qty.toLocaleString()}</td>
                    <td className="td">{s.refill ? <Icon name="check" className="text-[#1E6B45]" /> : <span className="text-sub">—</span>}</td>
                    <td className="td"><Link href={`/checkout?service=${s.id}`} className="btn-primary px-4 py-2 text-xs">Order</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
