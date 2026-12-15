'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useFormState } from 'react-dom';
import { signupAction } from '../actions';
import PasswordInput from '../PasswordInput';
import SubmitButton from '@/components/SubmitButton';
import FormMessage from '@/components/FormMessage';

function strength(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(s, 4);
}
const LABELS = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];
const COLORS = ['#E8CBD7', '#E46A8E', '#F0A24B', '#4BA37A', '#1E6B45'];

export default function SignupForm({ next, refCode = '' }: { next: string; refCode?: string }) {
  const [state, action] = useFormState(signupAction, undefined);
  const [pw, setPw] = useState('');
  const s = strength(pw);
  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="ref" value={refCode} />
      <FormMessage state={state} />
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="label">
          Full name
          <input className="input" name="name" required autoComplete="name" placeholder="Ada Okafor" />
        </label>
        <label className="label">
          Username
          <input className="input" name="username" required autoComplete="username" placeholder="adaglows"
            pattern="[A-Za-z0-9_.]{3,20}" title="3–20 letters, numbers, dots or underscores" />
        </label>
      </div>
      <label className="label">
        Email
        <input className="input" type="email" name="email" required autoComplete="email" placeholder="you@example.com" />
      </label>
      <label className="label">
        Phone / WhatsApp <span className="font-medium text-sub">(optional)</span>
        <input className="input" type="tel" name="phone" autoComplete="tel" placeholder="0801 234 5678" />
      </label>
      <div className="label">
        <label htmlFor="password">Password</label>
        <PasswordInput name="password" autoComplete="new-password" placeholder="At least 8 characters" onValue={setPw} />
        {pw && (
          <div className="flex items-center gap-3" aria-live="polite">
            <div className="flex flex-1 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < s ? COLORS[s] : '#F6E3EA' }} />
              ))}
            </div>
            <span className="text-xs font-bold" style={{ color: COLORS[s] === '#E8CBD7' ? '#7A5566' : COLORS[s] }}>{LABELS[s]}</span>
          </div>
        )}
      </div>
      <div className="label">
        <label htmlFor="confirm">Confirm password</label>
        <PasswordInput name="confirm" autoComplete="new-password" />
      </div>
      <label className="flex items-start gap-3 text-sm text-muted">
        <input type="checkbox" name="terms" required className="mt-0.5 h-5 w-5 accent-rose" />
        <span>I agree to the <Link href="/terms" className="font-bold">terms of service</Link> and understand that social platforms may remove boosted engagement.</span>
      </label>
      <SubmitButton className="btn-primary py-4 text-base" pendingText="Creating account…">Create account</SubmitButton>
      <p className="text-center text-sm text-muted">
        Already have an account? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-bold">Log in</Link>
      </p>
    </form>
  );
}
