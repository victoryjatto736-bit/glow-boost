import Icon from './Icon';

export default function StatCard({ label, value, icon, hint, tone = 'white' }: {
  label: string; value: string; icon: string; hint?: string; tone?: 'white' | 'petal' | 'ink';
}) {
  const tones = {
    white: 'bg-white border border-line',
    petal: 'bg-petal',
    ink: 'bg-ink text-white',
  };
  return (
    <div className={`flex flex-col gap-3 rounded-3xl p-5 ${tones[tone]}`}>
      <div className="flex items-center justify-between">
        <span className={`text-sm font-semibold ${tone === 'ink' ? 'text-mist' : 'text-sub'}`}>{label}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone === 'ink' ? 'bg-plum text-rose-light' : 'bg-soft text-rose'}`}>
          <Icon name={icon} size={18} />
        </span>
      </div>
      <span className="font-display text-[28px] font-extrabold leading-none tracking-tight">{value}</span>
      {hint && <span className={`text-xs font-semibold ${tone === 'ink' ? 'text-rose-light' : 'text-sub'}`}>{hint}</span>}
    </div>
  );
}
