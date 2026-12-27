'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useTransition } from 'react';

export function Refresh() {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') router.refresh();
    }, 20000);
    return () => window.clearInterval(id);
  }, [router]);

  return (
    <button type="button" className="refresh" aria-busy={refreshing} onClick={() => startRefresh(() => router.refresh())}>
      {refreshing ? 'Refreshing' : 'Refresh'}
    </button>
  );
}
