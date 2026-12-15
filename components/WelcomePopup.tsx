'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Icon from './Icon';

type Kind = 'welcome' | 'back';

function readPopupCookie(): { kind: Kind; name: string } | null {
  const raw = document.cookie.split('; ').find((c) => c.startsWith('gb_popup='));
  if (!raw) return null;
  // Clear it straight away so the pop-up shows only once.
  document.cookie = 'gb_popup=; path=/; max-age=0; samesite=lax';
  const [kind, name = ''] = decodeURIComponent(raw.slice('gb_popup='.length)).split('|');
  return kind === 'welcome' || kind === 'back' ? { kind, name } : null;
}

/** Pop-up shown once right after a customer signs up or logs in. */
export default function WelcomePopup({ siteName, message, whatsapp }: { siteName: string; message?: string; whatsapp?: string }) {
  const [data, setData] = useState<{ kind: Kind; name: string } | null>(null);
  const [closing, setClosing] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);

  const pathname = usePathname();
  // Check on first load AND after every page change: logging in moves to the dashboard without a full reload.
  useEffect(() => {
    const found = readPopupCookie();
    if (found) setData(found);
    // A short second look in case the cookie lands just after the page switches.
    const t = setTimeout(() => { const again = readPopupCookie(); if (again) setData(again); }, 600);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    if (!data) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function close() {
    setClosing(true);
    setTimeout(() => { setData(null); setClosing(false); }, 200);
  }

  if (!data) return null;
  const isNew = data.kind === 'welcome';
  const first = data.name || 'there';

  return (
    <div className={`fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center sm:p-6 ${closing ? 'popup-out' : 'popup-in'}`}>
      <button aria-label="Close" tabIndex={-1} onClick={close} className="absolute inset-0 h-full w-full cursor-default bg-ink/60 backdrop-blur-sm" />
      <div role="dialog" aria-modal="true" aria-labelledby="welcome-title"
        className="popup-card relative flex max-h-[90vh] w-full max-w-md flex-col overflow-y-auto rounded-[28px] bg-white shadow-glow">
        <div className="relative overflow-hidden bg-gradient-to-br from-rose to-rose-deep px-6 pb-7 pt-8 text-white">
          <div aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/15" />
          <div aria-hidden className="absolute -bottom-16 left-8 h-32 w-32 rounded-full bg-white/10" />
          <button ref={closeRef} onClick={close} aria-label="Close"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30">
            <Icon name="close" size={18} />
          </button>
          <span aria-hidden className="text-4xl">{isNew ? '🎉' : '💖'}</span>
          <h2 id="welcome-title" className="mt-2 text-3xl font-extrabold tracking-tight">
            {isNew ? `Welcome to ${siteName}, ${first}!` : `Welcome back, ${first}!`}
          </h2>
          <p className="mt-1 text-white/90">
            {isNew ? 'Your account is ready. Here’s how to get your first boost:' : 'Good to see you again. Ready for your next boost?'}
          </p>
        </div>

        <div className="flex flex-col gap-4 p-6">
          {message && (
            <div className="flex items-start gap-3 rounded-2xl bg-petal p-4 text-sm font-semibold text-rose-deep">
              <Icon name="megaphone" size={18} className="mt-0.5 flex-none" />
              <p className="whitespace-pre-line">{message}</p>
            </div>
          )}

          {isNew ? (
            <ol className="flex flex-col gap-3">
              {[
                ['wallet', 'Add money to your wallet', 'Card, bank transfer or USSD — or pay at checkout.'],
                ['grid', 'Choose a service & paste your link', 'Followers, likes, views and more. No password needed.'],
                ['chart', 'Watch it grow', 'Track every order live in My orders.'],
              ].map(([icon, t, d], i) => (
                <li key={t} className="flex items-start gap-3">
                  <span className="flex h-10 w-10 flex-none items-center justify-center rounded-2xl bg-soft text-rose-deep"><Icon name={icon} size={18} /></span>
                  <span className="flex min-w-0 flex-col">
                    <span className="font-bold"><span className="text-rose">{i + 1}.</span> {t}</span>
                    <span className="text-sm text-muted">{d}</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {([
                ['/dashboard/new-order', 'plus', 'New order'],
                ['/dashboard/orders', 'list', 'My orders'],
                ['/dashboard/funds', 'wallet', 'Add funds'],
                ['/services', 'grid', 'Services'],
              ] as const).map(([href, icon, t]) => (
                <Link key={href} href={href} onClick={close}
                  className="flex items-center gap-2 rounded-2xl border border-line p-3 font-bold text-ink no-underline hover:border-rose/40 hover:bg-blush">
                  <Icon name={icon} size={18} className="text-rose" />{t}
                </Link>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {isNew ? (
              <>
                <Link href="/dashboard/funds" onClick={close} className="btn-primary py-3.5"><Icon name="wallet" size={18} />Add funds now</Link>
                <Link href="/services" onClick={close} className="btn-ghost py-3">Browse services first</Link>
              </>
            ) : (
              <button onClick={close} className="btn-primary py-3.5">Let’s go</button>
            )}
          </div>

          {whatsapp && (
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer"
              className="text-center text-sm font-semibold text-sub hover:text-rose">
              Questions? Chat with us on WhatsApp →
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
