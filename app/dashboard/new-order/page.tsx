import { requireUser } from '@/lib/auth';
import { enabledServices } from '@/lib/services';
import NewOrderForm from './NewOrderForm';
import PageSteps from '@/components/guide/PageSteps';

export const metadata = { title: 'New order' };

export default async function NewOrderPage({ searchParams }: { searchParams: { service?: string; qty?: string } }) {
  const [user, services] = await Promise.all([requireUser(), enabledServices()]);
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">New order</h1>
        <p className="mt-1 text-muted">Follow the numbered steps below — it takes about a minute.</p>
      </div>
      <PageSteps title="Ordering in 4 steps" current={0}
        steps={['Choose your service', 'Paste your link & quantity', 'Check out and pay', 'Track it in My orders']} />
      <NewOrderForm services={services} balance={user.balance}
        initialService={Number(searchParams.service) || undefined} initialQty={Number(searchParams.qty) || undefined} />
    </div>
  );
}
