import { Stack, useLocalSearchParams } from 'expo-router';
import { EmptyState, Screen } from '@mren/ui';

export default function Soon() {
  const { title = 'This workspace', sprint, audit } = useLocalSearchParams<{ title?: string; sprint?: string; audit?: string }>();
  return (
    <Screen>
      <Stack.Screen options={{ title }} />
      <EmptyState icon="tool" title={`${title} is not built yet`}
        hint={[sprint ? `Planned for Sprint ${sprint}.` : null, audit ? `Shown in the audit, section ${audit}.` : null].filter(Boolean).join(' ')} />
    </Screen>
  );
}
