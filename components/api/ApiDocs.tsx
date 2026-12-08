import Link from 'next/link';
import CopyButton from '@/components/CopyButton';
import PageSteps from '@/components/guide/PageSteps';
import CodeTabs from './CodeTabs';
import ApiTester from './ApiTester';

type Param = [name: string, required: boolean, about: string];
const ACTIONS: { name: string; title: string; about: string; params: Param[]; response: string }[] = [
  {
    name: 'services', title: 'Get all services', about: 'Every service you can order, with its ID, price per 1,000 (₦) and limits. Import these into your panel.',
    params: [['key', true, 'Your API key'], ['action', true, 'services']],
    response: `[
  {
    "service": 97,
    "name": "Instagram Followers | Non Drop",
    "type": "Default",
    "platform": "Instagram",
    "category": "Instagram Followers",
    "rate": "2950.00",
    "min": "10",
    "max": "100000",
    "refill": true,
    "cancel": false
  }
]`,
  },
  {
    name: 'add', title: 'Place an order', about: 'Starts an order and charges your wallet straight away. Returns your order ID.',
    params: [['key', true, 'Your API key'], ['action', true, 'add'], ['service', true, 'Service ID from the services list'],
      ['link', true, 'Public link to the profile or post'], ['quantity', true, 'How many (between min and max)']],
    response: `{ "order": 1042 }`,
  },
  {
    name: 'status', title: 'Check an order', about: 'Progress of one order, or up to 100 at once with orders=1,2,3.',
    params: [['key', true, 'Your API key'], ['action', true, 'status'], ['order', false, 'One order ID'], ['orders', false, 'Several IDs, comma-separated (instead of order)']],
    response: `{
  "charge": "2950.00",
  "start_count": "1200",
  "status": "In progress",
  "remains": "400",
  "currency": "NGN"
}`,
  },
  {
    name: 'refill', title: 'Request a refill', about: 'For completed orders on services that have refill. Once every 24 hours per order.',
    params: [['key', true, 'Your API key'], ['action', true, 'refill'], ['order', true, 'Order ID']],
    response: `{ "refill": "18" }`,
  },
  {
    name: 'balance', title: 'Check your balance', about: 'Your wallet balance in naira.',
    params: [['key', true, 'Your API key'], ['action', true, 'balance']],
    response: `{ "balance": "25000.00", "currency": "NGN" }`,
  },
];

const STATUSES: [string, string][] = [
  ['Pending', 'Received, starting soon.'],
  ['In progress', 'Being delivered now.'],
  ['Completed', 'Fully delivered.'],
  ['Partial', 'Partly delivered — the rest is refunded to your wallet automatically.'],
  ['Canceled', 'Not delivered — fully refunded to your wallet automatically.'],
];

const ERRORS: [string, string][] = [
  ['Invalid API key', 'The key is wrong or was replaced. Copy it again from this page.'],
  ['Not enough balance. Please fund your wallet.', 'Top up your wallet, then try again.'],
  ['Quantity must be between …', 'Use a number inside the service’s min and max.'],
  ['That service is not available.', 'The service ID is wrong or switched off. Refresh your services list.'],
  ['Enter a valid link or username.', 'Send the full public link, e.g. https://instagram.com/yourname.'],
  ['Incorrect order ID', 'That order doesn’t exist on your account.'],
];

function CopyField({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-bold text-muted">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <code className="min-w-0 flex-1 break-all rounded-2xl bg-soft px-4 py-3 font-mono text-sm font-bold">{value}</code>
        <CopyButton text={value} />
      </div>
    </div>
  );
}

