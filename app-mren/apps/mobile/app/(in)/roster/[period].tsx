import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Mark } from '@mren/api';
import { Banner, Button, Card, Field, Icon, Screen, T, useTheme } from '@mren/ui';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { isoDate } from '../../../src/time';
import { useData } from '../../../src/useData';

type M = Exclude<Mark, 'cancelled'>;
const CYCLE: M[] = ['present', 'absent', 'late', 'on_duty'];
const LOOK: Record<M, { label: string; short: string; tone: 'success' | 'blocking' | 'attention' | 'accent' }> = {
  present: { label: 'Present', short: 'P', tone: 'success' }, absent: { label: 'Absent', short: 'A', tone: 'blocking' },
  late: { label: 'Late', short: 'L', tone: 'attention' }, on_duty: { label: 'On duty', short: 'OD', tone: 'accent' },
};

/** Everyone starts present; tap a name to cycle Absent, Late, On duty. One save for the class. */
export default function RosterScreen() {
  const t = useTheme();
  const { period, date = isoDate(new Date()) } = useLocalSearchParams<{ period: string; date?: string }>();
  const q = useData(`roster:${period}:${date}`, () => api.roster(period, date));
  const [marks, setMarks] = useState<Record<string, M>>({});
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (q.data) setMarks(Object.fromEntries(q.data.students.map((s) => [s.id, s.mark && s.mark !== 'cancelled' ? s.mark : 'present'])));
  }, [q.data]);

  const counts = CYCLE.map((m) => [m, Object.values(marks).filter((x) => x === m).length] as const);
  const save = async () => {
    setBusy(true); setError('');
    try {
      await api.saveAttendance({ periodId: period, date, marks: Object.entries(marks).map(([studentId, mark]) => ({ studentId, mark })), reason: q.data?.saved ? reason : undefined });
      router.back();
    } catch (e: any) { setError(e.message); setBusy(false); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: q.data ? `${q.data.subject} · ${q.data.section}` : 'Attendance' }} />
      <Status q={q} what="Roster">
        {(r) => (
          <>
            <T tone="muted">{`${r.start} · ${r.students.length} students · tap a name to change`}</T>
            {r.saved ? <Banner icon="edit" text="Already saved. Changing it needs a reason, and the change is logged." /> : null}
            <View style={{ flexDirection: 'row', gap: 16 }}>
              {counts.map(([m, n]) => <T key={m} kind="small" tone={LOOK[m].tone}>{`${LOOK[m].label} ${n}`}</T>)}
            </View>
            <Card>
              {r.students.map((s) => {
                const m = marks[s.id] ?? 'present';
                return (
                  <Pressable key={s.id} accessibilityRole="button" accessibilityLabel={`${s.name}, ${LOOK[m].label}. Tap to change`}
                    onPress={() => setMarks({ ...marks, [s.id]: CYCLE[(CYCLE.indexOf(m) + 1) % CYCLE.length]! })}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, borderBottomWidth: 1, borderColor: t.border }}>
                    <View style={{ width: 40, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: t[LOOK[m].tone],
                      backgroundColor: m === 'present' ? 'transparent' : t.surface }}>
                      <T kind="small" tone={LOOK[m].tone}>{LOOK[m].short}</T>
                    </View>
                    <View style={{ flex: 1 }}>
                      <T>{s.name}</T>
                      <T kind="small" tone="muted">{s.roll}</T>
                    </View>
                    {s.onHold ? <Icon name="lock" size={16} tone="attention" /> : null}
                  </Pressable>
                );
              })}
            </Card>
            {r.saved ? <Field label="Reason for the change" value={reason} onChangeText={setReason} /> : null}
            {error ? <T tone="blocking">{error}</T> : null}
            <Button label={busy ? 'Saving…' : `Save attendance · ${r.students.length}`} disabled={busy || (r.saved && reason.trim().length < 3)} onPress={save} />
          </>
        )}
      </Status>
    </Screen>
  );
}
