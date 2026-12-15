import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { TABS, TAB_LABEL, type TabId } from '@mren/core';
import { Icon, useTheme, type IconName } from '@mren/ui';
import { useSession } from '../../../src/session';

const ALL: TabId[] = ['today', 'classes', 'requests', 'approvals', 'meetings', 'fees', 'circulation', 'catalogue', 'scan', 'log', 'notices', 'me'];
const ICON: Record<TabId, IconName> = {
  today: 'sunrise', classes: 'book-open', requests: 'send', approvals: 'check-square', meetings: 'users', fees: 'file-text',
  circulation: 'repeat', catalogue: 'search', scan: 'maximize', log: 'list', notices: 'flag', me: 'user',
};
// These tabs draw their own header.
const OWN_HEADER: TabId[] = ['today', 'scan'];

export default function AppTabs() {
  const t = useTheme();
  const { me } = useSession();
  if (!me) return null;
  const mine = TABS[me.role];
  // One navigator holds every screen; the role decides which tabs exist, and in what order.
  const ordered = [...mine, ...ALL.filter((id) => !mine.includes(id))];
  return (
    <Tabs key={me.role}
      screenOptions={{ headerStyle: { backgroundColor: t.surface }, headerTintColor: t.text, headerShadowVisible: false,
        sceneStyle: { backgroundColor: t.bg },
        tabBarStyle: { backgroundColor: t.surface, borderTopColor: t.border, height: 64, paddingTop: 6 }, tabBarActiveTintColor: t.accent,
        tabBarInactiveTintColor: t.muted,
        tabBarLabel: ({ color, focused, children }) => (
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}
            style={{ color, fontSize: 11 * t.scale, fontWeight: focused ? '700' : '400', textAlign: 'center' }}>{children}</Text>
        ) }}>
      {ordered.map((id) => (
        <Tabs.Protected key={id} guard={mine.includes(id)}>
          <Tabs.Screen name={id} options={{ title: TAB_LABEL[id], headerShown: !OWN_HEADER.includes(id),
            tabBarIcon: ({ focused }) => <Icon name={ICON[id]} size={20} tone={focused ? 'accent' : 'muted'} /> }} />
        </Tabs.Protected>
      ))}
    </Tabs>
  );
}
