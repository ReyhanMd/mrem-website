import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { Banner, Button, Card, Divider, Field, Icon, Screen, StatusChip, Steps, T } from '@mren/ui';
import { STATUS_LABEL, TYPE_LABEL } from '../../../src/RequestCard';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { when } from '../../../src/time';
import { useData } from '../../../src/useData';

/** One request, for the person deciding it. The decision and its note are recorded with the time. */
export default function Approval() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useData(`request:${id}`, () => api.request(id));
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState<'approve' | 'decline' | null>(null);
  const [error, setError] = useState('');

  const decide = async (decision: 'approve' | 'decline') => {
    setBusy(decision); setError('');
    try { await api.decide(id, decision, note); router.back(); }
    catch (e: any) { setError(e.message); setBusy(null); q.refresh(); }
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: q.data ? TYPE_LABEL[q.data.type] : 'Request' }} />
      <Status q={q} what="Request">
        {(r) => (
          <>
            {r.student ? (
              <Card>
                <T kind="title">{r.student.name}</T>
                <T tone="muted">{`${r.student.roll} · ${r.student.section}`}</T>
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  <T kind="small">{`Attendance ${r.student.attendance === null ? '–' : `${r.student.attendance}%`}`}</T>
                  <T kind="small">{`Passes this month ${r.student.passesThisMonth}`}</T>
                </View>
              </Card>
            ) : null}
            <Card>
              <StatusChip state={r.status} label={STATUS_LABEL[r.status]} />
              <T kind="heading">{r.title}</T>
              <T tone="muted">{`${r.detail} · asked ${when(r.createdAt)}`}</T>
              <Steps steps={r.steps.map((s) => ({ label: s.label, state: s.state }))} />
              {r.steps.filter((s) => s.note).map((s, i) => (
                <Fragment key={i}><Divider /><T kind="small">{`${s.label}: “${s.note}”`}</T></Fragment>
              ))}
            </Card>
            {r.privateNote ? (
              <Card>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="lock" size={16} tone="muted" /><T kind="label" tone="muted">Private note to you</T></View>
                <T>{r.privateNote}</T>
              </Card>
            ) : null}
            {r.hasAttachment ? <Banner icon="paperclip" text="A photo is attached. Viewing arrives with file storage." /> : null}
            {r.status === 'waiting' ? (
              <>
                <Field label="Note to the student" hint="Optional when you approve. Needed when you decline." value={note} onChangeText={setNote} multiline maxLength={200} />
                {error ? <T tone="blocking">{error}</T> : null}
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={{ flex: 1 }}><Button quiet tone="danger" label={busy === 'decline' ? 'Declining…' : 'Decline'} disabled={!!busy || note.trim().length < 3} onPress={() => decide('decline')} /></View>
                  <View style={{ flex: 1 }}><Button icon="check" label={busy === 'approve' ? 'Approving…' : 'Approve'} disabled={!!busy} onPress={() => decide('approve')} /></View>
                </View>
              </>
            ) : null}
          </>
        )}
      </Status>
    </Screen>
  );
}
