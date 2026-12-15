import { router } from 'expo-router';
import { Fragment } from 'react';
import { View } from 'react-native';
import { ROLE_LABEL, type Role } from '@mren/core';
import { Button, Card, Divider, RaysRing, Row, Screen, Section, T, Tile, Tiles, ProgressBar } from '@mren/ui';
import { RequestCard } from '../RequestCard';
import { api, useSession } from '../session';
import { ampm, clock, isoDate, useNow, weekday } from '../time';
import { useData } from '../useData';
import { WORKSPACES, soonHref } from '../workspaces';
import { TodayHeader } from './Header';
import { NoticesPreview, ThisWeek, Thought } from './Student';

function Workspaces({ role }: { role: Role }) {
  return (
    <Section title="Workspaces">
      <Tiles>{WORKSPACES[role].map((w) => <Tile key={w.title} icon={w.icon} label={w.title} onPress={() => router.push(soonHref(w) as never)} />)}</Tiles>
    </Section>
  );
}

function Teaching({ now }: { now: Date }) {
  const date = isoDate(now);
  const q = useData(`timetable:${date}`, () => api.timetable(date));
  const day = (q.data?.periods ?? []).filter((p) => p.weekday === weekday(now));
  if (!q.data) return null;
  return (
    <Section title={`Teaching today · ${day.length}`} action="Timetable" onAction={() => router.push('/classes')}>
      <Card>
        {day.length === 0 ? <T>No classes today.</T> : day.map((p, i) => {
          const started = p.start <= clock(now);
          const on = started && clock(now) < p.end;
          return (
            <Fragment key={p.id}>
              {i ? <Divider /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}>
                <View style={{ width: 64 }}><T kind="small" tone={on ? 'liveText' : 'muted'}>{ampm(p.start)}</T></View>
                <View style={{ flex: 1 }}>
                  <T kind={on ? 'heading' : 'body'}>{p.subject}</T>
                  <T kind="small" tone="muted">{`${p.section} · ${p.room ?? ''}${p.status === 'cancelled' ? ' · cancelled' : ''}`}</T>
                </View>
                {started && p.status !== 'cancelled' ? <Button quiet={!on} tone={on ? 'live' : undefined} label="Mark" onPress={() => router.push(`/roster/${p.id}?date=${date}`)} /> : null}
              </View>
            </Fragment>
          );
        })}
      </Card>
    </Section>
  );
}

function Waiting() {
  const q = useData('approvals', api.approvals);
  if (!q.data) return null;
  return (
    <Section title={`Waiting for you · ${q.data.length}`} action="Approvals" onAction={() => router.push('/approvals')}>
      {q.data.length === 0 ? <Card><T tone="muted">Nothing waiting.</T></Card> : q.data.slice(0, 2).map((r) => <RequestCard key={r.id} r={r} href={`/approval/${r.id}`} />)}
    </Section>
  );
}

function Department({ now, college }: { now: Date; college?: boolean }) {
  const q = useData(`dept:${isoDate(now)}`, () => api.departmentAttendance(isoDate(now)));
  const d = q.data;
  if (!d) return null;
  return (
    <Section title={college ? 'Institute attendance today' : `${d.scope} attendance today`}>
      <Card>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <RaysRing percent={d.percent} size={88} />
          <View style={{ flex: 1, gap: 6 }}>
            <Row icon="alert-triangle" title={`${d.belowThreshold} students below the threshold`} onPress={() => router.push(soonHref(WORKSPACES.hod[0]!) as never)} />
          </View>
        </View>
        {d.sections.map((s) => (
          <View key={s.name} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><T kind="small">{`${college ? '' : 'Section '}${s.name}`}</T><T kind="small" tone="muted">{s.percent === null ? '–' : `${s.percent}%`}</T></View>
            <ProgressBar value={(s.percent ?? 0) / 100} tone={(s.percent ?? 0) < 75 ? 'blocking' : 'accent'} />
          </View>
        ))}
      </Card>
    </Section>
  );
}

export function StaffToday() {
  const { me } = useSession();
  const now = useNow();
  if (!me) return null;
  const role = me.role;
  return (
    <Screen padTop={false}>
      <TodayHeader now={now} name={me.name} line={[ROLE_LABEL[role], me.department, me.employee_id].filter(Boolean).join(' · ')} />
      {role === 'faculty' ? <><Teaching now={now} /><Waiting /></> : null}
      {role === 'hod' ? <><Department now={now} /><Teaching now={now} /></> : null}
      {role === 'principal' || role === 'chairman' ? <Department now={now} college /> : null}
      <Workspaces role={role} />
      <NoticesPreview />
      <ThisWeek />
      <Thought />
    </Screen>
  );
}
