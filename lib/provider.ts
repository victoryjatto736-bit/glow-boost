import 'server-only';
import { getSettings } from './settings';

// Standard SMM panel API (v2): POST form fields `key`, `action`, ...
// Works with most providers (JustAnotherPanel-style APIs).

export type ProviderService = {
  service: number | string;
  name: string;
  type?: string;
  category: string;
  rate: string | number;
  min: string | number;
  max: string | number;
  refill?: boolean;
  cancel?: boolean;
  description?: string;
};

export type ProviderStatus = {
  charge?: string;
  start_count?: string | number;
  status?: string;
  remains?: string | number;
  currency?: string;
  error?: string;
};

// Some providers wrap their JSON in extra bytes (a BOM, PHP notices, HTML). Find the JSON inside.
function parseLoose(text: string): any {
  const t = text.replace(/^\uFEFF/, '').trim();
  try { return JSON.parse(t); } catch { /* try harder below */ }
  const m = t.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
  if (m) { try { return JSON.parse(m[1]); } catch { /* not JSON */ } }
  return undefined;
}

async function call<T>(params: Record<string, string | number>): Promise<T> {
  const s = await getSettings();
  if (!s.provider_url || !s.provider_key) throw new Error('Provider API is not configured');
  const body = new URLSearchParams({ key: s.provider_key });
  for (const [k, v] of Object.entries(params)) body.set(k, String(v));
  const res = await fetch(s.provider_url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      'User-Agent': 'Mozilla/5.0 (compatible; ElmaBoost/1.0; +https://www.elmaboost.space)',
    },
    body,
    cache: 'no-store',
  });
  const text = await res.text();
  let data: any = parseLoose(text);
  if (data === undefined) {
    // Keep a short, readable piece of what the provider sent back so the admin can see the real reason.
    const snippet = text.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 160);
    throw new Error(`Provider returned an invalid response (HTTP ${res.status})${snippet ? `: ${snippet}` : ': empty reply'}`);
  }
  if (data && typeof data === 'object' && !Array.isArray(data) && data.error) {
    throw new Error(String(data.error));
  }
  return data as T;
}

export const provider = {
  services: () => call<ProviderService[]>({ action: 'services' }),
  balance: () => call<{ balance: string; currency: string }>({ action: 'balance' }),
  add: (service: number, link: string, quantity: number) =>
    call<{ order: number | string }>({ action: 'add', service, link, quantity }),
  status: (order: string) => call<ProviderStatus>({ action: 'status', order }),
  multiStatus: (orders: string[]) =>
    call<Record<string, ProviderStatus>>({ action: 'status', orders: orders.join(',') }),
  refill: (order: string) => call<{ refill: number | string }>({ action: 'refill', order }),
};

/** Map a provider status string to ours. */
export function mapStatus(s?: string) {
  const t = (s || '').toLowerCase().replace(/\s+/g, '_');
  if (t === 'completed') return 'completed';
  if (t === 'partial') return 'partial';
  if (t === 'canceled' || t === 'cancelled' || t === 'refunded') return 'canceled';
  if (t === 'in_progress') return 'in_progress';
  if (t === 'processing') return 'processing';
  return 'pending';
}
