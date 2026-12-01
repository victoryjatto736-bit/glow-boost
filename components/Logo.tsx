import Link from 'next/link';
import Icon from './Icon';

export default function Logo({ name, href = '/', light = false }: { name: string; href?: string; light?: boolean }) {
  return (
    <Link href={href} className={`flex items-center gap-2.5 ${light ? 'text-white' : 'text-ink'}`}>
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose text-white shadow-glow">
        <Icon name="sparkle" size={22} />
      </span>
      <span className="font-display text-[22px] font-extrabold tracking-tight">{name}</span>
    </Link>
  );
}
