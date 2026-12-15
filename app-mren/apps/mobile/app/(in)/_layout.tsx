import { Stack } from 'expo-router';
import { useTheme } from '@mren/ui';

export default function In() {
  const t = useTheme();
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: t.surface }, headerTintColor: t.text, headerShadowVisible: false,
      contentStyle: { backgroundColor: t.bg }, headerBackButtonDisplayMode: 'minimal' }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="pass/[id]" options={{ title: 'Your pass' }} />
      <Stack.Screen name="view-as" options={{ title: 'View as', presentation: 'modal' }} />
    </Stack>
  );
}
