// Grey shimmering placeholders shown instantly while a page loads.
export function Bone({ className = '' }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-2xl bg-[#F3E6EC] motion-reduce:animate-none ${className}`} />;
}

export default function PageSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="flex flex-col gap-6" role="status" aria-label="Loading">
      <span className="sr-only">Loading…</span>
      <div className="flex flex-col gap-2"><Bone className="h-9 w-48" /><Bone className="h-4 w-72 max-w-full" /></div>
      <Bone className="h-28 w-full rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: cards }, (_, i) => <Bone key={i} className="h-28 rounded-3xl" />)}
      </div>
      <div className="flex flex-col gap-3">
        {Array.from({ length: 4 }, (_, i) => <Bone key={i} className="h-20 rounded-3xl" />)}
      </div>
    </div>
  );
}
