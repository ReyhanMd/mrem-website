import type { Period } from '@mren/core';
import { Card, StatusChip, T } from '@mren/ui';

export function PeriodRow({ period: p, now, showSection }: { period: Period; now?: boolean; showSection?: boolean }) {
  return (
    <Card highlight={now}>
      <T kind="small" tone="muted">{`${p.start} – ${p.end}${p.room ? ` · ${p.room}` : ''}`}</T>
      <T kind="heading" strike={p.status === 'cancelled'}>{p.subject}</T>
      <T tone="muted">{showSection ? p.section : p.teacher}</T>
      {now ? <StatusChip state="now" label="Now" /> : null}
      {p.status === 'substitute' ? <StatusChip state="substitute" label="Substitute today" /> : null}
      {p.status === 'cancelled' ? <StatusChip state="cancelled" label="Cancelled" /> : null}
    </Card>
  );
}
