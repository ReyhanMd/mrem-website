import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { TABS, TAB_LABEL, type TabId } from '@mren/core';
import { useTheme } from '@mren/ui';
import { useSession } from '../../src/session';

const ALL: TabId[] = ['today', 'classes', 'requests', 'approvals', 'meetings', 'fees', 'circulation', 'catalogue', 'scan', 'log', 'notices', 'me'];

export default function AppTabs() {
  const t = useTheme();
  const { me } = useSession();
  if (!me) return null;
  const mine = TABS[me.role];
  // One navigator holds every screen; the role decides which tabs exist, and in what order.
  const ordered = [...mine, ...ALL.filter((id) => !mine.includes(id))];
  return (
    <Tabs key={me.role}
      screenOptions={{ headerShown: true, headerStyle: { backgroundColor: t.surface }, headerTintColor: t.text,
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.border }, tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.muted, tabBarIconStyle: { display: 'none' },
        // Own label: no icons yet, and long words must show in full at 130% text.
        tabBarLabel: ({ color, focused, children }) => (
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}
            style={{ color, fontSize: 12 * t.scale, fontWeight: focused ? '700' : '400', textAlign: 'center' }}>{children}</Text>
        ) }}>
      {ordered.map((id) => (
        <Tabs.Protected key={id} guard={mine.includes(id)}>
          <Tabs.Screen name={id} options={{ title: TAB_LABEL[id] }} />
        </Tabs.Protected>
      ))}
    </Tabs>
  );
}
