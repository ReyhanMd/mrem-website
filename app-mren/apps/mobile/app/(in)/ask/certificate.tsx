import { router, Stack } from 'expo-router';
import { useState } from 'react';
import type { CertificateInput } from '@mren/api';
import { Button, Card, Chips, Field, Screen, T } from '@mren/ui';
import { api } from '../../../src/session';

export default function AskCertificate() {
  const [kind, setKind] = useState<CertificateInput['kind']>('bonafide');
  const [purpose, setPurpose] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true); setError('');
    try { const r = await api.askCertificate({ kind, purpose: purpose.trim() }); router.replace(`/request/${r.id}`); }
    catch (e: any) { setError(e.message); setBusy(false); }
  };
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Certificate' }} />
      <Card>
        <T kind="heading">Which certificate</T>
        <Chips options={[{ value: 'bonafide', label: 'Bonafide' }, { value: 'conduct', label: 'Conduct' }, { value: 'transfer', label: 'Transfer' }, { value: 'other', label: 'Other' }]}
          value={kind} onChange={setKind} />
        <Field label="What is it for?" value={purpose} onChangeText={setPurpose} placeholder="For example: a bank account" maxLength={120} />
        <T kind="small" tone="muted">The Administration office reviews it. You get a message when it is ready to collect.</T>
      </Card>
      {error ? <T tone="blocking">{error}</T> : null}
      <Button label={busy ? 'Sending…' : 'Send request'} onPress={send} disabled={busy || purpose.trim().length < 3} />
    </Screen>
  );
}
