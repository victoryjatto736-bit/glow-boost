import { requireUser } from '@/lib/auth';
import { enabledServices } from '@/lib/services';
import NewOrderForm from './NewOrderForm';

export const metadata = { title: 'New order' };

export default async function NewOrderPage({ searchParams }: { searchParams: { service?: string; qty?: string } }) {
  const [user, services] = await Promise.all([requireUser(), enabledServices()]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">New order</h1>
        <p className="mt-1 text-muted">Pick a platform and service, paste your link, and we’ll handle the rest.</p>
      </div>
      <NewOrderForm services={services} balance={user.balance}
        initialService={Number(searchParams.service) || undefined} initialQty={Number(searchParams.qty) || undefined} />
    </div>
  );
}
