import Link from 'next/link';

// Checklist on the overview page for new customers. Hidden once everything is done.
export default function GettingStarted({ funded, ordered, completed }: { funded: boolean; ordered: boolean; completed: boolean }) {
  const steps = [
    { done: true, title: 'Create your account', text: 'You’re in! 🎉', href: '' , cta: '' },
    { done: funded || ordered, title: 'Add money to your wallet', text: 'Tap Add funds, enter an amount and pay with card, transfer or USSD. Or skip this — you can pay at checkout.', href: '/dashboard/funds', cta: 'Add funds' },
    { done: ordered, title: 'Place your first order', text: 'Choose a service, paste your link, choose how many and pay.', href: '/dashboard/new-order', cta: 'New order' },
    { done: completed, title: 'Watch it grow', text: 'Track progress in My orders — most orders start within minutes.', href: '/dashboard/orders', cta: 'My orders' },
  ];
  if (steps.every((s) => s.done)) return null;
  const next = steps.findIndex((s) => !s.done);
  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section className="card p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold">Getting started</h2>
        <span className="rounded-full bg-soft px-3 py-1 text-xs font-bold text-rose-deep">{doneCount} of {steps.length} done</span>
      </div>
      <ol className="flex flex-col gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className={`flex items-start gap-3 rounded-2xl p-3 ${i === next ? 'bg-blush' : ''}`}>
            <span aria-hidden className={`flex h-8 w-8 flex-none items-center justify-center rounded-full text-sm font-extrabold ${
              s.done ? 'bg-rose text-white' : i === next ? 'bg-ink text-white' : 'bg-soft text-rose-deep'}`}>
              {s.done ? '✓' : i + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className={`font-bold ${s.done ? 'text-sub line-through' : 'text-ink'}`}>{s.title}<span className="sr-only">{s.done ? ' (done)' : ''}</span></span>
              {!s.done && <span className="text-sm text-muted">{s.text}</span>}
            </div>
            {!s.done && s.href && i === next && (
              <Link href={s.href} className="btn-primary flex-none !px-4 !py-2 text-sm">{s.cta}</Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
