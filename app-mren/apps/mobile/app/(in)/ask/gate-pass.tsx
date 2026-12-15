import { router, Stack } from 'expo-router';
import { useState } from 'react';
import type { GatePassDuration, GatePassReason } from '@mren/api';
import { Banner, Button, Card, Chips, Field, Icon, Screen, T } from '@mren/ui';
import { View } from 'react-native';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { ampm, clock, useNow } from '../../../src/time';
import { useData } from '../../../src/useData';

const DURATIONS: { value: GatePassDuration; label: string; minutes: number | null }[] = [
  { value: '30m', label: '30 min', minutes: 30 }, { value: '1h', label: '1 hour', minutes: 60 }, { value: '2h', label: '2 hours', minutes: 120 },
  { value: '3h', label: '3 hours', minutes: 180 }, { value: 'not_returning', label: 'Not returning', minutes: null }];
const REASONS: { value: GatePassReason; label: string }[] = [
  { value: 'family', label: 'Family' }, { value: 'medical', label: 'Medical' }, { value: 'official', label: 'Official' }, { value: 'other', label: 'Other' }];

export default function AskGatePass() {
  const now = useNow();
  const rules = useData('ask-rules', api.askRules);
  const [duration, setDuration] = useState<GatePassDuration>('1h');
  const [reason, setReason] = useState<GatePassReason | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const minutes = DURATIONS.find((d) => d.value === duration)!.minutes;

  const send = async () => {
    setBusy(true); setError('');
    try { const r = await api.askGatePass({ duration, reason: reason!, note }); router.replace(`/request/${r.id}`); }
    catch (e: any) { setError(e.message); setBusy(false); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Gate pass' }} />
      <Status q={rules} what="Gate pass rules">
        {(r) => {
          const blocked = !r.mentor ? 'No mentor is set for you yet. Visit the office.'
            : r.onHold ? `A hold is on your account: ${r.holdReason ?? 'see Classes'}.`
            : r.passLimit !== null && r.passesUsed >= r.passLimit ? `You have used ${r.passesUsed} of ${r.passLimit} passes this month.` : null;
          return (
            <>
              {blocked ? <Banner tone="blocking" icon="slash" text={blocked} /> : null}
              <Card>
                <T kind="label" tone="muted">Goes to</T>
                <T kind="heading">{r.mentor ?? 'No mentor yet'}</T>
                {r.passLimit !== null ? <T kind="small" tone="muted">{`${r.passesUsed} of ${r.passLimit} passes used this month`}</T> : null}
              </Card>
              <Card>
                <T kind="heading">Back on campus</T>
                <Chips options={DURATIONS} value={duration} onChange={setDuration} />
                <T tone="liveText">{minutes ? `Back by ${ampm(clock(new Date(now.getTime() + minutes * 60_000)))}` : 'You leave for the rest of the day'}</T>
                <T kind="heading">Reason</T>
                <Chips options={REASONS} value={reason ?? ('' as GatePassReason)} onChange={setReason} />
              </Card>
              <Card>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="lock" size={16} tone="muted" /><T kind="heading">Note for your mentor</T></View>
                <Field label="Optional" value={note} onChangeText={setNote} multiline maxLength={300}
                  hint="Only your mentor sees this. It never shows on the pass or at the gate." />
              </Card>
              {error ? <T tone="blocking">{error}</T> : null}
              <Button label={busy ? 'Sending…' : 'Send request'} onPress={send} disabled={busy || !reason || !!blocked} />
            </>
          );
        }}
      </Status>
    </Screen>
  );
}
