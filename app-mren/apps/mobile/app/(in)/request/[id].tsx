import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Divider, Icon, Screen, StatusChip, Steps, T } from '@mren/ui';
import { STATUS_LABEL, TYPE_LABEL } from '../../../src/RequestCard';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { when } from '../../../src/time';
import { useData } from '../../../src/useData';

export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useData(`request:${id}`, () => api.request(id));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return (
    <Screen>
      <Stack.Screen options={{ title: q.data ? TYPE_LABEL[q.data.type] : 'Request' }} />
      <Status q={q} what="Request">
        {(r) => (
          <>
            <Card>
              <StatusChip state={r.status} label={STATUS_LABEL[r.status]} />
              <T kind="title">{r.title}</T>
              <T tone="muted">{r.detail}</T>
              <Steps steps={r.steps.map((s) => ({ label: s.label, state: s.state }))} />
            </Card>
            <Card>
              <T kind="label" tone="muted">Route</T>
              {r.steps.map((s, i) => (
                <Fragment key={i}>
                  {i ? <Divider /> : null}
                  <View style={{ paddingVertical: 6, gap: 2 }}>
                    <T>{`${s.label}${s.who ? ` · ${s.who}` : ''}`}</T>
                    <T kind="small" tone={s.state === 'current' ? 'liveText' : s.state === 'declined' ? 'blocking' : 'muted'}>
                      {s.state === 'current' ? 'With them now' : s.state === 'waiting' ? 'Not yet' : s.state === 'skipped' ? 'Skipped' : `${s.state === 'declined' ? 'Declined' : 'Done'}${s.at ? ` · ${when(s.at)}` : ''}`}
                    </T>
                    {s.note ? <T kind="small">{`“${s.note}”`}</T> : null}
                  </View>
                </Fragment>
              ))}
            </Card>
            {r.privateNote ? (
              <Card>
                <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}><Icon name="lock" size={16} tone="muted" /><T kind="label" tone="muted">Your note to your mentor</T></View>
                <T>{r.privateNote}</T>
                <T kind="small" tone="muted">Only your mentor sees this. It never shows on the pass or at the gate.</T>
              </Card>
            ) : null}
            {r.passId ? <Button tone="live" icon="maximize" label="Show pass" onPress={() => router.push(`/pass/${r.passId}`)} /> : null}
            {r.status === 'ready' && r.type === 'certificate' ? <T tone="success">Ready. Collect it at the admin office.</T> : null}
            {error ? <T tone="blocking">{error}</T> : null}
            {r.status === 'waiting' ? (
              <Button quiet tone="danger" label={busy ? 'Cancelling…' : 'Cancel request'} disabled={busy} onPress={async () => {
                setBusy(true); setError('');
                try { await api.cancelRequest(r.id); await q.refresh(); } catch (e: any) { setError(e.message); }
                setBusy(false);
              }} />
            ) : null}
          </>
        )}
      </Status>
    </Screen>
  );
}