// The full API guide. Shown in the dashboard (with the customer's real key) and publicly (with a placeholder).
export default function ApiDocs({ endpoint, apiKey, keySlot }: {
  endpoint: string; apiKey?: string | null; keySlot?: React.ReactNode;
}) {
  const key = apiKey || 'YOUR_API_KEY';
  return (
    <div className="flex flex-col gap-6">
      <PageSteps title="Start in 3 steps" current={apiKey ? 1 : 0}
        steps={[apiKey ? 'Get your API key ✓' : 'Create a free account to get your API key',
          'Add us as a provider in your panel (URL + key below)', 'Import our services and start selling']} />

      <section className="card flex flex-col gap-5 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">1. Your connection details</h2>
          <p className="mt-1 text-sm text-muted">These two things are all your panel or script needs.</p>
        </div>
        <CopyField label="API URL" value={endpoint} />
        {apiKey ? (
          <div className="flex flex-col gap-2">
            <CopyField label="Your API key" value={apiKey} />
            {keySlot}
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-2xl bg-soft p-4">
            <p className="text-sm text-muted"><strong className="text-ink">Your API key</strong> appears here after you sign up — it’s free.</p>
            <div className="flex flex-wrap gap-2">
              <Link href="/signup?next=/dashboard/api" className="btn-primary">Create free account</Link>
              <Link href="/login?next=/dashboard/api" className="btn-ghost">Log in</Link>
            </div>
          </div>
        )}
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          {[['Format', 'Standard SMM API v2'], ['Method', 'POST (GET also works)'], ['Prices', 'Naira (₦) per 1,000']].map(([t, d]) => (
            <div key={t} className="rounded-2xl border border-line p-3"><dt className="font-semibold text-sub">{t}</dt><dd className="font-bold">{d}</dd></div>
          ))}
        </dl>
      </section>

      <section className="card flex flex-col gap-4 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">2. Connect your SMM panel</h2>
          <p className="mt-1 text-sm text-muted">Works with Perfect Panel, rental panels and any script that supports the standard API.</p>
        </div>
        <ol className="flex flex-col gap-3">
          {[
            ['Open your panel admin', 'Go to Settings → Providers (sometimes called “API providers”).'],
            ['Add a new provider', 'Paste the API URL and your API key from above, then save.'],
            ['Import services', 'Go to Services → Import, pick ElmaBoost, choose the services and set your own selling price.'],
            ['Fund your ElmaBoost wallet', 'Orders from your panel are paid from your wallet here, so keep it topped up.'],
          ].map(([t, d], i) => (
            <li key={t} className="flex items-start gap-3">
              <span aria-hidden className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-ink text-xs font-extrabold text-white">{i + 1}</span>
              <span className="flex min-w-0 flex-col"><span className="font-bold">{t}</span><span className="text-sm text-muted">{d}</span></span>
            </li>
          ))}
        </ol>
        <p className="rounded-2xl bg-soft p-3 text-sm text-muted">Writing your own code instead? Use the examples below — they already have your URL and key in them.</p>
      </section>

      {apiKey && (
        <section className="card flex flex-col gap-4 p-5 sm:p-6">
          <div>
            <h2 className="text-lg font-bold">3. Try it right here</h2>
            <p className="mt-1 text-sm text-muted">Send a real request with your key and see exactly what the API answers.</p>
          </div>
          <ApiTester endpoint={endpoint} apiKey={apiKey} />
        </section>
      )}

      <section className="card flex flex-col gap-4 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-bold">{apiKey ? '4' : '3'}. Copy-paste code</h2>
          <p className="mt-1 text-sm text-muted">Pick your language, tap Copy code, and run it.</p>
        </div>
        <CodeTabs endpoint={endpoint} apiKey={key} />
      </section>

      <section className="card overflow-hidden">
        <div className="px-5 pt-5 sm:px-6">
          <h2 className="text-lg font-bold">All actions</h2>
          <p className="mt-1 text-sm text-muted">Send <code className="font-mono font-bold text-ink">key</code> and <code className="font-mono font-bold text-ink">action</code> with every request, plus the fields listed.</p>
        </div>
        <div className="mt-3 flex flex-col">
          {ACTIONS.map((a) => (
            <details key={a.name} className="group border-t border-line px-5 py-4 sm:px-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                <span className="flex min-w-0 flex-col">
                  <code className="font-mono text-base font-extrabold text-rose">action={a.name}</code>
                  <span className="text-sm font-semibold text-muted">{a.title}</span>
                </span>
                <span aria-hidden className="text-xl text-rose transition group-open:rotate-45">＋</span>
              </summary>
              <div className="mt-4 flex min-w-0 flex-col gap-3 text-sm">
                <p className="text-muted">{a.about}</p>
                <div className="overflow-x-auto rounded-2xl border border-line">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-soft"><tr><th className="px-3 py-2">Field</th><th className="px-3 py-2">Needed?</th><th className="px-3 py-2">What it is</th></tr></thead>
                    <tbody>
                      {a.params.map(([n, r, d]) => (
                        <tr key={n} className="border-t border-line">
                          <td className="px-3 py-2 font-mono font-bold">{n}</td>
                          <td className="px-3 py-2">{r ? 'Yes' : 'Optional'}</td>
                          <td className="px-3 py-2 text-muted">{d}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <span className="font-bold">Example answer</span>
                <pre className="overflow-x-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-mist">{a.response}</pre>
              </div>
            </details>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card flex flex-col gap-3 p-5 sm:p-6">
          <h2 className="text-lg font-bold">Order statuses</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {STATUSES.map(([s, d]) => <li key={s}><strong>{s}</strong> <span className="text-muted">— {d}</span></li>)}
          </ul>
        </section>
        <section className="card flex flex-col gap-3 p-5 sm:p-6">
          <h2 className="text-lg font-bold">If you get an error</h2>
          <p className="text-sm text-muted">Errors come back as <code className="font-mono font-bold text-ink">{'{"error": "…"}'}</code>.</p>
          <ul className="flex flex-col gap-2 text-sm">
            {ERRORS.map(([e, d]) => <li key={e}><strong>{e}</strong> <span className="text-muted">— {d}</span></li>)}
          </ul>
        </section>
      </div>

      <section className="rounded-3xl bg-ink p-5 text-sm text-mist sm:p-6">
        <h2 className="text-lg font-bold text-white">Good to know</h2>
        <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-5">
          <li>Prices (<code className="font-mono">rate</code>) are in naira per 1,000 and can change — refresh your services list daily.</li>
          <li>Check order status every few minutes, not every second.</li>
          <li>Canceled and partial orders are refunded to your wallet automatically.</li>
          <li>Keep your key private. If it leaks, generate a new one — the old one stops working at once.</li>
          <li>Stuck? Tap the WhatsApp button and we’ll help you connect.</li>
        </ul>
      </section>
    </div>
  );
}
