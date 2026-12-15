import Link from 'next/link';
import ResetForm from './ResetForm';

export const metadata = { title: 'Choose a new password' };

export default function ResetPasswordPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = (searchParams.token || '').replace(/[^a-f0-9]/gi, '');
  return (
    <div className="flex animate-fadeup flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight">Choose a new password</h1>
        <p className="text-muted">Pick something you’ll remember. You’ll be logged in right after.</p>
      </div>
      {token.length === 64 ? (
        <ResetForm token={token} />
      ) : (
        <div className="flex flex-col gap-4">
          <p className="rounded-2xl bg-[#FFE1E8] p-4 text-sm font-semibold text-[#A3123F]">This link is incomplete. Open the full link from your email, or ask for a new one.</p>
          <Link href="/forgot-password" className="btn-primary">Get a new link</Link>
        </div>
      )}
      <Link href="/login" className="btn-ghost w-full">Back to log in</Link>
    </div>
  );
}
