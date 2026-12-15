'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

/** Quietly reloads the page data every few seconds while the tab is visible, so statuses update by themselves. */
export default function LiveRefresh({ every = 20, active = true }: { every?: number; active?: boolean }) {
  const router = useRouter();
  const [ago, setAgo] = useState(0);
  useEffect(() => {
    if (!active) return;
    let last = Date.now();
    const tick = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const s = Math.round((Date.now() - last) / 1000);
      if (s >= every) { last = Date.now(); router.refresh(); setAgo(0); } else setAgo(s);
    }, 1000);
    const onFocus = () => { last = Date.now(); router.refresh(); setAgo(0); };
    window.addEventListener('focus', onFocus);
    return () => { clearInterval(tick); window.removeEventListener('focus', onFocus); };
  }, [active, every, router]);
  if (!active) return null;
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-[#E7F6EE] px-3 py-1 text-xs font-bold text-[#1E6B45]" aria-live="off">
      <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1E6B45] opacity-60 motion-reduce:animate-none" /><span className="relative inline-flex h-2 w-2 rounded-full bg-[#1E6B45]" /></span>
      Live · updated {ago < 3 ? 'just now' : `${ago}s ago`}
    </span>
  );
}
