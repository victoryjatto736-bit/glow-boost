'use client';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { startPaymentAction } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';
import Icon from '@/components/Icon';

const QUICK = [1000, 2000, 5000, 10000, 20000, 50000];

export default function AddFundsForm({ gateways, minDeposit }: {
  gateways: { id: string; name: string; note: string }[]; minDeposit: number;
}) {
  const [state, action] = useFormState(startPaymentAction, undefined);
  const [amount, setAmount] = useState(5000);
  const [gateway, setGateway] = useState(gateways[0]?.id || '');
  const gwName = gateways.find((g) => g.id === gateway)?.name || '';

  if (gateways.length === 0) {
    return <div className="card p-8 text-muted">Payments are temporarily unavailable. Please contact support.</div>;
  }

  return (
    <form action={action} className="card flex flex-col gap-6 p-6">
      <FormMessage state={state} />
      <label className="label">
        Amount (₦)
        <input className="input font-display text-3xl font-extrabold" type="number" name="amount" inputMode="decimal"
          min={minDeposit} step="50" required value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))} />
        <span className="font-medium text-sub">Minimum ₦{minDeposit.toLocaleString('en-NG')}</span>
      </label>
      <div role="group" aria-label="Quick amounts" className="flex flex-wrap gap-2">
        {QUICK.map((q) => (
          <button key={q} type="button" onClick={() => setAmount(q)} className={amount === q ? 'chip-on' : 'chip-off'}>
            ₦{q.toLocaleString('en-NG')}
          </button>
        ))}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-3 text-sm font-bold text-muted">Pay with</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {gateways.map((g) => (
            <label key={g.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-2 p-4 transition ${
              gateway === g.id ? 'border-rose bg-soft' : 'border-field bg-white hover:border-rose/50'}`}>
              <span className="flex flex-col">
                <span className="text-lg font-extrabold">{g.name}</span>
                <span className="text-sm text-muted">{g.note}</span>
              </span>
              <input type="radio" name="gateway" value={g.id} checked={gateway === g.id} onChange={() => setGateway(g.id)}
                className="h-5 w-5 accent-rose" />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2 rounded-2xl bg-soft p-4 text-sm">
        <div className="flex justify-between"><span className="text-muted">Amount</span><span className="font-bold">₦{amount.toLocaleString('en-NG')}</span></div>
        <div className="flex justify-between border-t border-field pt-2"><span className="font-bold">Wallet credit</span><span className="font-extrabold text-rose-deep">₦{amount.toLocaleString('en-NG')}</span></div>
      </div>

      <SubmitButton className="btn-primary py-4 text-base" pendingText={`Opening ${gwName}…`}>
        <Icon name="shield" size={18} />Pay ₦{amount.toLocaleString('en-NG')} with {gwName}
      </SubmitButton>
      <p className="text-center text-xs text-sub">You’ll be taken to {gwName}’s secure page and brought back here after paying.</p>
    </form>
  );
}
