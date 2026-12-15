import { Stack } from 'expo-router';
import { ACCENTS, TEXT_SCALES, THEMES } from '@mren/core';
import { Button, Card, Chips, RaysRing, Screen, StatusChip, T, Tile, Tiles } from '@mren/ui';
import { View } from 'react-native';
import { useSession } from '../../src/session';

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const options = <V extends string>(list: readonly V[]) => list.map((value) => ({ value, label: cap(value) }));

/** Changes only how the app looks: never words, order or actions. Kept on this phone. */
export default function Customise() {
  const { prefs, setPrefs } = useSession();
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Customise' }} />
      <Card>
        <T kind="label" tone="muted">Preview</T>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <RaysRing percent={85} size={72} />
          <View style={{ flex: 1, gap: 4 }}>
            <T kind="title">Digital Logic Design</T>
            <StatusChip state="approved" label="Safe" />
          </View>
        </View>
        <Tiles><Tile icon="log-out" label="Gate pass" onPress={() => {}} /><Tile icon="calendar" label="Leave or OD" onPress={() => {}} /></Tiles>
        <Button tone="live" label="Show pass" onPress={() => {}} />
      </Card>
      <Card>
        <T kind="heading">Theme</T>
        <Chips options={options(THEMES)} value={prefs.theme} onChange={(theme) => setPrefs({ ...prefs, theme })} />
        <T kind="heading">Light or dark</T>
        <Chips options={options(['system', 'light', 'dark'] as const)} value={prefs.mode} onChange={(mode) => setPrefs({ ...prefs, mode })} />
        <T kind="heading">Accent</T>
        <Chips options={options(ACCENTS)} value={prefs.accent} onChange={(accent) => setPrefs({ ...prefs, accent })} />
        <T kind="heading">Text size</T>
        <Chips options={TEXT_SCALES.map((value) => ({ value, label: `${Math.round(value * 100)}%` }))} value={prefs.scale} onChange={(scale) => setPrefs({ ...prefs, scale })} />
        <T kind="heading">Density</T>
        <Chips options={options(['comfortable', 'compact'] as const)} value={prefs.density} onChange={(density) => setPrefs({ ...prefs, density })} />
      </Card>
      <Button quiet label="Reset to Rays" onPress={() => setPrefs({ theme: 'rays', mode: 'system', accent: 'indigo', scale: 1, density: 'comfortable' })} />
    </Screen>
  );
}
