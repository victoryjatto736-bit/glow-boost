'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from './Icon';
import { logoutAction } from '@/app/(auth)/actions';

export type NavItem = { href: string; label: string; icon: string; exact?: boolean };

export default function AppShell({
  nav, siteName, userName, balance, badge, homeHref, children, topLink,
}: {
  nav: NavItem[]; siteName: string; userName: string; balance?: string; badge?: string; homeHref: string;
  topLink?: { href: string; label: string }; children: React.ReactNode;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (n: NavItem) => (n.exact ? path === n.href : path === n.href || path.startsWith(n.href + '/'));

  const sidebar = (
    <div className="flex h-full flex-col gap-8 px-4 py-6">
      <Link href="/" className="flex items-center gap-2.5 px-2 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark.png" alt="" width={40} height={40} className="h-10 w-10" />
        <span className="font-display text-xl font-extrabold tracking-tight">{siteName}</span>
        {badge && <span className="rounded-full bg-rose px-2.5 py-1 text-[11px] font-bold">{badge}</span>}
      </Link>
      <nav aria-label="Dashboard" className="flex flex-1 flex-col gap-1">
        {nav.map((n) => (
          <Link key={n.href} href={n.href} aria-current={active(n) ? 'page' : undefined}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 font-semibold transition ${
              active(n) ? 'bg-plum text-white' : 'text-mist hover:bg-plum/60 hover:text-white'}`}>
            <Icon name={n.icon} />{n.label}
          </Link>
        ))}
      </nav>
      <div className="flex flex-col gap-1 border-t border-plum pt-4">
        {topLink && (
          <Link href={topLink.href} className="flex items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-mist hover:bg-plum/60 hover:text-white">
            <Icon name="layers" />{topLink.label}
          </Link>
        )}
        <form action={logoutAction}>
          <button className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 font-semibold text-mist hover:bg-plum/60 hover:text-white">
            <Icon name="logout" />Log out
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-[264px] flex-none overflow-y-auto bg-ink lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button aria-label="Close menu" className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] overflow-y-auto bg-ink">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-blush/90 px-4 py-3 backdrop-blur sm:px-8">
          <div className="flex items-center gap-3">
            <button className="flex h-11 w-11 items-center justify-center rounded-2xl border border-line bg-white lg:hidden"
              aria-label="Open menu" onClick={() => setOpen(true)}>
              <Icon name="menu" />
            </button>
            <span className="hidden font-semibold text-sub sm:block">Hi, <span className="text-ink">{userName}</span></span>
          </div>
          <div className="flex items-center gap-2">
            {balance !== undefined && (
              <Link href="/dashboard/funds" className="flex items-center gap-2 rounded-full border-[1.5px] border-field bg-white py-1.5 pl-4 pr-1.5 font-bold">
                <span className="text-rose-deep">{balance}</span>
                <span className="rounded-full bg-rose px-3 py-1.5 text-xs text-white">+ Top up</span>
              </Link>
            )}
            <Link href={homeHref} className="flex h-11 w-11 items-center justify-center rounded-full bg-petal font-display font-extrabold text-rose-deep" aria-label="Account">
              {userName.charAt(0).toUpperCase()}
            </Link>
          </div>
        </header>
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
