import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, DemoBadge, Icon, T } from '@mren/ui';
import { api, DEMO } from '../session';
import { greeting } from '../time';
import { useData } from '../useData';

/** Big date, greeting and the bell, as at the top of every Today. */
/** "Dr. A. Ramaswamy" -> "Ramaswamy", "K. Padma" -> "Padma", "Sai Charan" -> "Sai". */
export const firstName = (name: string) =>
  name.split(/\s+/).find((w) => !w.endsWith('.') && !['Sri', 'Smt', 'Mr', 'Mrs', 'Ms'].includes(w)) ?? name;

export function TodayHeader({ now, name, line }: { now: Date; name: string; line?: string }) {
  const insets = useSafeAreaInsets();
  const n = useData('notifications', api.notifications);
  const unread = n.data?.filter((x) => !x.read).length ?? 0;
  return (
    <View style={{ paddingTop: insets.top + 8, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
        <T kind="hero">{String(now.getDate()).padStart(2, '0')}</T>
        <View style={{ flex: 1, paddingBottom: 6 }}>
          <T kind="label" tone="muted">{now.toLocaleDateString('en-IN', { weekday: 'long' })}</T>
          <T kind="heading">{now.toLocaleDateString('en-IN', { month: 'long' })}</T>
        </View>
        {DEMO ? <DemoBadge onPress={() => router.push('/view-as')} /> : null}
        <Pressable accessibilityRole="button" accessibilityLabel={`Notifications, ${unread} unread`} onPress={() => router.push('/notifications')}
          hitSlop={10} style={{ padding: 6 }}>
          <Icon name="bell" size={22} />
          <View style={{ position: 'absolute', top: 0, right: 0 }}><Badge count={unread} /></View>
        </Pressable>
      </View>
      <T kind="title">{`${greeting(now)}, ${firstName(name)}`}</T>
      {line ? <T kind="small" tone="muted">{line}</T> : null}
    </View>
  );
}
