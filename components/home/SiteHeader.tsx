'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import Logo from '../Logo';
import Icon from '../Icon';

const LINKS = [
  ['#features', 'Features', 'sparkle', 'Everything inside your dashboard'],
  ['#services', 'Services', 'grid', 'Platforms and live prices'],
  ['#calculator', 'Prices', 'wallet', 'Work out your cost'],
  ['#api', 'API', 'code', 'For resellers'],
  ['#faq', 'FAQ', 'chat', 'Questions, answered'],
] as const;

export default function SiteHeader({ name, loggedIn, isAdmin, whatsapp }: {
  name: string; loggedIn: boolean; isAdmin: boolean; whatsapp?: string;
}) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 10);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // Lock page scroll and allow Escape to close while the phone menu is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
  }, [open]);

  const dash = isAdmin ? '/admin' : '/dashboard';

  return (
    <>
      <header className={`sticky top-0 z-40 transition ${scrolled ? 'border-b border-line bg-blush/90 backdrop-blur' : ''}`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4">
          <Logo name={name} />
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {LINKS.map(([h, l]) => (
              <a key={h} href={h} className="rounded-full px-4 py-3 text-[15px] font-semibold text-muted hover:text-ink">{l}</a>
            ))}
          </nav>
          <div className="hidden items-center gap-2 md:flex">
            {loggedIn ? (
              <Link href={dash} className="btn-dark">Go to dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="btn-ghost">Log in</Link>
                <Link href="/signup" className="btn-dark">Sign up free</Link>
              </>
            )}
          </div>
          <button className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white shadow-card md:hidden"
            aria-label="Open menu" aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(true)}>
            <Icon name="menu" />
          </button>
        </div>
      </header>

      {/* Phone menu: full-screen overlay that slides in over the page */}
      <div id="mobile-menu" role="dialog" aria-modal="true" aria-label="Menu" aria-hidden={!open}
        className={`fixed inset-0 z-50 md:hidden ${open ? '' : 'pointer-events-none'}`}>
        <button aria-label="Close menu" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}
          className={`absolute inset-0 bg-ink/40 backdrop-blur-sm transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'}`} />
        <div className={`absolute inset-y-0 right-0 flex w-full max-w-sm flex-col overflow-y-auto bg-blush shadow-2xl transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'}`}>
          <div className="flex items-center justify-between px-5 py-4">
            <Logo name={name} />
            <button aria-label="Close menu" tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}
              className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white">
              <Icon name="close" />
            </button>
          </div>

          <div className="relative mx-5 mt-2 overflow-hidden rounded-3xl bg-ink p-5 text-white">
            <div aria-hidden className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-rose/50 blur-2xl" />
            <p className="relative font-display text-2xl font-extrabold leading-tight">Ready to glow?</p>
            <p className="relative mt-1 text-sm text-mist">Fund your wallet and place your first order in minutes.</p>
            <Link href={loggedIn ? `${dash === '/admin' ? '/admin' : '/dashboard/new-order'}` : '/signup'} tabIndex={open ? 0 : -1}
              onClick={() => setOpen(false)} className="btn-primary relative mt-4 w-full">
              {loggedIn ? 'Place an order' : 'Start boosting — free'} <Icon name="arrow" size={18} />
            </Link>
          </div>

          <nav aria-label="Mobile" className="mt-4 flex flex-col gap-1 px-3">
            {LINKS.map(([h, l, ic, sub], i) => (
              <a key={h} href={h} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)}
                style={{ transitionDelay: open ? `${80 + i * 40}ms` : '0ms' }}
                className={`flex items-center gap-4 rounded-2xl px-3 py-3 transition duration-300 hover:bg-white ${
                  open ? 'translate-x-0 opacity-100' : 'translate-x-4 opacity-0'}`}>
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-2xl bg-white text-rose shadow-card">
                  <Icon name={ic} />
                </span>
                <span className="flex flex-1 flex-col">
                  <span className="text-lg font-bold text-ink">{l}</span>
                  <span className="text-sm text-sub">{sub}</span>
                </span>
                <Icon name="arrow" size={18} className="text-sub" />
              </a>
            ))}
          </nav>

          <div className="mt-auto flex flex-col gap-3 p-5">
            {whatsapp && (
              <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" tabIndex={open ? 0 : -1}
                className="flex items-center gap-3 rounded-2xl border border-line bg-white p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#25D366] text-white"><WhatsAppGlyph /></span>
                <span className="flex flex-col"><span className="font-bold">Chat on WhatsApp</span><span className="text-sm text-sub">We reply fast</span></span>
              </a>
            )}
            {loggedIn ? (
              <Link href={dash} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className="btn-dark w-full py-4">Go to dashboard</Link>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link href="/login" tabIndex={open ? 0 : -1} className="btn-ghost py-4">Log in</Link>
                <Link href="/signup" tabIndex={open ? 0 : -1} className="btn-dark py-4">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export function WhatsAppGlyph({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" />
      <path d="M9 9.2c.2 2.6 2.2 4.8 4.8 5.3l1-1.2 2 .9-.3 1.4c-3.8.4-8-3.6-7.6-7.6l1.4-.3.9 2z" fill="currentColor" stroke="none" />
    </svg>
  );
}
