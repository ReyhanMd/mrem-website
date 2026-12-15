import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import type { CalendarEvent } from '@mren/api';
import { Card, Divider, EmptyState, Row, Screen, Segmented, StatusChip, T, useTheme } from '@mren/ui';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { ampm, isoDate, when } from '../../../src/time';
import { useData } from '../../../src/useData';

function Circulars() {
  const q = useData('notices', api.circulars);
  return (
    <Status q={q} what="Notices">
      {(list) => list.length === 0 ? <EmptyState icon="flag" title="No notices yet" /> : (
        <Card>
          {list.map((c, i) => (
            <Fragment key={c.id}>
              {i ? <Divider /> : null}
              <Row title={c.title} subtitle={`${c.from} · ${c.audience} · ${when(c.at)}`} dot={!c.read}
                right={c.mustAcknowledge && !c.read ? <StatusChip state="waiting" label="Please confirm" /> : undefined}
                onPress={() => router.push(`/notice/${c.id}`)} />
            </Fragment>
          ))}
        </Card>
      )}
    </Status>
  );
}

const KIND_TONE = { exam: 'blocking', event: 'accent', holiday: 'success', deadline: 'attention' } as const;

function Calendar() {
  const t = useTheme();
  const today = new Date();
  const month = isoDate(today).slice(0, 7);
  const q = useData(`calendar:${month}`, () => api.calendar(month));
  const [picked, setPicked] = useState(isoDate(today));
  const byDate = useMemo(() => {
    const m = new Map<string, CalendarEvent[]>();
    for (const e of q.data ?? []) m.set(e.date, [...(m.get(e.date) ?? []), e]);
    return m;
  }, [q.data]);
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const days = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const cells = [...Array.from({ length: lead }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const iso = (d: number) => `${month}-${String(d).padStart(2, '0')}`;
  return (
    <Status q={q} what="Calendar">
      {() => (
        <>
          <Card>
            <T kind="heading">{today.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</T>
            <View style={{ flexDirection: 'row' }}>
              {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <View key={i} style={{ flex: 1, alignItems: 'center' }}><T kind="label" tone="muted">{d}</T></View>)}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {cells.map((d, i) => {
                const on = d !== null && iso(d) === picked;
                const has = d !== null && byDate.has(iso(d));
                const isToday = d === today.getDate();
                return (
                  <Pressable key={i} disabled={d === null} onPress={() => d && setPicked(iso(d))} accessibilityRole="button"
                    accessibilityLabel={d ? `${d}${has ? ', has events' : ''}` : undefined}
                    style={{ width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    {d ? (
                      <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: on ? t.accent : 'transparent', borderWidth: isToday && !on ? 1 : 0, borderColor: t.accent }}>
                        <T kind="small" tone={on ? 'onAccent' : 'text'}>{String(d)}</T>
                        {has ? <View style={{ position: 'absolute', bottom: 3, width: 4, height: 4, borderRadius: 2, backgroundColor: on ? t.onAccent : t.live }} /> : null}
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </Card>
          {(byDate.get(picked) ?? []).length === 0 ? <T tone="muted">Nothing on this day.</T> : byDate.get(picked)!.map((e) => (
            <Card key={e.id}>
              <T kind="label" tone={KIND_TONE[e.category]}>{e.category}</T>
              <T kind="heading">{e.title}</T>
              <T kind="small" tone="muted">{[e.time && ampm(e.time), e.place].filter(Boolean).join(' · ')}</T>
              {e.seatsLeft !== null ? <T kind="small" tone="liveText">{`${e.seatsLeft} seats left`}</T> : null}
            </Card>
          ))}
        </>
      )}
    </Status>
  );
}

export default function Notices() {
  const params = useLocalSearchParams<{ view?: 'circulars' | 'calendar' }>();
  const [view, setView] = useState(params.view ?? 'circulars');
  useEffect(() => { if (params.view) setView(params.view); }, [params.view]);
  return (
    <Screen>
      <Segmented options={[{ value: 'circulars', label: 'Circulars' }, { value: 'calendar', label: 'Calendar' }]} value={view}
        onChange={(v) => { setView(v); router.setParams({ view: v }); }} />
      {view === 'circulars' ? <Circulars /> : <Calendar />}
    </Screen>
  );
}
