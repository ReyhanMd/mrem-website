import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Loading } from '@mren/ui';
import { SessionProvider, useSession } from '../src/session';

function Routes() {
  const { ready, me } = useSession();
  if (!ready) return <Loading />;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!me}><Stack.Screen name="sign-in" /></Stack.Protected>
      <Stack.Protected guard={!!me}><Stack.Screen name="(app)" /></Stack.Protected>
    </Stack>
  );
}

export default function Root() {
  return <SessionProvider><StatusBar style="auto" /><Routes /></SessionProvider>;
}
