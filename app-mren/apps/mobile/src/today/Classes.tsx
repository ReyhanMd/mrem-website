import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { nowNext, type Period } from '@mren/core';
import { Card, Divider, Section, StatusChip, T, useTheme } from '@mren/ui';
import { ampm, clock, weekday } from '../time';

/** "Today · 7 periods": a strip of the day, then the class now and the one after. */
export function NowNext({ periods, now, teaching }: { periods: Period[]; now: Date; teaching?: boolean }) {
  const t = useTheme();
  const day = periods.filter((p) => p.weekday === weekday(now)).sort((a, b) => a.start.localeCompare(b.start));
  const { current, next, minutesLeft } = nowNext(day, clock(now));
  if (!day.length) return <Section title="Today"><Card><T>No classes today.</T></Card></Section>;
  const index = (p: Period) => day.indexOf(p) + 1;
  return (
    <Section title={`Today · ${day.length} periods`} action="Timetable" onAction={() => router.push('/classes')}>
      <Card highlight={!!current}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {day.map((p) => {
            const on = p.id === current?.id;
            const past = p.end <= clock(now);
            return (
              <View key={p.id} accessibilityLabel={`${p.subject} ${p.start}${p.status === 'cancelled' ? ', cancelled' : ''}`}
                style={{ width: 52, paddingVertical: 6, alignItems: 'center', borderRadius: 8, borderWidth: 1,
                  borderColor: on ? t.live : t.border, backgroundColor: on ? t.liveSoft : 'transparent', opacity: past && !on ? 0.5 : 1 }}>
                <T kind="small" strike={p.status === 'cancelled'}>{p.code}</T>
                <T kind="label" tone="muted">{p.start}</T>
              </View>
            );
          })}
        </ScrollView>
        {current ? (
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <T kind="label" tone="liveText">{`Now · period ${index(current)} · ${current.start}–${current.end}`}</T>
              <T kind="title">{current.subject}</T>
              <T kind="small" tone="muted">{`${current.room ?? ''} · ${teaching ? current.section : current.teacher}`}</T>
              {current.status === 'substitute' ? <StatusChip state="substitute" label="Substitute today" /> : null}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <T kind="display" tone="liveText">{String(minutesLeft)}</T>
              <T kind="small" tone="muted">min left</T>
            </View>
          </View>
        ) : null}
        {current && next ? <Divider /> : null}
        {next ? (
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <T kind="label" tone="muted">{current ? 'Next' : `Next · period ${index(next)}`}</T>
              <T kind={current ? 'body' : 'title'}>{next.subject}</T>
              {next.status === 'substitute' ? <StatusChip state="substitute" label="Substitute today" /> : null}
            </View>
            <T kind="small" tone="muted">{`${ampm(next.start)} · ${next.room ?? ''}`}</T>
          </View>
        ) : !current ? <T>No more classes today.</T> : null}
      </Card>
    </Section>
  );
}
