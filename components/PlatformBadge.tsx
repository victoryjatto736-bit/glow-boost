import { platformStyle } from '@/lib/platform';

export default function PlatformBadge({ platform, size = 40 }: { platform?: string | null; size?: number }) {
  const st = platformStyle(platform);
  return (
    <span aria-hidden className="flex flex-none items-center justify-center rounded-2xl font-display font-extrabold"
      style={{ width: size, height: size, background: st.bg, color: st.fg, fontSize: size * 0.34 }}>
      {st.short}
    </span>
  );
}
