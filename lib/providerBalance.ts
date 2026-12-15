import 'server-only';
import { sql, num } from './db';
import { provider } from './provider';

/** BlaqViral balance, cached for a few minutes so admin pages stay fast. */
export async function providerBalance(maxAgeSec = 300): Promise<{ balance: number; at: Date } | null> {
  const rows = await sql`SELECT key, value FROM settings WHERE key IN ('provider_balance', 'provider_balance_at')`;
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  const at = m.provider_balance_at ? new Date(m.provider_balance_at) : null;
  if (at && m.provider_balance != null && Date.now() - at.getTime() < maxAgeSec * 1000) {
    return { balance: num(m.provider_balance), at };
  }
  try {
    const r = await provider.balance();
    const balance = num(r.balance);
    const now = new Date();
    await sql`INSERT INTO settings (key, value) VALUES ('provider_balance', ${String(balance)}), ('provider_balance_at', ${now.toISOString()})
              ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
    return { balance, at: now };
  } catch {
    return at && m.provider_balance != null ? { balance: num(m.provider_balance), at } : null;
  }
}
