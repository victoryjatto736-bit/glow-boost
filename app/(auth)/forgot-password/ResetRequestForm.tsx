'use client';
import { useFormState } from 'react-dom';
import { requestResetAction } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';

export default function ResetRequestForm() {
  const [state, action] = useFormState(requestResetAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <FormMessage state={state} />
      <label className="label">Email you signed up with
        <input className="input" name="email" type="email" required autoComplete="email" placeholder="you@example.com" />
      </label>
      <SubmitButton className="btn-primary py-4 text-base" pendingText="Sending…">Email me a reset link</SubmitButton>
    </form>
  );
}
