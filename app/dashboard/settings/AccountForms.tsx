'use client';
import { useFormState } from 'react-dom';
import { updateProfileAction, changePasswordAction } from '../actions';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';

export default function AccountForms({ name, email, phone, emails = true }: { name: string; email: string; phone: string; emails?: boolean }) {
  const [p, profile] = useFormState(updateProfileAction, undefined);
  const [w, password] = useFormState(changePasswordAction, undefined);
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <form action={profile} className="card flex flex-col gap-5 p-6">
        <h2 className="text-lg font-bold">Profile</h2>
        <FormMessage state={p} />
        <label className="label">Full name<input className="input" name="name" defaultValue={name} required autoComplete="name" /></label>
        <label className="label">Email<input className="input bg-blush" value={email} disabled readOnly /></label>
        <label className="label">Phone / WhatsApp<input className="input" name="phone" defaultValue={phone} type="tel" autoComplete="tel" /></label>
        <label className="flex items-start gap-3 text-sm font-semibold text-muted">
          <input type="checkbox" name="email_notifications" defaultChecked={emails} className="mt-0.5 h-5 w-5 accent-rose" />
          <span>Email me when an order finishes or a payment arrives</span>
        </label>
        <SubmitButton className="btn-primary self-start" pendingText="Saving…">Save profile</SubmitButton>
      </form>
      <form action={password} className="card flex flex-col gap-5 p-6">
        <h2 className="text-lg font-bold">Change password</h2>
        <FormMessage state={w} />
        <label className="label">Current password<input className="input" name="current" type="password" required autoComplete="current-password" /></label>
        <label className="label">New password<input className="input" name="next" type="password" required minLength={8} autoComplete="new-password" /></label>
        <label className="label">Confirm new password<input className="input" name="confirm" type="password" required autoComplete="new-password" /></label>
        <SubmitButton className="btn-dark self-start" pendingText="Saving…">Change password</SubmitButton>
      </form>
    </div>
  );
}
