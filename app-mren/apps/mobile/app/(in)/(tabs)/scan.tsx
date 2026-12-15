import { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ScanEvent } from '@mren/api';
import { Banner, Button, Card, DemoBadge, Icon, Row, Screen, T, useTheme } from '@mren/ui';
import { router } from 'expo-router';
import { judge, toEvent, type Judged } from '../../../src/gate';
import { api, DEMO } from '../../../src/session';
import { readJson, writeJson } from '../../../src/store';
import { timeOf } from '../../../src/time';

const VERDICT = {
  valid: { title: 'Valid', colour: 'success', icon: 'check-circle' }, not_valid: { title: 'Not valid', colour: 'blocking', icon: 'x-octagon' },
  expired: { title: 'Expired', colour: 'blocking', icon: 'clock' }, already_out: { title: 'Already used', colour: 'attention', icon: 'alert-triangle' },
} as const;

/** Full screen, colour plus word plus icon, readable at arm's length in sunlight. */
function VerdictPanel({ j, onClose }: { j: Judged; onClose: () => void }) {
  const t = useTheme();
  const v = VERDICT[j.verdict];
  return (
    <Modal animationType="fade" onRequestClose={onClose}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${v.title}. ${j.why} Tap to scan the next pass`} onPress={onClose}
        style={{ flex: 1, backgroundColor: t[v.colour], alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
        <Icon name={v.icon} size={96} tone="onAccent" />
        <T kind="hero" tone="onAccent" center>{v.title}</T>
        <T kind="title" tone="onAccent" center>{j.verdict === 'valid' ? (j.direction === 'out' ? 'Exit recorded' : 'Return recorded') : j.why}</T>
        {j.roll ? <T kind="heading" tone="onAccent" center>{`${j.student ?? ''} ${j.roll} · code ${j.code ?? ''}`}</T> : null}
        <T tone="onAccent">Tap anywhere for the next pass</T>
      </Pressable>
    </Modal>
  );
}

export default function Scan() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [queue, setQueue] = useState<ScanEvent[]>([]);
  const [log, setLog] = useState<ScanEvent[]>([]);
  const [shown, setShown] = useState<Judged | null>(null);
  const [samples, setSamples] = useState<{ label: string; token: string }[]>([]);

  useEffect(() => {
    readJson<ScanEvent[]>('gate:queue').then((q) => setQueue(q ?? []));
    api.gateLog().then((l) => setLog(l.today)).catch(() => {});
    if (DEMO) api.pass('pass-1').then((p) => setSamples([
      { label: `${p.student.name}'s pass`, token: `demo.${btoa(JSON.stringify({ v: 1, pass: p.id, roll: p.student.roll, code: p.code, to: p.validTo, name: p.student.name }))}` },
      { label: 'An expired pass', token: `demo.${btoa(JSON.stringify({ v: 1, pass: 'pass-old', roll: 'DM25EC0388', code: 'K7QT', to: new Date(Date.now() - 3_600_000).toISOString(), name: 'Sample student' }))}` },
      { label: 'A forged screenshot', token: 'not-a-pass' },
    ])).catch(() => {});
  }, []);

  const sync = async (pending: ScanEvent[]) => {
    try {
      const r = await api.syncScans(pending);
      const left = pending.filter((e) => !r.accepted.includes(e.id));
      setQueue(left); await writeJson('gate:queue', left);
    } catch { /* stays queued; tries again on the next scan */ }
  };

  const scanned = async (token: string) => {
    const j = judge(token, [...queue, ...log]);
    const e = toEvent(j);
    setShown(j);
    setLog([e, ...log]);
    const pending = [e, ...queue];
    setQueue(pending); await writeJson('gate:queue', pending);
    sync(pending);
  };

  return (
    <Screen padTop={false}>
      <View style={{ paddingTop: insets.top + 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T kind="title">Main gate</T>
        {DEMO ? <DemoBadge onPress={() => router.push('/view-as')} /> : null}
      </View>
      {queue.length ? <Banner icon="upload-cloud" text={`${queue.length} scans waiting to upload`} action="Upload" onAction={() => sync(queue)} /> : null}
      <View style={{ aspectRatio: 1, borderRadius: t.radius, backgroundColor: '#111', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <View style={{ width: '62%', aspectRatio: 1, borderWidth: 3, borderColor: t.live, borderRadius: 16 }} />
        <T tone="onAccent" center>{DEMO ? 'The camera arrives in Sprint 5. Pick a sample pass below.' : 'The camera arrives in Sprint 5.'}</T>
      </View>
      {DEMO ? (
        <Card>
          <T kind="label" tone="muted">Demo samples</T>
          {samples.map((s) => <Row key={s.label} icon="maximize" title={s.label} onPress={() => scanned(s.token)} />)}
        </Card>
      ) : null}
      <Card>
        <T kind="label" tone="muted">Last scans</T>
        {log.length === 0 ? <T tone="muted">No scans yet today.</T> : log.slice(0, 4).map((e) => (
          <Row key={e.id} title={`${e.roll ?? 'Unknown'} · ${e.direction === 'out' ? 'Out' : 'In'}`} subtitle={`${VERDICT[e.verdict].title} · ${timeOf(e.at)}`} />
        ))}
      </Card>
      <Button quiet icon="list" label="Gate log" onPress={() => router.push('/log')} />
      {shown ? <VerdictPanel j={shown} onClose={() => setShown(null)} /> : null}
    </Screen>
  );
}
