'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// Sticky "Start boosting" bar on phones once the hero has scrolled away.
export default function MobileCTA({ href, label }: { href: string; label: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const on = () => setShow(window.scrollY > 600);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <div className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 p-3 backdrop-blur transition md:hidden ${
      show ? 'translate-y-0' : 'pointer-events-none translate-y-full'}`}>
      <Link href={href} className="btn-primary w-full py-3.5">{label}</Link>
    </div>
  );
}
