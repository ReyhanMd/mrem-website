import { router } from 'expo-router';
import { Card, Row, Screen, Section, T } from '@mren/ui';
import { api, useSession } from '../session';
import { isoDate, useNow, dayMonth } from '../time';
import { useData } from '../useData';
import { TodayHeader } from './Header';
import { NowNext } from './Classes';
import { AttendanceCard, NoticesPreview, ThisWeek } from './Student';

export function ParentToday() {
  const { me } = useSession();
  const now = useNow();
  const wards = useData('wards', api.wards);
  const child = wards.data?.[0];
  const date = isoDate(now);
  const tt = useData(`timetable:${date}`, () => api.timetable(date));
  const fees = useData(`fees:${child?.id ?? ''}`, () => api.fees(child?.id));
  const due = (fees.data ?? []).filter((f) => !f.paid);
  if (!me) return null;
  return (
    <Screen padTop={false}>
      <TodayHeader now={now} name={me.name} line={child ? `${child.name}'s day · ${child.roll} · ${child.section}` : undefined} />
      {tt.data ? <NowNext periods={tt.data.periods} now={now} /> : null}
      {child ? <AttendanceCard studentId={child.id} who={child.name.split(' ')[0]} /> : null}
      {due.length ? (
        <Section title="Dues" action="Fees" onAction={() => router.push('/fees')}>
          <Card>
            <T kind="title">{`₹${due.reduce((n, f) => n + f.amount, 0).toLocaleString('en-IN')}`}</T>
            <T tone="muted">{`${due.length} due · next by ${dayMonth(due[0]!.due)}`}</T>
          </Card>
        </Section>
      ) : null}
      <Section title="For parents">
        <Card>
          <Row icon="users" title="Book a meeting" subtitle="With the mentor or HOD" onPress={() => router.push('/meetings')} />
        </Card>
      </Section>
      <NoticesPreview />
      <ThisWeek />
    </Screen>
  );
}
