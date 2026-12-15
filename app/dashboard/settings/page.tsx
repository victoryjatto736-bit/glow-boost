import { requireUser } from '@/lib/auth';
import { sql } from '@/lib/db';
import { dateTime } from '@/lib/format';
import AccountForms from './AccountForms';

export const metadata = { title: 'Account' };

export default async function SettingsPage() {
  const user = await requireUser();
  const row = (await sql`SELECT phone, email_notifications FROM users WHERE id = ${user.id}`)[0];
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Account</h1>
        <p className="mt-1 text-muted">@{user.username} · member since {dateTime(user.created_at)}</p>
      </div>
      <AccountForms name={user.name} email={user.email} phone={row?.phone || ''} emails={row?.email_notifications !== false} />
    </div>
  );
}
