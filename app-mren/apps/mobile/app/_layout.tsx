import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Loading, useTheme } from '@mren/ui';
import { View } from 'react-native';
import { SessionProvider, useSession } from '../src/session';

function Routes() {
  const { ready, me } = useSession();
  const t = useTheme();
  if (!ready) return <View style={{ flex: 1, backgroundColor: t.bg }}><Loading /></View>;
  return (
    <>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: t.bg } }}>
        <Stack.Protected guard={!me}><Stack.Screen name="sign-in" /></Stack.Protected>
        <Stack.Protected guard={!!me}><Stack.Screen name="(in)" /></Stack.Protected>
      </Stack>
    </>
  );
}

export default function Root() {
  return <SessionProvider><Routes /></SessionProvider>;
}
