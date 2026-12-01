'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Logo from '../Logo';
import Icon from '../Icon';

export default function SiteHeader({ name, loggedIn, isAdmin }: { name: string; loggedIn: boolean; isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const links = [
    ['#features', 'Features'],
    ['#services', 'Services'],
    ['#calculator', 'Prices'],
    ['#api', 'API'],
    ['#faq', 'FAQ'],
  ];
  return (
    <header className={`sticky top-0 z-40 transition ${scrolled ? 'border-b border-line bg-blush/90 backdrop-blur' : ''}`}>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
        <Logo name={name} />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {links.map(([h, l]) => (
            <a key={h} href={h} className="rounded-full px-4 py-3 text-[15px] font-semibold text-muted hover:text-ink">{l}</a>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          {loggedIn ? (
            <Link href={isAdmin ? '/admin' : '/dashboard'} className="btn-dark">Go to dashboard</Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost">Log in</Link>
              <Link href="/signup" className="btn-dark">Sign up free</Link>
            </>
          )}
        </div>
        <button className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white md:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} />
        </button>
      </div>
      {open && (
        <div className="border-t border-line bg-white px-5 py-4 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map(([h, l]) => (
              <a key={h} href={h} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold text-muted">{l}</a>
            ))}
          </nav>
          <div className="mt-3 flex gap-2">
            {loggedIn ? (
              <Link href={isAdmin ? '/admin' : '/dashboard'} className="btn-dark flex-1">Go to dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost flex-1">Log in</Link>
                <Link href="/signup" className="btn-dark flex-1">Sign up</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
