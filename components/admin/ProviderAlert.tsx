import { providerBalance } from '@/lib/providerBalance';
import { getSettings } from '@/lib/settings';
import { naira } from '@/lib/format';
import Icon from '@/components/Icon';

/** Red banner on every admin page when the BlaqViral balance is getting low. */
export default async function ProviderAlert() {
  const [b, s] = await Promise.all([providerBalance().catch(() => null), getSettings()]);
  if (!b || !(s.provider_alert_below > 0) || b.balance >= s.provider_alert_below) return null;
  const empty = b.balance < 1;
  return (
    <div role="alert" className="mb-6 flex flex-wrap items-center gap-4 rounded-3xl bg-[#A3123F] p-5 text-white shadow-glow">
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-white/15"><Icon name="wallet" size={22} /></span>
      <div className="flex min-w-0 flex-1 flex-col">
        <strong className="text-lg">{empty ? 'BlaqViral balance is empty!' : 'BlaqViral balance is running low'}</strong>
        <span className="text-sm text-white/90">
          Only <strong>{naira(b.balance)}</strong> left (alert below {naira(s.provider_alert_below)}). New orders will wait in the queue until you top up.
        </span>
      </div>
      <a href="https://blaqviral.com" target="_blank" rel="noopener noreferrer" className="btn flex-none bg-white text-[#A3123F] hover:bg-blush">Top up BlaqViral</a>
    </div>
  );
}
