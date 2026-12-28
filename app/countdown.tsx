'use client';

import { useSyncExternalStore } from 'react';

// The same clock as the home page. Keep in step with count() in public/arena/arena.js.
const START = Date.parse('2027-01-02T10:00:00+05:30');
const DATE = '2 Jan 2027';

function label() {
  const s = Math.floor((START - Date.now()) / 1000);
  if (s <= 0) return s > -14400 ? 'Live now' : DATE;
  return `Starts in ${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h ${Math.floor((s % 3600) / 60)}m ${s % 60}s`;
}

function everySecond(update: () => void) {
  const id = window.setInterval(update, 1000);
  return () => window.clearInterval(id);
}

export function Countdown() {
  return useSyncExternalStore(everySecond, label, () => DATE);
}
