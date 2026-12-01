import type { Metadata } from 'next';
import LoginForm from './LoginForm';

export const metadata: Metadata = { title: 'Log in' };

export default function LoginPage({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <div className="flex animate-fadeup flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight">Welcome back</h1>
        <p className="text-muted">Log in to place orders and check your wallet.</p>
      </div>
      <LoginForm next={searchParams.next || ''} />
    </div>
  );
}
