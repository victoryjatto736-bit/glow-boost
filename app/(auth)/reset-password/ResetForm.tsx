'use client';
import { useFormState } from 'react-dom';
import { resetPasswordAction } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';
import PasswordInput from '../PasswordInput';

export default function ResetForm({ token }: { token: string }) {
  const [state, action] = useFormState(resetPasswordAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      <FormMessage state={state} />
      <div className="label">New password<PasswordInput name="password" autoComplete="new-password" placeholder="At least 8 characters" /></div>
      <div className="label">Type it again<PasswordInput name="confirm" autoComplete="new-password" /></div>
      <SubmitButton className="btn-primary py-4 text-base" pendingText="Saving…">Save new password &amp; log in</SubmitButton>
    </form>
  );
}
