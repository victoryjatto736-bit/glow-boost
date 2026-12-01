'use client';
import { useState } from 'react';
import Icon from '@/components/Icon';

export default function PasswordInput({ name, autoComplete, placeholder, onValue }: {
  name: string; autoComplete: string; placeholder?: string; onValue?: (v: string) => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        className="input pr-14"
        type={show ? 'text' : 'password'}
        name={name}
        id={name}
        required
        minLength={name === 'password' && autoComplete === 'new-password' ? 8 : undefined}
        autoComplete={autoComplete}
        placeholder={placeholder}
        onChange={(e) => onValue?.(e.target.value)}
      />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}
        className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-xl text-sub hover:bg-soft">
        <Icon name={show ? 'close' : 'eye'} size={18} />
      </button>
    </div>
  );
}
