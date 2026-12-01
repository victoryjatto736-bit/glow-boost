'use client';
import { useState } from 'react';
import Icon from './Icon';

export default function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn-ghost px-4 py-2 text-sm"
      onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}>
      <Icon name={done ? 'check' : 'copy'} size={16} />{done ? 'Copied' : label}
    </button>
  );
}
