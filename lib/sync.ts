import 'server-only';
import { sql, num } from './db';
import { provider } from './provider';
import { getSettings, setSetting } from './settings';
import { sellPrice } from './pricing';
import { detectPlatform } from './format';

export type SyncReport = {
  at: string;
  providerTotal: number;     // services in the provider's list
  onSite: number;            // of those, how many exist on the site after this sync
  missing: number;           // provider services that are NOT on the site (should be 0)
  missingIds: number[];
  added: number;             // new this time (start hidden)
  updated: number;           // already on the site; cost/limits refreshed
  skipped: number;           // entries in the provider list without a usable ID
  removedFromProvider: number; // on the site but no longer offered by the provider
  hiddenNow: number;         // of those, how many were live and got hidden
};

/**
 * Pull the provider's full service list, add/refresh every service, then CHECK:
 * every provider service ID must exist on the site. Services the provider no longer
 * offers are hidden so customers can't order them.
 */
export async function syncProviderServices(): Promise<SyncReport> {
  const s = await getSettings();
  const list = await provider.services();
  if (!Array.isArray(list)) throw new Error('Provider returned an unexpected services list.');

  let added = 0, updated = 0, skipped = 0;
  const ids: number[] = [];
  for (const p of list) {
    const pid = Number(p.service);
    if (!pid) { skipped++; continue; }
    ids.push(pid);
    const rate = Number(p.rate) || 0;
    const price = sellPrice(rate, s);
    const platform = detectPlatform(`${p.category} ${p.name}`);
    const r = await sql`
      INSERT INTO services (provider_service_id, name, category, platform, type, description, rate, price, min_qty, max_qty, refill, cancel, enabled)
      VALUES (${pid}, ${p.name}, ${p.category || 'Other'}, ${platform}, ${p.type || 'Default'}, ${p.description || null},
              ${rate}, ${price}, ${Number(p.min) || 10}, ${Number(p.max) || 100000}, ${!!p.refill}, ${!!p.cancel}, false)
      ON CONFLICT (provider_service_id) DO UPDATE SET
        rate = EXCLUDED.rate,
        min_qty = EXCLUDED.min_qty, max_qty = EXCLUDED.max_qty,
        refill = EXCLUDED.refill, cancel = EXCLUDED.cancel,
        type = EXCLUDED.type,
        description = COALESCE(services.description, EXCLUDED.description),
        price = CASE WHEN services.price_locked THEN services.price ELSE EXCLUDED.price END,
        updated_at = now()
      RETURNING (xmax = 0) AS inserted`;
    if (r[0]?.inserted) added++; else updated++;
  }

  // Verify: every provider ID is on the site.
  const present = await sql`SELECT provider_service_id AS id FROM services WHERE provider_service_id = ANY(${ids})`;
  const have = new Set(present.map((r) => Number(r.id)));
  const missingIds = ids.filter((id) => !have.has(id));

  // Services the provider dropped: hide any that are live.
  const gone = ids.length
    ? await sql`SELECT id, enabled FROM services WHERE provider_service_id IS NOT NULL AND NOT (provider_service_id = ANY(${ids}))`
    : [];
  let hiddenNow = 0;
  if (gone.length) {
    const live = gone.filter((g) => g.enabled).map((g) => g.id);
    if (live.length) {
      await sql`UPDATE services SET enabled = false, updated_at = now() WHERE id = ANY(${live})`;
      hiddenNow = live.length;
    }
  }

  const report: SyncReport = {
    at: new Date().toISOString(),
    providerTotal: ids.length + skipped,
    onSite: have.size,
    missing: missingIds.length,
    missingIds: missingIds.slice(0, 50),
    added, updated, skipped,
    removedFromProvider: gone.length,
    hiddenNow,
  };
  await setSetting('last_sync_report', JSON.stringify(report));
  return report;
}

export async function lastSyncReport(): Promise<SyncReport | null> {
  const r = (await sql`SELECT value FROM settings WHERE key = 'last_sync_report'`)[0];
  try { return r ? (JSON.parse(r.value) as SyncReport) : null; } catch { return null; }
}

export function reportMessage(r: SyncReport) {
  const ok = r.missing === 0 && r.skipped === 0;
  const head = ok
    ? `✓ All ${r.providerTotal} BlaqViral services are on your site.`
    : `⚠ BlaqViral lists ${r.providerTotal} services; ${r.onSite} are on your site, ${r.missing + r.skipped} missing.`;
  const extra = [
    r.added ? `${r.added} new (hidden until you turn them on)` : '',
    r.updated ? `${r.updated} refreshed` : '',
    r.removedFromProvider ? `${r.removedFromProvider} no longer offered by BlaqViral${r.hiddenNow ? ` (${r.hiddenNow} hidden from customers)` : ''}` : '',
  ].filter(Boolean).join(' · ');
  return { ok, text: extra ? `${head} ${extra}.` : head };
}

export const fmtNum = (n: number) => num(n).toLocaleString('en-NG');
