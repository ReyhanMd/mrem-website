import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Button, Card, Row, Screen, StatusChip, T } from '@mren/ui';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { when } from '../../../src/time';
import { useData } from '../../../src/useData';

export default function Notice() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useData(`notice:${id}`, () => api.circular(id));
  const [busy, setBusy] = useState(false);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Notice' }} />
      <Status q={q} what="Notice">
        {(c) => (
          <>
            <Card>
              <T kind="small" tone="muted">{`${c.from} · to ${c.audience} · ${when(c.at)}`}</T>
              <T kind="title">{c.title}</T>
              <T>{c.body}</T>
              {c.attachments.map((a) => <Row key={a.name} icon="paperclip" title={a.name} subtitle="Attachments open once file storage is ready" />)}
            </Card>
            {c.receipts ? (
              <Card>
                <T kind="label" tone="muted">Read receipts</T>
                <T>{`${c.receipts.read} read · ${c.receipts.notRead} not yet`}</T>
              </Card>
            ) : null}
            {c.mustAcknowledge ? (c.read ? <StatusChip state="approved" label="You confirmed you read this" />
              : <Button label={busy ? 'Saving…' : 'I have read this'} disabled={busy} onPress={async () => { setBusy(true); await api.acknowledge(c.id); await q.refresh(); setBusy(false); }} />) : null}
          </>
        )}
      </Status>
    </Screen>
  );
}
