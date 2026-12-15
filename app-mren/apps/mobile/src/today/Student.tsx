import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import type { CampusRequest } from '@mren/api';
import { UNSET } from '@mren/core';
import { Banner, Button, Card, Divider, ProgressBar, RaysRing, Row, Screen, Section, StatusChip, T, Tile, Tiles, useTheme } from '@mren/ui';
import { Fragment } from 'react';
import { RequestCard } from '../RequestCard';
import { api, useSession } from '../session';
import { ampm, clock, dayMonth, daysUntil, isoDate, timeOf, useNow, when } from '../time';
import { useData } from '../useData';
import { CAMPUS_LIFE, soonHref } from '../workspaces';
import { TodayHeader } from './Header';
import { NowNext } from './Classes';

export function LivePassCard({ passId }: { passId: string }) {
  const now = useNow(15_000);
  const q = useData(`pass:${passId}`, () => api.pass(passId));
  const p = q.data;
  if (!p || (p.state !== 'live' && p.state !== 'out')) return null;
  const from = new Date(p.validFrom).getTime();
  const to = p.validTo ? new Date(p.validTo).getTime() : null;
  const left = to ? Math.max(0, Math.round((to - now.getTime()) / 60_000)) : null;
  return (
    <Card tone="live">
      <T kind="label" tone="liveText">{p.state === 'out' ? 'Gate pass · out' : 'Gate pass · live'}</T>
      <T kind="title">{to ? `Valid till ${timeOf(p.validTo!)}` : 'Not returning today'}</T>
      {left !== null ? <T kind="small" tone="muted">{`${left} min left`}</T> : null}
      {to ? <ProgressBar tone="live" value={(to - now.getTime()) / (to - from)} /> : null}
      <Button tone="live" icon="maximize" label="Show pass" onPress={() => router.push(`/pass/${p.id}`)} />
    </Card>
  );
}

export function AttendanceCard({ studentId, who = 'You' }: { studentId?: string; who?: string }) {
  const q = useData(`attendance:${studentId ?? 'me'}`, () => api.attendance(studentId));
  const a = q.data;
  if (!a) return null;
  const safe = a.percent !== null && a.threshold !== null && a.percent >= a.threshold;
  return (
    <Section title="Attendance this semester" action="Subjects" onAction={() => router.push('/classes?view=attendance')}>
      <Card>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <RaysRing percent={a.percent} size={92} />
          <View style={{ flex: 1, gap: 4 }}>
            {a.threshold === null ? <StatusChip state="unset" label={`Threshold: ${UNSET}`} />
              : <StatusChip state={safe ? 'approved' : 'waiting'} label={safe ? 'Safe' : `Below ${a.threshold}%`} />}
            {a.canMiss !== null && a.threshold !== null ? (
              <T>{safe ? `${who} can miss ${a.canMiss} more ${a.canMiss === 1 ? 'class' : 'classes'} and stay above ${a.threshold}%.` : `${who} need${who === 'You' ? '' : 's'} to attend every class to reach ${a.threshold}%.`}</T>
            ) : null}
            {a.lastMarked ? <T kind="small" tone="muted">{`${a.attended} of ${a.held} classes · last marked ${timeOf(a.lastMarked.at)} by ${a.lastMarked.by}`}</T> : null}
          </View>
        </View>
      </Card>
    </Section>
  );
}

