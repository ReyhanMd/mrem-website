import { ACCENTS, ROLE_LABEL, TEXT_SCALES, THEMES } from '@mren/core';
import { Button, Card, Chips, Screen, T } from '@mren/ui';
import { IdCardView } from '../../src/IdCardView';
import { useSession } from '../../src/session';

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const options = <V extends string>(list: readonly V[]) => list.map((value) => ({ value, label: cap(value) }));

export default function Me() {
  const { me, prefs, setPrefs, switchRole, signOut } = useSession();
  if (!me) return null;
  return (
    <Screen>
      <Card>
        <T kind="title">{me.name}</T>
        <T tone="muted">{[ROLE_LABEL[me.role], me.roll_no ?? me.employee_id, me.section ?? me.department].filter(Boolean).join(' · ')}</T>
      </Card>
      {me.role === 'student' ? <IdCardView /> : null}
      {me.roles.length > 1 ? (
        <Card>
          <T kind="heading">Working as</T>
          <Chips options={me.roles.map((value) => ({ value, label: ROLE_LABEL[value] }))} value={me.role} onChange={switchRole} />
        </Card>
      ) : null}
      <Card>
        <T kind="heading">Customise</T>
        <T kind="small" tone="muted">Theme</T>
        <Chips options={options(THEMES)} value={prefs.theme} onChange={(theme) => setPrefs({ ...prefs, theme })} />
        <T kind="small" tone="muted">Light or dark</T>
        <Chips options={options(['system', 'light', 'dark'] as const)} value={prefs.mode} onChange={(mode) => setPrefs({ ...prefs, mode })} />
        <T kind="small" tone="muted">Accent</T>
        <Chips options={options(ACCENTS)} value={prefs.accent} onChange={(accent) => setPrefs({ ...prefs, accent })} />
        <T kind="small" tone="muted">Text size</T>
        <Chips options={TEXT_SCALES.map((value) => ({ value, label: `${Math.round(value * 100)}%` }))} value={prefs.scale} onChange={(scale) => setPrefs({ ...prefs, scale })} />
        <T kind="small" tone="muted">Density</T>
        <Chips options={options(['comfortable', 'compact'] as const)} value={prefs.density} onChange={(density) => setPrefs({ ...prefs, density })} />
      </Card>
      <Button quiet label="Sign out" onPress={signOut} />
    </Screen>
  );
}
