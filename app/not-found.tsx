import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-5 text-center">
      <span className="font-display text-8xl font-extrabold text-petal">404</span>
      <h1 className="text-3xl font-extrabold">This page went missing</h1>
      <Link href="/" className="btn-primary">Back home</Link>
    </main>
  );
}
