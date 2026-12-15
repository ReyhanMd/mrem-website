import { useState } from 'react';
import { nowNext } from '@mren/core';
import { Chips, EmptyState, Loading, OfflineBanner, Screen } from '@mren/ui';
import { PeriodRow } from '../../src/PeriodRow';
import { api } from '../../src/session';
import { clock, DAY_NAMES, isoDate, useNow, weekday } from '../../src/time';
import { useData } from '../../src/useData';

export default function Timetable() {
  const now = useNow();
  const date = isoDate(now);
  const today = weekday(now);
  const [day, setDay] = useState(today > 6 ? 1 : today);
  const { data, asOf, offline, error, loading, refresh } = useData(`timetable:${date}`, () => api.timetable(date));
  const periods = (data?.periods ?? []).filter((p) => p.weekday === day);
  const current = day === today ? nowNext(periods, clock(now)).current : null;

  return (
    <Screen onRefresh={refresh} refreshing={loading && !!data}>
      <Chips options={DAY_NAMES.map((label, i) => ({ value: i + 1, label }))} value={day} onChange={setDay} />
      {offline && asOf ? <OfflineBanner asOf={asOf} /> : null}
      {error ? <EmptyState title="Could not load the timetable" hint={error} /> : null}
      {loading && !data ? <Loading /> : null}
      {data && periods.length === 0 ? <EmptyState title="No classes on this day" /> : null}
      {periods.map((p) => <PeriodRow key={p.id} period={p} now={p.id === current?.id} />)}
    </Screen>
  );
}
