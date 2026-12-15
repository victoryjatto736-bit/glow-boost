'use client';
import { useFormState } from 'react-dom';
import { useRef, useEffect } from 'react';
import { createCouponAction } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';

export default function CouponForm() {
  const [state, action] = useFormState(createCouponAction, undefined);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state && 'message' in state && state.message) ref.current?.reset(); }, [state]);
  return (
    <form ref={ref} action={action} className="card flex flex-col gap-4 p-6">
      <h2 className="text-lg font-bold">Create a coupon</h2>
      <FormMessage state={state} />
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="label">Code<input className="input uppercase" name="code" required placeholder="GLOW10" maxLength={30} /></label>
        <label className="label">Discount (%)<input className="input" name="percent" type="number" min="1" max="90" step="0.5" required placeholder="10" /></label>
        <label className="label">Minimum order (₦) <span className="font-medium text-sub">(optional)</span><input className="input" name="min_order" type="number" min="0" step="100" placeholder="0" /></label>
        <label className="label">Max total uses <span className="font-medium text-sub">(empty = unlimited)</span><input className="input" name="max_uses" type="number" min="1" placeholder="100" /></label>
        <label className="label">Expires on <span className="font-medium text-sub">(optional)</span><input className="input" name="expires" type="date" /></label>
        <label className="flex items-center gap-3 self-end pb-3 text-sm font-semibold text-muted">
          <input type="checkbox" name="once_per_user" defaultChecked className="h-5 w-5 accent-rose" />Each customer can use it once
        </label>
      </div>
      <SubmitButton className="btn-primary self-start" pendingText="Creating…">Create coupon</SubmitButton>
    </form>
  );
}
