import { useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Card, Chips, Field, Screen, T, useTheme } from '@mren/ui';
import { useSession } from '../src/session';

const KINDS = [
  { value: 'student', label: 'Student', id: 'Roll number', secret: 'Password' },
  { value: 'staff', label: 'Staff', id: 'Employee ID', secret: 'Password' },
  { value: 'parent', label: 'Parent', id: "Ward's roll number", secret: 'Code from the office' },
];

export default function SignIn() {
  const t = useTheme();
  const { signIn } = useSession();
  const [kind, setKind] = useState('student');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const k = KINDS.find((x) => x.value === kind)!;

  const submit = async () => {
    setBusy(true);
    setError('');
    try { await signIn(kind, login, password); }
    catch (e: any) { setError(e.message); setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen>
        <T kind="title">MREM Campus</T>
        <Chips options={KINDS} value={kind} onChange={(v) => { setKind(v); setError(''); }} />
        <Card>
          <Field label={k.id} value={login} onChangeText={setLogin} autoCapitalize="characters" />
          <Field label={k.secret} value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} />
          {error ? <T tone="blocking">{error}</T> : null}
          <Button label={busy ? 'Signing in…' : 'Sign in'} onPress={submit} disabled={busy || !login || !password} />
        </Card>
        <T kind="small" tone="muted">Trouble signing in? Visit the admin office.</T>
      </Screen>
    </SafeAreaView>
  );
}
