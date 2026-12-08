import StatusBadge from '@/components/StatusBadge';

const ROWS: [string, string][] = [
  ['pending', 'We’ve received your order and sent it out. It starts shortly.'],
  ['in_progress', 'It’s being delivered right now. Keep your account public.'],
  ['completed', 'All done — everything you ordered has been delivered.'],
  ['partial', 'Only part was delivered. The undelivered part is refunded to your wallet automatically.'],
  ['canceled', 'It couldn’t be delivered. Your money goes back to your wallet automatically.'],
];

// Explains what each order status means, so customers know what to expect.
export default function StatusGuide() {
  return (
    <details className="group rounded-3xl border border-line bg-white p-4 sm:p-5">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
        <span><span className="text-rose">?</span> What do the order statuses mean?</span>
        <span aria-hidden className="text-rose transition group-open:rotate-45">＋</span>
      </summary>
      <ul className="mt-4 flex flex-col gap-3">
        {ROWS.map(([s, t]) => (
          <li key={s} className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4">
            <span className="w-32 flex-none"><StatusBadge status={s} /></span>
            <span className="text-sm text-muted">{t}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 rounded-2xl bg-soft p-3 text-sm text-muted">
        Something looks wrong? Open the order and tap <strong className="text-ink">Get help</strong>, or message us on WhatsApp.
      </p>
    </details>
  );
}
