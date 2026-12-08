import Link from 'next/link';
import MassOrderForm from './MassOrderForm';
import PageSteps from '@/components/guide/PageSteps';

export const metadata = { title: 'Mass order' };

export default function MassOrderPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Mass order</h1>
        <p className="mt-1 text-muted">Place many orders at once — one per line. Find service IDs on the <Link href="/dashboard/services" className="font-bold">Services</Link> page.</p>
      </div>
      <PageSteps title="How mass orders work"
        steps={['Find each service’s ID on the Services page', 'Write one order per line: ID | link | quantity', 'Press “Place all orders” — each line is paid from your wallet', 'See every order in My orders']} />
      <MassOrderForm />
    </div>
  );
}
