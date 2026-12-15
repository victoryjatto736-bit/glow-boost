import type { Metadata } from 'next';
import SignupForm from './SignupForm';

export const metadata: Metadata = { title: 'Create account' };

export default function SignupPage({ searchParams }: { searchParams: { next?: string; ref?: string } }) {
  const ref = (searchParams.ref || '').replace(/[^a-z0-9_.]/gi, '').slice(0, 20);
  return (
    <div className="flex animate-fadeup flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight">Create your account</h1>
        <p className="text-muted">It's free. Fund your wallet when you're ready to order.</p>
      </div>
      {ref && (
        <p className="flex items-center gap-2 rounded-2xl bg-petal px-4 py-3 text-sm font-semibold text-rose-deep">
          <span aria-hidden>💌</span> You were invited by <strong>@{ref}</strong>
        </p>
      )}
      <SignupForm next={searchParams.next || ''} refCode={ref} />
    </div>
  );
}
