import { nowNext } from '@mren/core';
import { Card, EmptyState, Loading, OfflineBanner, Screen, T } from '@mren/ui';
import { PeriodRow } from '../../src/PeriodRow';
import { api, useSession } from '../../src/session';
import { clock, isoDate, useNow, weekday } from '../../src/time';
import { useData } from '../../src/useData';

const HAS_CLASSES = ['student', 'parent', 'faculty', 'hod'];

export default function Today() {
  const { me } = useSession();
  const now = useNow();
  if (!me) return null;
  return HAS_CLASSES.includes(me.role)
    ? <Classes key={`${me.role}:${isoDate(now)}`} now={now} name={me.name} teaching={me.role === 'faculty' || me.role === 'hod'} />
    : (
      <Screen>
        <T kind="title">{me.name}</T>
        <EmptyState title="Nothing here yet" hint="Workspaces for your role arrive in later sprints." />
      </Screen>
    );
}

function Classes({ now, name, teaching }: { now: Date; name: string; teaching: boolean }) {
  const date = isoDate(now);
  const { data, asOf, offline, error, loading, refresh } = useData(`timetable:${date}`, () => api.timetable(date));
  const day = (data?.periods ?? []).filter((p) => p.weekday === weekday(now));
  const { current, next, minutesLeft } = nowNext(day, clock(now));

  return (
    <Screen onRefresh={refresh} refreshing={loading && !!data}>
      <T kind="title">{name}</T>
      <T tone="muted">{now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</T>
      {offline && asOf ? <OfflineBanner asOf={asOf} /> : null}
      {error ? <EmptyState title="Could not load your classes" hint={error} /> : null}
      {loading && !data ? <Loading /> : null}
      {data ? (
        <>
          <Card highlight={!!current}>
            <T kind="small" tone="muted">Now</T>
            <T kind="heading">{current ? current.subject : 'No class right now'}</T>
            {current ? <T tone="accent">{`${minutesLeft} min left`}</T> : null}
            <T tone="muted">{next ? `Next: ${next.subject} at ${next.start}` : 'No more classes today'}</T>
          </Card>
          <T kind="heading">Today’s classes</T>
          {day.length === 0 ? <EmptyState title="No classes today" /> : day.map((p) => <PeriodRow key={p.id} period={p} now={p.id === current?.id} showSection={teaching} />)}
        </>
      ) : null}
    </Screen>
  );
}
