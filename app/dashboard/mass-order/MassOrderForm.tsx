'use client';
import { useFormState } from 'react-dom';
import { massOrderAction, type MassState } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';
import Icon from '@/components/Icon';

export default function MassOrderForm() {
  const [state, action] = useFormState<MassState, FormData>(massOrderAction, undefined);
  return (
    <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <form action={action} className="card flex flex-col gap-5 p-6">
        <FormMessage state={state} />
        <label className="label">
          Orders (service_id | link | quantity)
          <textarea name="orders" rows={12} required className="input font-mono text-sm leading-relaxed"
            placeholder={'12 | https://instagram.com/yourname | 1000\n45 | https://tiktok.com/@you/video/123 | 5000'} />
        </label>
        <SubmitButton className="btn-primary py-4" pendingText="Placing orders…">Place all orders</SubmitButton>
      </form>
      <aside className="flex flex-col gap-4">
        {state?.results ? (
          <div className="card overflow-hidden">
            <h2 className="px-6 pt-5 text-lg font-bold">Results</h2>
            <ul className="mt-3 max-h-[480px] overflow-y-auto">
              {state.results.map((r) => (
                <li key={r.line} className="flex items-start gap-3 border-t border-line px-6 py-3 text-sm">
                  <span className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-full ${r.ok ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-[#FFE1E8] text-[#A3123F]'}`}>
                    <Icon name={r.ok ? 'check' : 'close'} size={14} />
                  </span>
                  <span><strong>Line {r.line}:</strong> {r.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="card flex flex-col gap-3 p-6 text-sm leading-relaxed text-muted">
            <h2 className="text-lg font-bold text-ink">How it works</h2>
            <p>Each line is one order. Separate the service ID, the link and the quantity with a <code className="rounded bg-soft px-1.5 py-0.5 font-bold text-ink">|</code>.</p>
            <p>Every line is charged separately. If your balance runs out, the remaining lines are skipped and nothing is charged for them.</p>
            <p>Up to 100 lines at a time.</p>
          </div>
        )}
      </aside>
    </div>
  );
}
