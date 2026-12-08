'use client';
import { useState } from 'react';
import Icon from '@/components/Icon';

type Field = { name: string; label: string; placeholder: string; type?: string };
const ACTIONS: Record<string, { label: string; hint: string; fields: Field[] }> = {
  balance: { label: 'Check balance', hint: 'Safe to try — just shows your wallet balance.', fields: [] },
  services: { label: 'List services', hint: 'Safe to try — returns every service with its ID and price.', fields: [] },
  status: { label: 'Order status', hint: 'Safe to try — enter one of your order numbers.', fields: [{ name: 'order', label: 'Order ID', placeholder: 'e.g. 1042', type: 'number' }] },
  add: {
    label: 'Place an order', hint: 'Careful — this places a REAL order and charges your wallet.',
    fields: [
      { name: 'service', label: 'Service ID', placeholder: 'e.g. 97', type: 'number' },
      { name: 'link', label: 'Link', placeholder: 'https://instagram.com/yourname' },
      { name: 'quantity', label: 'Quantity', placeholder: 'e.g. 100', type: 'number' },
    ],
  },
  refill: { label: 'Request refill', hint: 'For completed orders on services with refill.', fields: [{ name: 'order', label: 'Order ID', placeholder: 'e.g. 1042', type: 'number' }] },
};

// Lets a logged-in customer send a real request to the API from the browser and see the reply.
export default function ApiTester({ endpoint, apiKey }: { endpoint: string; apiKey: string }) {
  const [action, setAction] = useState('balance');
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string; note?: string } | null>(null);
  const a = ACTIONS[action];

  async function send() {
    setBusy(true);
    setResult(null);
    try {
      const fd = new FormData();
      fd.set('key', apiKey);
      fd.set('action', action);
      a.fields.forEach((f) => fd.set(f.name, values[f.name] || ''));
      const res = await fetch(endpoint, { method: 'POST', body: fd });
      const data = await res.json();
      let note: string | undefined;
      let shown = data;
      if (Array.isArray(data) && data.length > 3) {
        note = `${data.length} services returned — showing the first 3.`;
        shown = data.slice(0, 3);
      }
      setResult({ ok: !data?.error, text: JSON.stringify(shown, null, 2), note });
    } catch {
      setResult({ ok: false, text: 'Could not reach the API. Check your connection and try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Choose an action" className="no-scrollbar flex max-w-full gap-2 overflow-x-auto pb-1">
        {Object.entries(ACTIONS).map(([k, v]) => (
          <button key={k} type="button" onClick={() => { setAction(k); setResult(null); }}
            className={`${k === action ? 'chip-on' : 'chip-off'} whitespace-nowrap`} aria-pressed={k === action}>{v.label}</button>
        ))}
      </div>
      <p className={`rounded-2xl px-4 py-3 text-sm font-semibold ${action === 'add' ? 'bg-[#FFE1E8] text-[#A3123F]' : 'bg-soft text-muted'}`}>{a.hint}</p>
      {a.fields.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {a.fields.map((f) => (
            <label key={f.name} className="label">{f.label}
              <input className="input" type={f.type || 'text'} inputMode={f.type === 'number' ? 'numeric' : undefined}
                placeholder={f.placeholder} value={values[f.name] || ''}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
            </label>
          ))}
        </div>
      )}
      <button type="button" onClick={send} disabled={busy} className="btn-primary self-start">
        <Icon name="code" size={18} />{busy ? 'Sending…' : 'Send request'}
      </button>
      {result && (
        <div className="flex flex-col gap-2" aria-live="polite">
          <span className={`text-sm font-bold ${result.ok ? 'text-[#1E6B45]' : 'text-[#A3123F]'}`}>
            {result.ok ? '✓ Response' : '✕ Error'}{result.note ? ` · ${result.note}` : ''}
          </span>
          <pre className="max-h-80 overflow-auto rounded-2xl bg-ink p-4 font-mono text-xs leading-relaxed text-mist">{result.text}</pre>
        </div>
      )}
    </div>
  );
}
