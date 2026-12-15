import AppShell, { type NavItem } from '@/components/AppShell';
import { requireAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/settings';
import ProviderAlert from '@/components/admin/ProviderAlert';

export const dynamic = 'force-dynamic';

const NAV: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: 'home', exact: true },
  { href: '/admin/orders', label: 'Orders', icon: 'list' },
  { href: '/admin/users', label: 'Users', icon: 'users' },
  { href: '/admin/services', label: 'Services & pricing', icon: 'grid' },
  { href: '/admin/reports', label: 'Profit report', icon: 'chart' },
  { href: '/admin/payments', label: 'Payments', icon: 'wallet' },
  { href: '/admin/coupons', label: 'Coupons', icon: 'sparkle' },
  { href: '/admin/reviews', label: 'Reviews', icon: 'heart' },
  { href: '/admin/tickets', label: 'Tickets', icon: 'chat' },
  { href: '/admin/logs', label: 'Activity log', icon: 'receipt' },
  { href: '/admin/settings', label: 'Settings', icon: 'settings' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [admin, s] = await Promise.all([requireAdmin(), getSettings()]);
  return (
    <AppShell nav={NAV} siteName={s.site_name} badge="Admin" userName={admin.name.split(' ')[0]}
      homeHref="/admin/settings" topLink={{ href: '/dashboard', label: 'Customer view' }}>
      <ProviderAlert />
      {children}
    </AppShell>
  );
}
