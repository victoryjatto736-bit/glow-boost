'use client';
import { useEffect, useState } from 'react';
import Icon from '../Icon';

export type FeedItem = { service: string; quantity: number; ago: string };

// Cycles through real, recently completed orders (no customer details are shown).
export default function LiveFeed({ items }: { items: FeedItem[] }) {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(true);
  useEffect(() => {
    if (items.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      setShow(false);
      setTimeout(() => { setI((x) => (x + 1) % items.length); setShow(true); }, 350);
    }, 3500);
    return () => clearInterval(t);
  }, [items.length]);
  if (items.length === 0) return null;
  const it = items[i];
  return (
    <div aria-live="polite" className={`flex items-center gap-3 rounded-2xl border border-line bg-white/90 px-4 py-3 shadow-card backdrop-blur transition duration-300 ${
      show ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
      <span className="relative flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-[#E7F6EE] text-[#1E6B45]">
        <Icon name="check" size={18} />
        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 animate-ping rounded-full bg-[#4BA37A] motion-reduce:animate-none" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-bold">{it.quantity.toLocaleString('en-NG')} · {it.service}</span>
        <span className="text-xs font-semibold text-sub">Delivered {it.ago}</span>
      </span>
    </div>
  );
}
