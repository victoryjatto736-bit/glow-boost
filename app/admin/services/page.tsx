import Link from 'next/link';
import { query, num } from '@/lib/db';
import { getSettings } from '@/lib/settings';
import { naira, int } from '@/lib/format';
import { sellPrice } from '@/lib/pricing';
import { lastSyncReport, reportMessage } from '@/lib/sync';
import ActionForm from '@/components/ActionForm';
import SubmitButton from '@/components/SubmitButton';
import Pagination from '@/components/Pagination';
import Icon from '@/components/Icon';
import {
  syncServicesAction, repriceAllAction, updateServiceAction, toggleServiceAction, bulkServicesAction, createManualServiceAction,
} from '../actions';

export const metadata = { title: 'Services & pricing' };
const PER = 50;

export default async function AdminServices({ searchParams }: { searchParams: { q?: string; platform?: string; show?: string; page?: string } }) {
  const s = await getSettings();
  const report = await lastSyncReport();
  const rep = report ? reportMessage(report) : null;
  const q = (searchParams.q || '').trim();
  const platform = searchParams.platform || '';
  const show = searchParams.show || 'all';
  const page = Math.max(1, Number(searchParams.page) || 1);
  const where: string[] = ['true'];
  const params: unknown[] = [];
  if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR category ILIKE $${params.length} OR id::text = $${params.length + 1} OR provider_service_id::text = $${params.length + 1})`); params.push(q); }
  if (platform) { params.push(platform); where.push(`platform = $${params.length}`); }
  if (show === 'on') where.push('enabled = true');
  if (show === 'off') where.push('enabled = false');
  const w = where.join(' AND ');
  const [rows, count, platforms, summary] = await Promise.all([
    query(`SELECT * FROM services WHERE ${w} ORDER BY enabled DESC, sort, platform, category, id LIMIT ${PER} OFFSET ${(page - 1) * PER}`, params),
    query(`SELECT count(*) AS n FROM services WHERE ${w}`, params),
    query(`SELECT platform, count(*) AS n FROM services GROUP BY platform ORDER BY n DESC`),
    query(`SELECT count(*) AS total, count(*) FILTER (WHERE enabled) AS "on" FROM services`),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Services &amp; pricing</h1>
        <p className="mt-1 text-muted">{int(summary[0].on)} of {int(summary[0].total)} services are live. New synced services start hidden.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="font-bold">1 · Sync from provider</h2>
          <p className="text-sm text-muted">Pulls BlaqViral’s full list, updates costs and limits, adds anything new (hidden), checks nothing is missing, and hides services BlaqViral removed. Also runs automatically every day.</p>
          {report && rep && (
            <div className={`rounded-2xl p-3 text-sm ${rep.ok ? 'bg-[#E7F6EE] text-[#1E6B45]' : 'bg-[#FFF2DB] text-[#8A5300]'}`}>
              <p className="font-bold">{rep.ok ? `✓ All ${report.providerTotal} BlaqViral services are on your site` : `⚠ ${report.missing + report.skipped} BlaqViral services missing`}</p>
              <p className="mt-1 text-xs">BlaqViral: {report.providerTotal} · On your site: {report.onSite}{report.removedFromProvider ? ` · Removed by BlaqViral: ${report.removedFromProvider}` : ''} · Last checked {new Date(report.at).toLocaleString('en-NG', { timeZone: 'Africa/Lagos', dateStyle: 'medium', timeStyle: 'short' })}</p>
            </div>
          )}
          <ActionForm action={syncServicesAction}>
            <SubmitButton className="btn-dark self-start" pendingText="Syncing…"><Icon name="refresh" size={18} />Sync services</SubmitButton>
          </ActionForm>
        </section>
        <section className="card flex flex-col gap-3 p-5">
          <h2 className="font-bold">2 · Reprice</h2>
          <p className="text-sm text-muted">
            Price per 1k = provider cost × ₦{s.fx_rate.toLocaleString()}{s.markup_percent ? ` + ${s.markup_percent}%` : ''} + ₦{s.markup_flat.toLocaleString()}.
            Locked prices are skipped. <Link href="/admin/settings" className="font-bold">Change markup</Link>
          </p>
          <ActionForm action={repriceAllAction}>
            <SubmitButton className="btn-ghost self-start" pendingText="Updating…">Apply to all prices</SubmitButton>
          </ActionForm>
        </section>
        <details className="card p-5">
          <summary className="cursor-pointer font-bold">+ Add a manual service</summary>
          <ActionForm action={createManualServiceAction} className="mt-4 flex flex-col gap-3">
            <input className="input" name="name" placeholder="Service name" required />
            <div className="grid grid-cols-2 gap-2">
              <input className="input" name="platform" placeholder="Platform" required />
              <input className="input" name="category" placeholder="Category" />
              <input className="input" name="price" type="number" step="0.01" placeholder="₦ per 1k" required />
              <input className="input" name="min" type="number" placeholder="Min" />
              <input className="input col-span-2" name="max" type="number" placeholder="Max" />
            </div>
            <SubmitButton className="btn-primary self-start" pendingText="Adding…">Add service</SubmitButton>
          </ActionForm>
        </details>
      </div>

      <div className="card overflow-hidden">
        <form className="flex flex-wrap gap-3 border-b border-line p-4">
          <div className="relative min-w-0 flex-[1_1_240px]">
            <Icon name="search" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sub" />
            <input name="q" defaultValue={q} className="input py-2.5 pl-11" placeholder="Name, category, ID or provider ID" aria-label="Search services" />
          </div>
          <select name="platform" defaultValue={platform} className="input w-auto py-2.5" aria-label="Platform">
            <option value="">All platforms</option>
            {platforms.map((p) => <option key={p.platform} value={p.platform}>{p.platform} ({p.n})</option>)}
          </select>
          <select name="show" defaultValue={show} className="input w-auto py-2.5" aria-label="Visibility">
            <option value="all">Live &amp; hidden</option><option value="on">Live only</option><option value="off">Hidden only</option>
          </select>
          <button className="btn-dark py-2.5">Filter</button>
        </form>

        <form id="bulk" action={bulkServicesAction} className="flex flex-wrap items-center gap-2 border-b border-line bg-blush px-4 py-3 text-sm">
          <span className="font-semibold text-muted">With ticked:</span>
          <button name="op" value="enable" className="btn-ghost px-3 py-1.5 text-xs">Make live</button>
          <button name="op" value="disable" className="btn-ghost px-3 py-1.5 text-xs">Hide</button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-sm">
            <thead className="table-head">
              <tr><th className="th"><span className="sr-only">Select</span></th><th className="th">ID</th><th className="th">Service</th><th className="th">Cost / 1k</th>
                <th className="th">Your price / 1k</th><th className="th">Margin</th><th className="th">Min / Max</th><th className="th">Live</th><th className="th">Edit</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const costNgn = num(r.rate) * s.fx_rate;
                const margin = num(r.price) - costNgn;
                return (
                  <tr key={r.id} className={`border-t border-line ${r.enabled ? '' : 'bg-blush/60 text-sub'}`}>
                    <td className="td"><input type="checkbox" name="ids" value={r.id} form="bulk" className="h-4 w-4 accent-rose" aria-label={`Select ${r.name}`} /></td>
                    <td className="td font-bold">{r.id}<span className="block text-xs font-normal text-sub">P: {r.provider_service_id ?? 'manual'}</span></td>
                    <td className="td max-w-[300px]"><span className="font-semibold text-ink">{r.name}</span><span className="block text-xs text-sub">{r.platform} · {r.category}</span></td>
                    <td className="td">{r.provider_service_id ? naira(costNgn) : '—'}</td>
                    <td className="td font-bold text-rose-deep">{naira(r.price)}{r.price_locked && <span className="ml-1 text-xs text-sub" title="Locked">🔒</span>}</td>
                    <td className={`td font-semibold ${margin < 0 ? 'text-[#A3123F]' : 'text-[#1E6B45]'}`}>{r.provider_service_id ? naira(margin) : '—'}</td>
                    <td className="td">{int(r.min_qty)} / {int(r.max_qty)}</td>
                    <td className="td">
                      <form action={toggleServiceAction}>
                        <input type="hidden" name="id" value={r.id} />
                        <button aria-label={r.enabled ? 'Hide service' : 'Make service live'} aria-pressed={r.enabled}
                          className={`relative h-7 w-12 rounded-full transition ${r.enabled ? 'bg-rose' : 'bg-field'}`}>
                          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${r.enabled ? 'left-6' : 'left-1'}`} />
                        </button>
                      </form>
                    </td>
                    <td className="td">
                      <details>
                        <summary className="cursor-pointer font-bold text-rose">Edit</summary>
                        <form action={updateServiceAction} className="mt-3 flex w-72 flex-col gap-2">
                          <input type="hidden" name="id" value={r.id} />
                          <input className="input py-2" name="name" defaultValue={r.name} aria-label="Name" />
                          <div className="grid grid-cols-2 gap-2">
                            <input className="input py-2" name="platform" defaultValue={r.platform} aria-label="Platform" />
                            <input className="input py-2" name="category" defaultValue={r.category} aria-label="Category" />
                            <input className="input py-2" name="price" type="number" step="0.01" defaultValue={num(r.price)} aria-label="Price per 1000" />
                            <input className="input py-2" name="sort" type="number" defaultValue={r.sort} aria-label="Sort order" />
                          </div>
                          <textarea className="input py-2" name="description" rows={3} defaultValue={r.description || ''} placeholder="Description customers see" aria-label="Description" />
                          <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" name="enabled" defaultChecked={r.enabled} className="accent-rose" />Live</label>
                          <label className="flex items-center gap-2 text-xs font-semibold"><input type="checkbox" name="price_locked" defaultChecked={r.price_locked} className="accent-rose" />Lock price (keep on sync)</label>
                          <SubmitButton className="btn-primary py-2 text-xs" pendingText="Saving…">Save</SubmitButton>
                          {r.provider_service_id && <span className="text-xs text-sub">Suggested: {naira(sellPrice(num(r.rate), s))}</span>}
                        </form>
                      </details>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <p className="px-6 py-12 text-center text-muted">No services yet — add your provider in Settings, then press “Sync services”.</p>}
        <Pagination page={page} pages={Math.ceil(num(count[0].n) / PER)} base="/admin/services" params={{ q, platform, show }} />
      </div>
    </div>
  );
}
