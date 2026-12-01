'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { WhatsAppGlyph } from './home/SiteHeader';

// Floating WhatsApp chat button shown on every page.
export default function WhatsAppButton({ number }: { number: string }) {
  const path = usePathname();
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setHint(true), 4000);
    const h = setTimeout(() => setHint(false), 10000);
    return () => { clearTimeout(t); clearTimeout(h); };
  }, []);

  if (!number) return null;
  // On the home page, sit above the sticky "Start boosting" bar on phones.
  const lift = path === '/' ? 'bottom-24 md:bottom-6' : 'bottom-5 md:bottom-6';
  const text = encodeURIComponent('Hi! I have a question about my order.');

  return (
    <div className={`fixed right-4 z-40 flex items-center gap-3 md:right-6 ${lift}`}>
      <span className={`hidden rounded-2xl bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-card transition duration-300 sm:block ${
        hint ? 'translate-x-0 opacity-100' : 'pointer-events-none translate-x-2 opacity-0'}`}>
        Need help? Chat with us 💬
      </span>
      <a href={`https://wa.me/${number}?text=${text}`} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp"
        className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,0.6)] transition hover:scale-105">
        <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-[#25D366] opacity-30 motion-reduce:animate-none" />
        <span className="relative"><WhatsAppGlyph size={28} /></span>
      </a>
    </div>
  );
}
