import { router, Stack } from 'expo-router';
import { Screen, T, Tile, Tiles } from '@mren/ui';
import { CAMPUS_LIFE, soonHref } from '../../src/workspaces';

export default function CampusLife() {
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Campus life' }} />
      <T tone="muted">Everything beyond classes, in one place.</T>
      <Tiles>{CAMPUS_LIFE.map((w) => <Tile key={w.title} icon={w.icon} label={w.title} onPress={() => router.push(soonHref(w) as never)} />)}</Tiles>
    </Screen>
  );
}
