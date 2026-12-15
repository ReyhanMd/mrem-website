import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { UNSET, nowNext, type Period } from '@mren/core';
import type { Mark } from '@mren/api';
import { Card, Chips, Divider, EmptyState, RaysRing, Screen, Segmented, StatusChip, T } from '@mren/ui';
import { Fragment } from 'react';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { clock, DAY_NAMES, daysUntil, isoDate, useNow, weekday } from '../../../src/time';
import { useData } from '../../../src/useData';

type View3 = 'timetable' | 'attendance' | 'exams';

function PeriodCard({ p, now }: { p: Period; now: boolean }) {
  return (
    <Card highlight={now}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <T kind="small" tone={now ? 'liveText' : 'muted'}>{`${p.start} – ${p.end}${p.room ? ` · ${p.room}` : ''}`}</T>
        {now ? <StatusChip state="now" label="Now" /> : null}
      </View>
      <T kind="heading" strike={p.status === 'cancelled'}>{p.subject}</T>
      <T tone="muted">{p.teacher}</T>
      {p.status === 'substitute' ? <StatusChip state="substitute" label="Substitute today" /> : null}
      {p.status === 'cancelled' ? <StatusChip state="cancelled" label="Cancelled" /> : null}
    </Card>
  );
}

function Timetable() {
  const now = useNow();
  const date = isoDate(now);
  const today = weekday(now);
  const [day, setDay] = useState(today > 6 ? 1 : today);
  const q = useData(`timetable:${date}`, () => api.timetable(date));
  return (
    <>
      <Chips options={DAY_NAMES.map((label, i) => ({ value: i + 1, label }))} value={day} onChange={setDay} />
      <Status q={q} what="Timetable">
        {(d) => {
          const periods = d.periods.filter((p) => p.weekday === day);
          const current = day === today ? nowNext(periods, clock(now)).current : null;
          return periods.length ? periods.map((p) => <PeriodCard key={p.id} p={p} now={p.id === current?.id} />) : <EmptyState icon="coffee" title="No classes on this day" />;
        }}
      </Status>
    </>
  );
}

const MARK: Record<Mark, [string, string]> = { present: ['●', 'Present'], absent: ['○', 'Absent'], late: ['◐', 'Late'], on_duty: ['◆', 'On duty'], cancelled: ['–', 'Cancelled'] };

function Strip({ marks }: { marks: { date: string; mark: Mark }[] }) {
  const tone = (m: Mark): 'blocking' | 'attention' | 'muted' | 'success' => (m === 'absent' ? 'blocking' : m === 'late' ? 'attention' : m === 'cancelled' ? 'muted' : 'success');
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityLabel={`Recent classes: ${marks.map((m) => MARK[m.mark][1]).join(', ')}`}>
      {marks.map((m, i) => <T key={i} kind="small" tone={tone(m.mark)}>{MARK[m.mark][0]}</T>)}
    </View>
  );
}

function Attendance() {
  const q = useData('attendance:me', () => api.attendance());
  return (
    <Status q={q} what="Attendance">
      {(a) => (
        <>
          <Card>
            <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
              <RaysRing percent={a.percent} size={110} />
              <View style={{ flex: 1, gap: 4 }}>
                <T kind="heading">{`${a.attended} of ${a.held} classes`}</T>
                <T tone="muted">{a.threshold === null ? `Threshold: ${UNSET}` : `Threshold ${a.threshold}%`}</T>
                {a.canMiss !== null ? <T>{`You can miss ${a.canMiss} more ${a.canMiss === 1 ? 'class' : 'classes'}.`}</T> : null}
              </View>
            </View>
            <T kind="small" tone="muted">On duty counts as present. Cancelled classes are not counted.</T>
          </Card>
          <T kind="label" tone="muted">By subject · weakest first</T>
          <Card>
            {a.subjects.map((s, i) => (
              <Fragment key={s.code}>
                {i ? <Divider /> : null}
                <View style={{ gap: 4, paddingVertical: 6 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                    <View style={{ flex: 1 }}><T kind="heading">{s.name}</T><T kind="small" tone="muted">{s.teacher}</T></View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <T kind="heading" tone={a.threshold !== null && s.percent < a.threshold ? 'blocking' : 'text'}>{`${s.percent}%`}</T>
                      <T kind="small" tone="muted">{`${s.attended}/${s.held}`}</T>
                    </View>
                  </View>
                  <Strip marks={s.recent} />
                </View>
              </Fragment>
            ))}
          </Card>
          <T kind="small" tone="muted">{Object.values(MARK).map(([sym, label]) => `${sym} ${label}`).join('   ')}</T>
        </>
      )}
    </Status>
  );
}

function Exams() {
  const q = useData('exams', api.exams);
  return (
    <Status q={q} what="Exams">
      {(e) => !e ? <EmptyState icon="calendar" title="No exam scheduled" /> : (
        <>
          <Card>
            <T kind="label" tone="liveText">Hall ticket</T>
            <T kind="title">{e.name}</T>
            <T tone="muted">{`${Math.max(0, daysUntil(e.papers[0]!.date))} days to the first paper`}</T>
          </Card>
          {e.papers.map((p) => (
            <Card key={p.code}>
              <T kind="small" tone="muted">{`${new Date(`${p.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · ${p.session} · ${p.time}`}</T>
              <T kind="heading">{p.name}</T>
              {p.room ? <T>{`Room ${p.room} · Seat ${p.seat}`}</T> : <StatusChip state="waiting" label="Seating not published yet" />}
            </Card>
          ))}
        </>
      )}
    </Status>
  );
}

export default function Classes() {
  const params = useLocalSearchParams<{ view?: View3 }>();
  const [view, setView] = useState<View3>(params.view ?? 'timetable');
  useEffect(() => { if (params.view) setView(params.view); }, [params.view]);
  return (
    <Screen>
      <Segmented options={[{ value: 'timetable', label: 'Timetable' }, { value: 'attendance', label: 'Attendance' }, { value: 'exams', label: 'Exams' }]}
        value={view} onChange={(v) => { setView(v); router.setParams({ view: v }); }} />
      {view === 'timetable' ? <Timetable /> : view === 'attendance' ? <Attendance /> : <Exams />}
    </Screen>
  );
}
