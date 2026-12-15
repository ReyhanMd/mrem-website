export interface Period {
  id: string; weekday: number; start: string; end: string; subject: string; code: string;
  teacher: string; room: string | null; section: string;
  status: 'scheduled' | 'substitute' | 'cancelled';
}

const minutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);

/** Current and next class. Cancelled periods are never "now" or "next". `now` is "HH:MM". */
export function nowNext(day: Period[], now: string) {
  const live = day.filter((p) => p.status !== 'cancelled').sort((a, b) => a.start.localeCompare(b.start));
  const current = live.find((p) => p.start <= now && now < p.end) ?? null;
  const next = live.find((p) => p.start > now) ?? null;
  return { current, next, minutesLeft: current ? minutes(current.end) - minutes(now) : null };
}
