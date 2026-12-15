import { Bone } from '@/components/Skeleton';
export default function Loading() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 pt-24" role="status" aria-label="Loading services">
      <span className="sr-only">Loading…</span>
      <Bone className="h-12 w-80 max-w-full" />
      <Bone className="h-5 w-96 max-w-full" />
      <div className="flex gap-2">{Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-10 w-24 rounded-full" />)}</div>
      {Array.from({ length: 6 }, (_, i) => <Bone key={i} className="h-20 rounded-3xl" />)}
    </div>
  );
}
