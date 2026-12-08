import type { Metadata } from 'next';
import SignupForm from './SignupForm';

export const metadata: Metadata = { title: 'Create account' };

export default function SignupPage({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <div className="flex animate-fadeup flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight">Create your account</h1>
        <p className="text-muted">It's free. Fund your wallet when you're ready to order.</p>
      </div>
      <SignupForm next={searchParams.next || ''} />
    </div>
  );
}
