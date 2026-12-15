import { router } from 'expo-router';
import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';
import { ROLE_LABEL, type Role } from '@mren/core';
import type { PaperAhead } from '@mren/api';
import { Button, Card, Divider, Figures, Row, Screen, Section, StatusChip, T } from '@mren/ui';
import { RequestCard } from '../RequestCard';
import { api, useSession } from '../session';
import { ampm, clock, isoDate, timeOf, useNow, weekday } from '../time';
import { useData } from '../useData';
import { WORKSPACES, soonHref } from '../workspaces';
import { TodayHeader } from './Header';
import { NoticesPreview, ThisWeek, Thought } from './Student';

const longDate = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/** Rows inside one card, with dividers between them. */
function Rows({ children }: { children: ReactNode[] }) {
  return <Card>{children.map((c, i) => <Fragment key={i}>{i ? <Divider /> : null}{c}</Fragment>)}</Card>;
}

function Workspaces({ role }: { role: Role }) {
  return (
    <Section title="Workspaces">
      <Rows>{WORKSPACES[role].map((w) => <Row key={w.title} icon={w.icon} title={w.title} subtitle={w.hint} onPress={() => router.push(soonHref(w) as never)} />)}</Rows>
    </Section>
  );
}

// ---- Faculty ---------------------------------------------------------------------------------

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

// ---- HOD and Principal -----------------------------------------------------------------------

function Pulse({ college }: { college?: boolean }) {
  const q = useData('pulse', api.pulse);
  const p = q.data;
  if (!p) return null;
  const below = p.threshold === null ? 'Below the threshold' : `Below ${p.threshold}%`;
  return (
    <>
      <Section title={college ? 'Institute pulse' : `${p.scope} pulse`}>
        <Card>
          <T kind="small" tone="muted">Attendance this semester</T>
          <Figures items={[
            { value: p.percent === null ? '–' : String(p.percent), unit: p.percent === null ? undefined : '%', label: 'Classes attended' },
            { value: String(p.belowThreshold), label: below, tone: 'liveText' },
            { value: String(p.students), label: 'Students' },
          ]} />
        </Card>
      </Section>
      <Section title={college ? 'By department' : 'By section'}>
        <Rows>{p.groups.map((g) => (
          <Row key={g.name} icon={college ? 'layers' : 'users'} title={g.name}
            subtitle={`${g.students} students · ${g.percent === null ? 'nothing marked yet' : `${g.percent}% attended`}`}
            right={g.belowThreshold ? <StatusChip state="below" label={`${g.belowThreshold} ${p.threshold === null ? 'below' : `below ${p.threshold}%`}`} /> : undefined}
            onPress={() => router.push(soonHref(WORKSPACES.hod[0]!) as never)} />
        ))}</Rows>
      </Section>
    </>
  );
}

const paperLine = (x: PaperAhead) => `${x.exam} · ${longDate(x.date)} · ${x.session === 'FN' ? 'Forenoon' : 'Afternoon'} · ${x.department} · ${x.seated} seated`;