function NextExam() {
  const q = useData('exams', api.exams);
  const e = q.data;
  if (!e || !e.papers.length) return null;
  const first = e.papers[0]!;
  const days = daysUntil(first.date);
  return (
    <Section title={e.name} action="Exam desk" onAction={() => router.push('/classes?view=exams')}>
      <Card>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          <View>
            <T kind="hero">{String(Math.max(0, days))}</T>
            <T kind="small" tone="muted">{days === 1 ? 'day to go' : 'days to go'}</T>
          </View>
          <View style={{ flex: 1, gap: 2, justifyContent: 'center' }}>
            <T kind="heading">{first.name}</T>
            <T kind="small" tone="muted">{`${new Date(`${first.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} · ${first.time}`}</T>
            <T kind="small" tone="muted">{first.room ? `Room ${first.room} · Seat ${first.seat}` : 'Seating not published yet'}</T>
          </View>
        </View>
      </Card>
    </Section>
  );
}

export function NoticesPreview() {
  const q = useData('notices', api.circulars);
  if (!q.data?.length) return null;
  return (
    <Section title="Notices" action="All" onAction={() => router.push('/notices')}>
      <Card>
        {q.data.slice(0, 3).map((c, i) => (
          <Fragment key={c.id}>
            {i ? <Divider /> : null}
            <Row title={c.title} subtitle={`${c.from} · ${when(c.at)}`} dot={!c.read} onPress={() => router.push(`/notice/${c.id}`)} />
          </Fragment>
        ))}
      </Card>
    </Section>
  );
}

export function ThisWeek() {
  const t = useTheme();
  const now = new Date();
  const month = isoDate(now).slice(0, 7);
  const q = useData(`calendar:${month}`, () => api.calendar(month));
  const week = (q.data ?? []).filter((e) => { const d = daysUntil(e.date, now); return d >= 0 && d < 7; });
  if (!week.length) return null;
  return (
    <Section title="This week on campus" action="Calendar" onAction={() => router.push('/notices?view=calendar')}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
        {week.map((e, i) => (
          <View key={e.id} style={{ width: 170, minHeight: 130, padding: 14, gap: 4, borderRadius: t.radius, borderWidth: Math.max(1, t.borderWidth),
            borderColor: t.border, backgroundColor: i % 2 ? t.surface : t.liveSoft }}>
            <T kind="label" tone="muted">{new Date(`${e.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short' })}</T>
            <T kind="title">{String(new Date(`${e.date}T12:00:00`).getDate())}</T>
            <T kind="heading" lines={2}>{e.title}</T>
            <T kind="small" tone="muted">{[e.place, e.time && ampm(e.time)].filter(Boolean).join(' · ')}</T>
            {e.seatsLeft !== null ? <T kind="small" tone="liveText">{`${e.seatsLeft} seats left`}</T> : null}
          </View>
        ))}
      </ScrollView>
    </Section>
  );
}

export function Thought() {
  const q = useData('thought', api.thought);
  if (!q.data) return null;
  return (
    <Section title="Thought of the day">
      <Card><T kind="heading">{q.data.text}</T><T kind="small" tone="muted">{q.data.by}</T></Card>
    </Section>
  );
}

const inMotion = (r: CampusRequest) => r.status === 'waiting' || r.status === 'ready';

export function StudentToday() {
  const { me } = useSession();
  const now = useNow();
  const date = isoDate(now);
  const tt = useData(`timetable:${date}`, () => api.timetable(date));
  const reqs = useData('requests', api.requests);
  const hold = useData('hold', () => api.hold());
  const live = (reqs.data ?? []).filter((r) => r.type === 'gate_pass' && r.passId && r.status === 'approved');
  const moving = (reqs.data ?? []).filter(inMotion);
  if (!me) return null;
  return (
    <Screen onRefresh={() => { tt.refresh(); reqs.refresh(); }} refreshing={tt.loading && !!tt.data} padTop={false}>
      <TodayHeader now={now} name={me.name} line={[me.roll_no, me.section].filter(Boolean).join(' · ')} />
      {hold.data ? <Banner tone="blocking" icon="lock" text={`Hold: ${hold.data.reason}`} action="See why" onAction={() => router.push('/classes?view=attendance')} /> : null}
      {live.map((r) => <LivePassCard key={r.id} passId={r.passId!} />)}
      {tt.data ? <NowNext periods={tt.data.periods} now={now} /> : tt.error ? <Banner text={`Timetable: ${tt.error}`} /> : null}
      <AttendanceCard />
      <NextExam />
      <Section title="Shortcuts">
        <Tiles>
          <Tile icon="log-out" label="Gate pass" onPress={() => router.push('/ask/gate-pass')} />
          <Tile icon="calendar" label="Leave or OD" onPress={() => router.push('/ask/leave')} />
          <Tile icon="award" label="Certificate" onPress={() => router.push('/ask/certificate')} />
          <Tile icon="flag" label="Clubs" onPress={() => router.push(soonHref(CAMPUS_LIFE[0]!) as never)} />
        </Tiles>
      </Section>
      <Section title="Campus life" action="All" onAction={() => router.push('/campus-life')}>
        <Card>
          <Row icon="flag" title="Clubs" subtitle="Join a student club" onPress={() => router.push(soonHref(CAMPUS_LIFE[0]!) as never)} />
          <Divider />
          <Row icon="edit-3" title="Class tests" subtitle="Practice tests from your teachers" onPress={() => router.push(soonHref(CAMPUS_LIFE[1]!) as never)} />
          <Divider />
          <Row icon="grid" title="Everything in campus life" subtitle="Clubs, news, opportunities, hall of fame" onPress={() => router.push('/campus-life')} />
        </Card>
      </Section>
      {moving.length ? (
        <Section title={`Your requests · ${moving.length}`} action="All" onAction={() => router.push('/requests')}>
          {moving.map((r) => <RequestCard key={r.id} r={r} />)}
        </Section>
      ) : null}
      <NoticesPreview />
      <ThisWeek />
      <Thought />
      <T kind="small" tone="muted" center>{`Updated ${ampm(clock(now))}`}</T>
    </Screen>
  );
}
