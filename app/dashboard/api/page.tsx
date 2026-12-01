import { requireUser } from '@/lib/auth';
import CopyButton from '@/components/CopyButton';
import SubmitButton from '@/components/SubmitButton';
import { regenerateApiKeyAction } from '../actions';

export const metadata = { title: 'API' };

const ACTIONS: { name: string; params: string; response: string }[] = [
  { name: 'services', params: 'key, action=services', response: '[{"service":1,"name":"Instagram Followers","category":"Instagram","rate":"1500.00","min":"10","max":"100000","refill":true}]' },
  { name: 'add', params: 'key, action=add, service, link, quantity', response: '{"order":1042}' },
  { name: 'status', params: 'key, action=status, order (or orders=1,2,3)', response: '{"charge":"1500.00","start_count":"120","status":"In progress","remains":"400","currency":"NGN"}' },
  { name: 'refill', params: 'key, action=refill, order', response: '{"refill":"1"}' },
  { name: 'balance', params: 'key, action=balance', response: '{"balance":"25000.00","currency":"NGN"}' },
];

export default async function ApiPage() {
  const user = await requireUser();
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const endpoint = `${site}/api/v2`;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Reseller API</h1>
        <p className="mt-1 text-muted">Connect your own panel to our services. Standard SMM API format — POST form fields.</p>
      </div>
      <section className="card flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-muted">Endpoint</span>
          <div className="flex flex-wrap items-center gap-3">
            <code className="min-w-0 flex-1 break-all rounded-2xl bg-soft px-4 py-3 font-mono text-sm font-bold">{endpoint}</code>
            <CopyButton text={endpoint} />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold text-muted">Your API key</span>
          <div className="flex flex-wrap items-center gap-3">
            <code className="min-w-0 flex-1 break-all rounded-2xl bg-soft px-4 py-3 font-mono text-sm font-bold">{user.api_key || '—'}</code>
            {user.api_key && <CopyButton text={user.api_key} />}
            <form action={regenerateApiKeyAction}>
              <SubmitButton className="btn-ghost px-4 py-2 text-sm" pendingText="Generating…">Generate new key</SubmitButton>
            </form>
          </div>
          <p className="text-sm text-sub">Keep it secret. Generating a new key stops the old one working immediately.</p>
        </div>
      </section>
      <section className="card overflow-hidden">
        <h2 className="px-6 pt-5 text-lg font-bold">Actions</h2>
        <div className="mt-3 flex flex-col">
          {ACTIONS.map((a) => (
            <div key={a.name} className="grid gap-3 border-t border-line px-6 py-5 md:grid-cols-[160px_1fr]">
              <code className="font-mono text-base font-extrabold text-rose">{a.name}</code>
              <div className="flex min-w-0 flex-col gap-2 text-sm">
                <span><strong>Parameters:</strong> <span className="font-mono text-muted">{a.params}</span></span>
                <pre className="overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-mist">{a.response}</pre>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
