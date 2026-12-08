'use client';
import Link from 'next/link';
import { useFormState } from 'react-dom';
import { loginAction } from '../actions';
import PasswordInput from '../PasswordInput';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';

export default function LoginForm({ next }: { next: string }) {
  const [state, action] = useFormState(loginAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <FormMessage state={state} />
      <label className="label">
        Email or username
        <input className="input" name="identifier" required autoComplete="username" placeholder="you@example.com" />
      </label>
      <div className="label">
        <span className="flex items-center justify-between">
          <label htmlFor="password">Password</label>
          <Link href="/forgot-password" className="text-sm font-bold">Forgot password?</Link>
        </span>
        <PasswordInput name="password" autoComplete="current-password" />
      </div>
      <SubmitButton className="btn-primary py-4 text-base" pendingText="Logging in…">Log in</SubmitButton>
      <p className="text-center text-sm text-muted">
        New here? <Link href={next ? `/signup?next=${encodeURIComponent(next)}` : '/signup'} className="font-bold">Create a free account</Link>
      </p>
    </form>
  );
}
