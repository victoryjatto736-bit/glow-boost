import { getSettings } from '@/lib/settings';
import ActionForm from '@/components/ActionForm';
import SubmitButton from '@/components/SubmitButton';
import { saveSettingsAction } from '../actions';

export const metadata = { title: 'Settings' };

export default async function AdminSettings() {
  const s = await getSettings();
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://yourdomain.com').replace(/\/$/, '');
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="page-title">Settings</h1>
        <p className="mt-1 text-muted">Changes apply immediately across the site.</p>
      </div>
      <ActionForm action={saveSettingsAction} className="grid gap-6 xl:grid-cols-2">
        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-lg font-bold">Brand</h2>
          <label className="label">Site name<input className="input" name="site_name" defaultValue={s.site_name} /></label>
          <label className="label">Support contact (shown in footer)<input className="input" name="support_contact" defaultValue={s.support_contact} /></label>
          <label className="label">WhatsApp number for the chat button <span className="font-medium text-sub">(leave empty to hide it)</span>
            <input className="input" name="whatsapp" type="tel" defaultValue={s.whatsapp} placeholder="0913 505 9528" />
          </label>
          <label className="label">Announcement banner <span className="font-medium text-sub">(leave empty to hide)</span>
            <textarea className="input" name="announcement" rows={2} defaultValue={s.announcement} />
          </label>
          <label className="label">Pop-up message after sign up / log in <span className="font-medium text-sub">(optional — e.g. a promo or news)</span>
            <textarea className="input" name="popup_message" rows={2} defaultValue={s.popup_message} placeholder="🎉 This week: 10% extra on every wallet top-up above ₦5,000!" />
          </label>
        </section>

        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-lg font-bold">Provider API</h2>
          <label className="label">API URL<input className="input" name="provider_url" type="url" defaultValue={s.provider_url} placeholder="https://provider.com/api/v2" /></label>
          <label className="label">API key <span className="font-medium text-sub">{s.provider_key ? '(saved — leave blank to keep it)' : '(not set)'}</span>
            <input className="input" name="provider_key" type="password" autoComplete="off" placeholder={s.provider_key ? '••••••••••••' : 'Paste your provider API key'} />
          </label>
          <label className="label">Warn me when the provider balance is below (₦) <span className="font-medium text-sub">(0 turns the alert off)</span>
            <input className="input" name="provider_alert_below" type="number" step="100" min="0" defaultValue={s.provider_alert_below} />
          </label>
        </section>

        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-lg font-bold">Pricing</h2>
          <label className="label">Referral bonus (% of each top-up paid to the person who invited them) <span className="font-medium text-sub">(0 turns referrals off)</span>
            <input className="input" name="referral_percent" type="number" step="0.5" min="0" max="50" defaultValue={s.referral_percent} />
          </label>
          <label className="label">Flat markup (₦ added per 1,000)<input className="input" name="markup_flat" type="number" step="1" min="0" defaultValue={s.markup_flat} /></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="label">Extra markup (%) <span className="font-medium text-sub">(optional)</span><input className="input" name="markup_percent" type="number" step="0.1" min="0" defaultValue={s.markup_percent} /></label>
            <label className="label">Exchange rate (₦ per 1 provider currency)<input className="input" name="fx_rate" type="number" step="0.01" min="0" defaultValue={s.fx_rate} /></label>
          </div>
          <p className="text-sm text-sub">Price per 1,000 = provider cost × exchange rate (+ extra %) + flat markup. After changing these, go to Services and press “Apply to all prices”.</p>
        </section>

        <section className="card flex flex-col gap-4 p-6">
          <h2 className="text-lg font-bold">Payments</h2>
          <label className="label">Minimum top-up (₦)<input className="input" name="min_deposit" type="number" min="0" defaultValue={s.min_deposit} /></label>
          <label className="flex items-center gap-3 font-semibold"><input type="checkbox" name="paystack_enabled" defaultChecked={s.paystack_enabled} className="h-5 w-5 accent-rose" />Paystack</label>
          <label className="flex items-center gap-3 font-semibold"><input type="checkbox" name="flutterwave_enabled" defaultChecked={s.flutterwave_enabled} className="h-5 w-5 accent-rose" />Flutterwave</label>
          <div className="rounded-2xl bg-soft p-4 text-xs leading-relaxed text-muted">
            <p><strong className="text-ink">Paystack webhook:</strong> <code className="break-all">{site}/api/webhooks/paystack</code></p>
            <p className="mt-1"><strong className="text-ink">Flutterwave webhook:</strong> <code className="break-all">{site}/api/webhooks/flutterwave</code></p>
          </div>
        </section>

        <div className="xl:col-span-2">
          <SubmitButton className="btn-primary px-8 py-4" pendingText="Saving…">Save settings</SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
