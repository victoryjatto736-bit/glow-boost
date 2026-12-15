import 'server-only';
import { sql } from './db';

export type Settings = {
  site_name: string;
  markup_percent: number;
  markup_flat: number;
  fx_rate: number;
  min_deposit: number;
  paystack_enabled: boolean;
  flutterwave_enabled: boolean;
  paystack_live: boolean;
  flutterwave_live: boolean;
  announcement: string;
  popup_message: string;
  referral_percent: number;
  provider_alert_below: number;
  support_contact: string;
  whatsapp: string;
  provider_url: string;
  provider_key: string;
};

export async function getSettings(): Promise<Settings> {
  let rows: { key: string; value: string }[] = [];
  try {
    rows = await sql`SELECT key, value FROM settings`;
  } catch {
    rows = [];
  }
  const m = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    site_name: m.site_name || process.env.NEXT_PUBLIC_SITE_NAME || 'GlowBoost',
    markup_percent: Number(m.markup_percent ?? 0),
    markup_flat: Number(m.markup_flat ?? 0),
    fx_rate: Number(m.fx_rate ?? 1600),
    min_deposit: Number(m.min_deposit ?? 500),
    paystack_enabled: (m.paystack_enabled ?? 'true') === 'true',
    flutterwave_enabled: (m.flutterwave_enabled ?? 'true') === 'true',
    // A gateway is only offered to customers when it is switched on AND its secret key is set in Vercel.
    paystack_live: (m.paystack_enabled ?? 'true') === 'true' && !!process.env.PAYSTACK_SECRET_KEY,
    flutterwave_live: (m.flutterwave_enabled ?? 'true') === 'true' && !!process.env.FLUTTERWAVE_SECRET_KEY,
    announcement: m.announcement || '',
    popup_message: m.popup_message || '',
    referral_percent: Math.max(0, Number(m.referral_percent ?? 5) || 0),
    provider_alert_below: Math.max(0, Number(m.provider_alert_below ?? 3000) || 0),
    support_contact: m.support_contact || '',
    whatsapp: (m.whatsapp ?? '2349135059528').replace(/\D/g, ''),
    provider_url: m.provider_url || process.env.PROVIDER_API_URL || '',
    provider_key: m.provider_key || process.env.PROVIDER_API_KEY || '',
  };
}

export async function setSetting(key: string, value: string) {
  await sql`INSERT INTO settings (key, value) VALUES (${key}, ${value})
            ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
}
