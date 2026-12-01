'use client';
import { useEffect, useState } from 'react';
import Icon from '../Icon';

// Animated preview of the order flow (illustration, not live data).
const STEPS = [
  { label: 'Pending', cls: 'bg-[#FFF2DB] text-[#8A5300]', pct: 6 },
  { label: 'In progress', cls: 'bg-[#E6EEFC] text-[#1F4FA8]', pct: 58 },
  { label: 'Completed', cls: 'bg-[#E7F6EE] text-[#1E6B45]', pct: 100 },
];

export default function HeroCard() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { setI(2); return; }
    const t = setInterval(() => setI((x) => (x + 1) % STEPS.length), 2200);
    return () => clearInterval(t);
  }, []);
  const s = STEPS[i];
  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[48px] bg-gradient-to-br from-petal to-transparent blur-2xl" />
      <div className="animate-float rounded-[30px] border border-line bg-white p-7 shadow-glow">
        <div className="flex items-center justify-between">
          <span className="font-display text-xl font-bold">Your order</span>
          <span className={`rounded-full px-3 py-1 text-xs font-bold transition ${s.cls}`}>{s.label}</span>
        </div>
        <div className="mt-6 flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-rose"><Icon name="users" size={26} /></span>
          <div className="flex flex-col">
            <span className="font-bold">Instagram Followers</span>
            <span className="text-sm text-sub">1,000 · instagram.com/yourname</span>
          </div>
        </div>
        <div className="mt-6">
          <div className="h-3 overflow-hidden rounded-full bg-soft">
            <div className="h-full rounded-full bg-rose transition-all duration-700" style={{ width: `${s.pct}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-xs font-semibold text-sub">
            <span>Delivered {Math.round(s.pct * 10).toLocaleString()}</span>
            <span>{s.pct}%</span>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-2 text-center">
          {[['heart', 'Likes'], ['eye', 'Views'], ['chat', 'Comments']].map(([ic, l]) => (
            <span key={l} className="flex flex-col items-center gap-1 rounded-2xl bg-blush py-3 text-xs font-bold text-muted">
              <Icon name={ic} size={18} className="text-rose" />{l}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
