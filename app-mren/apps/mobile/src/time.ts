import { useEffect, useState } from 'react';

const pad = (n: number) => String(n).padStart(2, '0');
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const clock = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** 1 = Monday ... 7 = Sunday */
export const weekday = (d: Date) => d.getDay() || 7;
export const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "11:20" -> "11:20 am" */
export function ampm(hm: string) {
  const [h = 0, m = 0] = hm.split(':').map(Number);
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`;
}
export const timeOf = (iso: string) => ampm(clock(new Date(iso)));
export const dayMonth = (iso: string) => new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export const daysUntil = (date: string, from = new Date()) => Math.round((new Date(`${date}T00:00:00`).getTime() - new Date(`${isoDate(from)}T00:00:00`).getTime()) / 86_400_000);

/** "Today", "Yesterday", or "4 Dec". */
export function when(iso: string, now = new Date()) {
  const d = daysUntil(isoDate(new Date(iso)), now);
  return d === 0 ? `Today ${timeOf(iso)}` : d === -1 ? 'Yesterday' : dayMonth(iso);
}

export function useNow(everyMs = 30_000) {
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), everyMs); return () => clearInterval(t); }, [everyMs]);
  return now;
}

export function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}
