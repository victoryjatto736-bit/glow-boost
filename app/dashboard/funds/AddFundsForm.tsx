'use client';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { startPaymentAction } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';
import Icon from '@/components/Icon';
import Step from '@/components/guide/Step';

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
    <form action={action} className="card flex flex-col gap-7 p-5 sm:p-6">
      <FormMessage state={state} />
      <Step n={1} title="Enter an amount" htmlFor="amount" hint={`Minimum ₦${minDeposit.toLocaleString('en-NG')}. Tap a number or type your own.`}>
        <input id="amount" className="input font-display text-3xl font-extrabold" type="number" name="amount" inputMode="decimal"
          min={minDeposit} step="50" required value={amount} onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))} />
        <div role="group" aria-label="Quick amounts" className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => setAmount(q)} className={amount === q ? 'chip-on' : 'chip-off'}>
              ₦{q.toLocaleString('en-NG')}
            </button>
          ))}
        </div>
      </Step>

      <Step n={2} title="Choose how to pay" hint="Both accept card, bank transfer and USSD.">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">Payment method</legend>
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
        </fieldset>
      </Step>

      <Step n={3} title="Pay securely" hint={`You’ll go to ${gwName}’s page to pay, then come back here automatically.`}>
        <div className="flex flex-col gap-2 rounded-2xl bg-soft p-4 text-sm">
          <div className="flex justify-between"><span className="text-muted">Amount</span><span className="font-bold">₦{amount.toLocaleString('en-NG')}</span></div>
          <div className="flex justify-between border-t border-field pt-2"><span className="font-bold">Added to your wallet</span><span className="font-extrabold text-rose-deep">₦{amount.toLocaleString('en-NG')}</span></div>
        </div>
        <SubmitButton className="btn-primary py-4 text-base" pendingText={`Opening ${gwName}…`}>
          <Icon name="shield" size={18} />Pay ₦{amount.toLocaleString('en-NG')} with {gwName}
        </SubmitButton>
      </Step>

      <Step n={4} title="Your wallet is credited" hint={<>Usually instantly. If it doesn’t show after a few minutes, use <strong className="text-ink">“Paid but not credited?”</strong> on this page.</>} />
    </form>
  );
}
