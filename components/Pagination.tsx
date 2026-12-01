import Link from 'next/link';

export default function Pagination({ page, pages, base, params }: {
  page: number; pages: number; base: string; params?: Record<string, string | undefined>;
}) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => v && q.set(k, v));
    q.set('page', String(p));
    return `${base}?${q.toString()}`;
  };
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 px-5 py-4 text-sm font-semibold">
      <span className="text-sub">Page {page} of {pages}</span>
      <div className="flex gap-2">
        {page > 1 && <Link className="btn-ghost px-4 py-2" href={href(page - 1)}>Previous</Link>}
        {page < pages && <Link className="btn-ghost px-4 py-2" href={href(page + 1)}>Next</Link>}
      </div>
    </nav>
  );
}
