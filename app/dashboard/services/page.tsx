import { enabledServices } from '@/lib/services';
import ServicesBrowser from '@/components/services/ServicesBrowser';
import PageSteps from '@/components/guide/PageSteps';

export const metadata = { title: 'Services' };

export default async function ServicesPage() {
  const services = await enabledServices();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Services</h1>
        <p className="mt-1 text-muted">Every service we offer, with prices per 1,000.</p>
      </div>
      <PageSteps title="How to order from this list" steps={['Pick a platform or search', 'Tap Order next to the service', 'Paste your link, choose how many, pay']} />
      <ServicesBrowser services={services} />
    </div>
  );
}
