'use client';
import { useEffect, useState } from 'react';

export default function RotatingWord({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  const [out, setOut] = useState(false);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => {
      setOut(true);
      setTimeout(() => { setI((x) => (x + 1) % words.length); setOut(false); }, 300);
    }, 2400);
    return () => clearInterval(t);
  }, [words.length]);
  return (
    <span className="relative inline-block">
      <span className="sr-only">{words.join(', ')}</span>
      <span aria-hidden className={`inline-block bg-gradient-to-r from-rose to-[#E8558A] bg-clip-text text-transparent transition duration-300 ${
        out ? '-translate-y-3 opacity-0' : 'translate-y-0 opacity-100'}`}>
        {words[i]}
      </span>
    </span>
  );
}
