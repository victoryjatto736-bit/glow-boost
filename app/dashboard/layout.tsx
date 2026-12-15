import AppShell, { type NavItem } from '@/components/AppShell';
import { requireUser } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import { naira } from '@/lib/format';

export const dynamic = 'force-dynamic';

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Overview', icon: 'home', exact: true },
  { href: '/dashboard/new-order', label: 'New order', icon: 'plus' },
  { href: '/dashboard/mass-order', label: 'Mass order', icon: 'stack' },
  { href: '/dashboard/orders', label: 'My orders', icon: 'list' },
  { href: '/dashboard/services', label: 'Services', icon: 'grid' },
  { href: '/dashboard/funds', label: 'Add funds', icon: 'wallet' },
  { href: '/dashboard/transactions', label: 'Transactions', icon: 'receipt' },
  { href: '/dashboard/referrals', label: 'Refer & earn', icon: 'heart' },
  { href: '/dashboard/tickets', label: 'Support', icon: 'chat' },
  { href: '/dashboard/api', label: 'API', icon: 'code' },
  { href: '/dashboard/settings', label: 'Account', icon: 'user' },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [user, s] = await Promise.all([requireUser(), getSettings()]);
  return (
    <AppShell nav={NAV} siteName={s.site_name} userName={user.name.split(' ')[0]} balance={naira(user.balance)}
      homeHref="/dashboard/settings" topLink={user.role === 'admin' ? { href: '/admin', label: 'Admin panel' } : undefined}>
      {children}
    </AppShell>
  );
}
