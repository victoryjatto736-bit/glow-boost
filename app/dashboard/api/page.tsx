import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { newApiKey } from '@/lib/apikey';
import SubmitButton from '@/components/SubmitButton';
import ApiDocs from '@/components/api/ApiDocs';
import { regenerateApiKeyAction } from '../actions';

export const metadata = { title: 'API' };

export default async function ApiPage() {
  const user = await requireUser();
  let key = user.api_key as string | null;
  if (!key) {
    // Older accounts may not have a key yet — give them one so the page is ready to use.
    key = newApiKey();
    await sql`UPDATE users SET api_key = ${key} WHERE id = ${user.id} AND api_key IS NULL`;
  }
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Reseller API</h1>
        <p className="mt-1 text-muted">Sell our services on your own panel or app. Follow the steps — most people are connected in 5 minutes.</p>
      </div>
      <ApiDocs endpoint={`${site}/api/v2`} apiKey={key}
        keySlot={
          <div className="flex flex-wrap items-center gap-3">
            <form action={regenerateApiKeyAction}>
              <SubmitButton className="btn-ghost px-4 py-2 text-sm" pendingText="Generating…">Generate new key</SubmitButton>
            </form>
            <p className="text-sm text-sub">Keep it secret. A new key stops the old one working immediately.</p>
          </div>
        } />
    </div>
  );
}
