import Link from 'next/link';
import { getSettings } from '@/lib/settings';
import Step from '@/components/guide/Step';
import { WhatsAppGlyph } from '@/components/home/SiteHeader';
import { emailReady } from '@/lib/email';
import ResetRequestForm from './ResetRequestForm';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Forgot password' };

export default async function ForgotPage() {
  const s = await getSettings();
  const text = encodeURIComponent(`Hi ${s.site_name}, I forgot my password. My account email is: `);
  return (
    <div className="flex animate-fadeup flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-4xl font-extrabold tracking-tight">Forgot your password?</h1>
        <p className="leading-relaxed text-muted">No problem — we’ll get you back in quickly.</p>
      </div>
      {emailReady() ? (
        <>
          <div className="flex flex-col gap-5">
            <Step n={1} title="Enter your email" hint="The one you used to create your account." />
            <Step n={2} title="Open the link we send you" hint="Check your inbox (and spam folder). It works for 1 hour." />
            <Step n={3} title="Choose a new password" hint="You’ll be logged in straight away." />
          </div>
          <ResetRequestForm />
          {s.whatsapp && (
            <p className="text-sm text-muted">No email arriving?{' '}
              <a href={`https://wa.me/${s.whatsapp}?text=${text}`} target="_blank" rel="noopener noreferrer" className="font-bold">Message us on WhatsApp</a> and we’ll help.
            </p>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-col gap-5">
            <Step n={1} title="Message us on WhatsApp" hint="Tap the button below and send us the email you signed up with." />
            <Step n={2} title="Get your new password" hint="We’ll reply with a new password, usually within a few minutes." />
            <Step n={3} title="Log in and change it" hint="After logging in, go to Account to set a password you’ll remember." />
          </div>
          {s.whatsapp && (
            <a href={`https://wa.me/${s.whatsapp}?text=${text}`} target="_blank" rel="noopener noreferrer"
              className="btn w-full bg-[#25D366] py-4 text-white hover:brightness-95">
              <WhatsAppGlyph /> Message us on WhatsApp
            </a>
          )}
        </>
      )}
      {s.support_contact && <p className="text-sm text-muted">Or contact: <strong className="text-ink">{s.support_contact}</strong></p>}
      <Link href="/login" className="btn-ghost w-full">Back to log in</Link>
    </div>
  );
}
