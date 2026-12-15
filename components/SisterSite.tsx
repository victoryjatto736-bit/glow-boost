import Icon from './Icon';

const URL = 'https://www.deedeeverify.co/';

// Promo for our sister site DeeDeeVerify (virtual numbers for OTP verification).
export default function SisterSite({ compact = false }: { compact?: boolean }) {
  return (
    <a href={URL} target="_blank" rel="noopener"
      className={`group relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-ink text-white no-underline transition hover:-translate-y-0.5 sm:flex-row sm:items-center ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-rose/40 blur-3xl" />
      <span className={`relative flex flex-none items-center justify-center rounded-2xl bg-plum text-rose-light ${compact ? 'h-12 w-12' : 'h-14 w-14'}`}>
        <Icon name="phone" size={compact ? 22 : 26} />
      </span>
      <span className="relative flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-xs font-bold uppercase tracking-wider text-rose-light">From our brother website</span>
        <span className={`font-display font-extrabold leading-tight ${compact ? 'text-lg' : 'text-2xl sm:text-3xl'}`}>
          Need a virtual number for verification?
        </span>
        <span className="text-sm text-mist">
          Get numbers to receive OTP codes for WhatsApp, Telegram, Instagram, TikTok and more on DeeDeeVerify.
        </span>
      </span>
      <span className="btn relative flex-none self-start bg-white text-ink group-hover:bg-blush sm:self-center">
        Visit DeeDeeVerify <Icon name="arrow" size={16} />
      </span>
    </a>
  );
}
