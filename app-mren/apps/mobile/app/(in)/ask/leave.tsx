import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Button, Card, Chips, Field, Row, Screen, T } from '@mren/ui';
import { api } from '../../../src/session';
import { isoDate } from '../../../src/time';

export default function AskLeave() {
  const tomorrow = isoDate(new Date(Date.now() + 86_400_000));
  const [kind, setKind] = useState<'leave' | 'on_duty'>('leave');
  const [from, setFrom] = useState(tomorrow);
  const [to, setTo] = useState(tomorrow);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) && from <= to && reason.trim().length > 2;

  const send = async () => {
    setBusy(true); setError('');
    try { const r = await api.askLeave({ kind, from, to, reason: reason.trim() }); router.replace(`/request/${r.id}`); }
    catch (e: any) { setError(e.message); setBusy(false); }
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Leave or on duty' }} />
      <Card>
        <Chips options={[{ value: 'leave', label: 'Leave' }, { value: 'on_duty', label: 'On duty' }]} value={kind} onChange={setKind} />
        <T kind="small" tone="muted">{kind === 'on_duty' ? 'On duty counts as present once approved.' : 'Leave days count as absent.'}</T>
        <Field label="From (YYYY-MM-DD)" value={from} onChangeText={setFrom} />
        <Field label="To (YYYY-MM-DD)" value={to} onChangeText={setTo} hint={from > to ? 'The end date is before the start date.' : undefined} />
        <Field label="Reason" value={reason} onChangeText={setReason} multiline maxLength={300} />
      </Card>
      <Card>
        <Row icon="camera" title="Add a photo" subtitle="Visible only to the people who approve. Photo upload arrives with file storage." />
      </Card>
      {error ? <T tone="blocking">{error}</T> : null}
      <Button label={busy ? 'Sending…' : 'Send request'} onPress={send} disabled={busy || !valid} />
    </Screen>
  );
}
