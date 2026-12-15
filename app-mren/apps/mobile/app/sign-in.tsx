import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ROLES, ROLE_LABEL } from '@mren/core';
import { DEMO_PEOPLE } from '@mren/api';
import { Button, Card, Chips, Divider, Field, Row, Screen, T, useTheme } from '@mren/ui';
import { Fragment } from 'react';
import { DEMO, useSession } from '../src/session';

const KINDS = [
  { value: 'student', label: 'Student', id: 'Roll number', secret: 'Password' },
  { value: 'staff', label: 'Staff', id: 'Employee ID', secret: 'Password' },
  { value: 'parent', label: 'Parent', id: "Ward's roll number", secret: 'Code from the office' },
];

function Header() {
  return (
    <View style={{ gap: 4, paddingTop: 24 }}>
      <T kind="label" tone="liveText">Malla Reddy Engineering College and Management Sciences</T>
      <T kind="display">MREM Campus</T>
      <T tone="muted">We give wings to your dreams</T>
    </View>
  );
}

export default function SignIn() {
  const t = useTheme();
  const { signIn } = useSession();
  const [kind, setKind] = useState('student');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const k = KINDS.find((x) => x.value === kind)!;

  const submit = async (as?: string) => {
    setBusy(true);
    setError('');
    try { await (as ? signIn('demo', as, '') : signIn(kind, login, password)); router.replace('/'); }
    catch (e: any) { setError(e.message); setBusy(false); }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }}>
      <Screen>
        <Header />
        {DEMO ? (
          <>
            <T tone="muted">Demo build with sample data. Sign in as:</T>
            <Card>
              {ROLES.map((r, i) => (
                <Fragment key={r}>
                  {i ? <Divider /> : null}
                  <Row title={ROLE_LABEL[r]} subtitle={DEMO_PEOPLE[r].name} onPress={() => submit(r)} />
                </Fragment>
              ))}
            </Card>
          </>
        ) : (
          <>
            <Chips options={KINDS} value={kind} onChange={(v) => { setKind(v); setError(''); }} />
            <Card>
              <Field label={k.id} value={login} onChangeText={setLogin} autoCapitalize="characters" />
              <Field label={k.secret} value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={() => submit()} />
              {error ? <T tone="blocking">{error}</T> : null}
              <Button label={busy ? 'Signing in…' : 'Sign in'} onPress={() => submit()} disabled={busy || !login || !password} />
            </Card>
            <T kind="small" tone="muted">Trouble signing in? Visit the admin office.</T>
          </>
        )}
        {DEMO && error ? <T tone="blocking">{error}</T> : null}
      </Screen>
    </SafeAreaView>
  );
}
