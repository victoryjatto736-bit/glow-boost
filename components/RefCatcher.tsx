'use client';
import { useEffect } from 'react';

/** Remembers a referral code from any link like elmaboost.space/?ref=ada for 30 days. */
export default function RefCatcher() {
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get('ref');
    if (ref && /^[a-z0-9_.]{3,20}$/i.test(ref)) {
      document.cookie = `gb_ref=${encodeURIComponent(ref.toLowerCase())}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    }
  }, []);
  return null;
}