function ExamsAhead() {
  const q = useData('exams-ahead', api.examsAhead);
  if (!q.data) return null;
  return (
    <Section title="Exams ahead" action={`${q.data.length} papers`} onAction={() => router.push('/notices?view=calendar')}>
      {q.data.length === 0 ? <Card><T tone="muted">No papers scheduled.</T></Card> : (
        <Rows>{q.data.map((x) => (
          <View key={`${x.code}-${x.department}`} style={{ paddingVertical: 8, gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><T kind="heading">{x.name}</T></View>
              <StatusChip state={x.seatingOut ? 'approved' : 'waiting'} label={x.seatingOut ? 'Seating out' : 'Seating due'} />
            </View>
            <T kind="small" tone="muted">{paperLine(x)}</T>
          </View>
        ))}</Rows>
      )}
    </Section>
  );
}

// ---- Administration --------------------------------------------------------------------------

const QUEUE_LABEL = { new: 'New', in_review: 'In review', ready: 'Ready to collect' } as const;

function CertificateQueue() {
  const q = useData('certificate-queue', api.certificateQueue);
  const c = q.data;
  if (!c) return null;
  return (
    <Section title={`Certificate queue · ${c.new + c.inReview + c.ready} open`}>
      <Card>
        <Figures items={[{ value: String(c.new), label: 'New', tone: 'liveText' }, { value: String(c.inReview), label: 'In review' }, { value: String(c.ready), label: 'Ready to collect', tone: 'success' }]} />
      </Card>
      {c.items.length ? (
        <Rows>{c.items.map((i) => (
          <View key={i.id} style={{ paddingVertical: 8, gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}><T kind="heading">{`${i.student} · ${i.kind}`}</T></View>
              <StatusChip state={i.status === 'ready' ? 'ready' : 'waiting'} label={QUEUE_LABEL[i.status]} />
            </View>
            <T kind="small" tone="muted">{`${i.programme} · requested ${longDate(i.requestedAt)}`}</T>
          </View>
        ))}</Rows>
      ) : <Card><T tone="muted">The queue is clear.</T></Card>}
    </Section>
  );
}

// ---- Library ---------------------------------------------------------------------------------

function LibraryDesk() {
  const q = useData('library-desk', api.libraryDesk);
  const d = q.data;
  if (!d) return null;
  return (
    <>
      <Section title="The desk today" action="Circulation" onAction={() => router.push('/circulation')}>
        <Card>
          <Figures items={[{ value: String(d.inside), label: 'In the library', tone: 'liveText' }, { value: String(d.entriesToday), label: 'Entries today' },
            { value: String(d.overdue), label: 'Overdue', tone: d.overdue ? 'blocking' : 'text' }]} />
        </Card>
      </Section>
      <Section title={`Due back today · ${d.dueToday.length}`}>
        {d.dueToday.length === 0 ? <Card><T tone="muted">Nothing due back today.</T></Card> : (
          <Rows>{d.dueToday.map((l) => (
            <Row key={l.copy} icon="book" title={l.title} subtitle={`${l.borrower} · ${l.roll} · ${l.copy}`} right={<StatusChip state="waiting" label="Due today" />} />
          ))}</Rows>
        )}
      </Section>
      <Section title={`Overdue · ${d.overdue}`}>
        <Rows>{d.overdueLoans.map((l) => (
          <Row key={l.copy} icon="book" title={l.title} subtitle={`${l.borrower} · ${l.roll} · due ${longDate(l.due)}`}
            right={<StatusChip state="late" label={`${l.daysLate} ${l.daysLate === 1 ? 'day' : 'days'} late`} />} />
        ))}</Rows>
      </Section>
      {d.reservations.length ? (
        <Section title={`Reservations · ${d.reservations.length}`}>
          <Rows>{d.reservations.map((r) => (
            <Row key={`${r.title}-${r.borrower}`} icon="bookmark" title={r.title} subtitle={`${r.borrower} · placed ${longDate(r.placedAt)}`}
              right={<StatusChip state={r.ready ? 'ready' : 'waiting'} label={r.ready ? 'Ready' : 'Waiting'} />} />
          ))}</Rows>
        </Section>
      ) : null}
      <Section title="Latest at the desk">
        <Rows>{d.latest.map((e) => (
          <Row key={`${e.roll}-${e.at}`} icon={e.direction === 'entry' ? 'log-in' : 'log-out'} title={`${e.direction === 'entry' ? 'Entry' : 'Exit'} · ${e.name}`}
            subtitle={`${timeOf(e.at)} · ${e.roll}`} />
        ))}</Rows>
      </Section>
    </>
  );
}

// ---- Today, by role --------------------------------------------------------------------------

export function StaffToday() {
  const { me } = useSession();
  const now = useNow();
  if (!me) return null;
  const role = me.role;
  const body: Partial<Record<Role, ReactNode>> = {
    faculty: <><Teaching now={now} /><Waiting /><Workspaces role={role} /><NoticesPreview /><ThisWeek /><Thought /></>,
    hod: <><Pulse /><ExamsAhead /><Workspaces role={role} /></>,
    principal: <><Pulse college /><ExamsAhead /><Workspaces role={role} /></>,
    chairman: <><NoticesPreview /><Workspaces role={role} /></>,
    admin: <><CertificateQueue /><NoticesPreview /><Workspaces role={role} /></>,
    exam: <><ExamsAhead /><NoticesPreview /><Workspaces role={role} /></>,
    library: <><LibraryDesk /><Workspaces role={role} /></>,
    tnp: <><NoticesPreview /><Workspaces role={role} /></>,
  };
  return (
    <Screen padTop={false}>
      <TodayHeader now={now} name={me.name} line={[ROLE_LABEL[role], me.department, me.employee_id].filter(Boolean).join(' · ')} />
      {body[role] ?? <Workspaces role={role} />}
    </Screen>
  );
}
