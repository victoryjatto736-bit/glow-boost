import Link from 'next/link';

// Brand logo. On light backgrounds: the full ElmaBoost wordmark.
// On dark backgrounds (light = true): the crown mark with the site name in white,
// because the dark "Elma" lettering would disappear on a dark background.
export default function Logo({ name, href = '/', light = false, size = 'md' }: {
  name: string; href?: string; light?: boolean; size?: 'sm' | 'md';
}) {
  if (light) {
    return (
      <Link href={href} className="flex items-center gap-2.5 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/mark.png" alt="" width={40} height={40} className="h-10 w-10" />
        <span className="font-display text-[22px] font-extrabold tracking-tight">{name}</span>
      </Link>
    );
  }
  const h = size === 'sm' ? 'h-8' : 'h-10 sm:h-11';
  return (
    <Link href={href} className="flex items-center" aria-label={`${name} home`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/logo.png" alt={name} width={720} height={157} className={`${h} w-auto`} />
    </Link>
  );
}
