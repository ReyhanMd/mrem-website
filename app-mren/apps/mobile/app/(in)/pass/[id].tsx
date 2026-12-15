import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { ScanEvent } from '@mren/api';
import { Button, Card, MovingLight, ProgressBar, Screen, StatusChip, T, useTheme } from '@mren/ui';
import { Qr } from '../../../src/Qr';
import { api, DEMO } from '../../../src/session';
import { Status } from '../../../src/Status';
import { timeOf, useNow } from '../../../src/time';
import { useData } from '../../../src/useData';

const pad = (n: number) => String(n).padStart(2, '0');

/** The live pass: big QR, the time window, and a clock that ticks so a screenshot gives itself away. */
export default function LivePass() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const now = useNow(1000);
  const q = useData(`pass:${id}`, () => api.pass(id));
  const [busy, setBusy] = useState(false);

  const demoScan = async (direction: 'out' | 'in') => {
    const p = q.data!;
    setBusy(true);
    const e: ScanEvent = { id: `demo-${Date.now()}`, passId: p.id, code: p.code, student: p.student.name, roll: p.student.roll, direction, verdict: 'valid', at: new Date().toISOString(), synced: false };
    await api.syncScans([e]);
    await q.refresh();
    setBusy(false);
  };

  return (
    <Screen>
      <Status q={q} what="Pass">
        {(p) => {
          const live = p.state === 'live' || p.state === 'out';
          const from = new Date(p.validFrom).getTime();
          const to = p.validTo ? new Date(p.validTo).getTime() : null;
          const left = to ? Math.max(0, to - now.getTime()) : null;
          return (
            <>
              <Card tone={live ? 'live' : undefined}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <T kind="label" tone={live ? 'liveText' : 'muted'}>Gate pass</T>
                  <StatusChip state={live ? 'live' : p.state === 'returned' ? 'closed' : 'declined'}
                    label={{ live: 'Live', out: 'Out of campus', returned: 'Returned', expired: 'Expired', revoked: 'Revoked' }[p.state]} />
                </View>
                <T kind="title">{p.student.name}</T>
                <T tone="muted">{`${p.student.roll} · ${p.student.programme} · ${p.student.section}`}</T>
                <View style={{ alignItems: 'center', overflow: 'hidden', paddingVertical: 8 }}>
                  {live ? <Qr value={p.token} size={230} label={`Pass QR code. Code ${p.code}`}><MovingLight height={300} /></Qr>
                    : <T kind="heading" tone="muted">{p.state === 'returned' ? 'This pass has been used.' : 'This pass is no longer valid.'}</T>}
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <View>
                    <T kind="label" tone="muted">Code</T>
                    <T kind="display">{p.code}</T>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <T kind="label" tone="muted">Now</T>
                    <T kind="display" tone={live ? 'liveText' : 'muted'}>{`${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`}</T>
                  </View>
                </View>
                <T>{`${timeOf(p.validFrom)} – ${p.validTo ? timeOf(p.validTo) : 'not returning today'}`}</T>
                {to && live ? <ProgressBar tone="live" value={(to - now.getTime()) / (to - from)} /> : null}
                {left !== null && live ? <T kind="small" tone="muted">{`${Math.floor(left / 60_000)} min ${Math.floor((left % 60_000) / 1000)} s left`}</T> : null}
                {p.outAt ? <T kind="small" tone="muted">{`Out at ${timeOf(p.outAt)}${p.inAt ? ` · back at ${timeOf(p.inAt)}` : ''}`}</T> : null}
                <T kind="small" tone="muted">{`Approved by ${p.approvedBy} at ${timeOf(p.approvedAt)}`}</T>
              </Card>
              <View style={{ padding: 12, borderRadius: t.radius, borderWidth: 1, borderColor: t.border }}>
                <T kind="small" tone="muted">Show this screen at the gate. The moving light and the ticking clock show the guard it is live, not a screenshot. Your note to your mentor is never on the pass.</T>
              </View>
              {DEMO && p.state === 'live' ? <Button quiet disabled={busy} label="Demo · verify QR and record exit" onPress={() => demoScan('out')} /> : null}
              {DEMO && p.state === 'out' ? <Button quiet disabled={busy} label="Demo · verify QR and record return" onPress={() => demoScan('in')} /> : null}
            </>
          );
        }}
      </Status>
    </Screen>
  );
}
