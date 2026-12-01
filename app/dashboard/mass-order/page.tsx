import Link from 'next/link';
import MassOrderForm from './MassOrderForm';

export const metadata = { title: 'Mass order' };

export default function MassOrderPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Mass order</h1>
        <p className="mt-1 text-muted">Place many orders at once — one per line. Find service IDs on the <Link href="/dashboard/services" className="font-bold">Services</Link> page.</p>
      </div>
      <MassOrderForm />
    </div>
  );
}
