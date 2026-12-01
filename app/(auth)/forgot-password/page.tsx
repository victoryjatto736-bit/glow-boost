import Link from 'next/link';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Forgot password' };

export default async function ForgotPage() {
  const s = await getSettings();
  return (
    <div className="flex animate-fadeup flex-col gap-6">
      <h1 className="text-4xl font-extrabold tracking-tight">Forgot your password?</h1>
      <p className="leading-relaxed text-muted">
        Message support with the email on your account and we'll help you reset it
        {s.support_contact ? <>: <strong className="text-ink">{s.support_contact}</strong></> : '.'}
      </p>
      <Link href="/login" className="btn-ghost self-start">Back to log in</Link>
    </div>
  );
}
