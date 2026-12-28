'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';

export function Refresh() {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, 30000);
    return () => window.clearInterval(id);
  }, [router]);

  return (
    <button type="button" className="pill refresh" aria-busy={refreshing} onClick={() => startRefresh(() => router.refresh())}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M20 11a8 8 0 1 0-2.3 6.7M20 4v7h-7" />
      </svg>
      Refresh
    </button>
  );
}
