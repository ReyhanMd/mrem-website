import { router } from 'expo-router';
import { Fragment } from 'react';
import { ROLE_LABEL } from '@mren/core';
import { Button, Card, Chips, Divider, Row, Screen, T, type IconName } from '@mren/ui';
import { IdCard } from '../../../src/IdCard';
import { DEMO, useSession } from '../../../src/session';
import { WORKSPACES, soonHref } from '../../../src/workspaces';

export default function Me() {
  const { me, switchRole, signOut } = useSession();
  if (!me) return null;
  const student = me.role === 'student';
  type Door = { icon: IconName; title: string; href: string };
  const studentRows: Door[] = student ? [{ icon: 'file-text', title: 'Fees and dues', href: '/dues' }, { icon: 'award', title: 'Certificates and clearance', href: '/requests' },
      { icon: 'star', title: 'Hall of Fame', href: soonHref(WORKSPACES.student.find((w) => w.title === 'Hall of Fame')!) },
      { icon: 'thumbs-up', title: 'Teaching feedback', href: soonHref(WORKSPACES.student.find((w) => w.title === 'Teaching feedback')!) }] : [];
  const rows: Door[] = [
    ...studentRows,
    { icon: 'bell', title: 'Notifications', href: '/notifications' },
    { icon: 'sliders', title: 'Customise', href: '/customise' },
  ];
  return (
    <Screen>
      <Card>
        <T kind="title">{me.name}</T>
        <T tone="muted">{[ROLE_LABEL[me.role], me.roll_no ?? me.employee_id, me.section ?? me.department].filter(Boolean).join(' · ')}</T>
      </Card>
      {student ? <IdCard /> : null}
      <Card>
        {rows.map((r, i) => (
          <Fragment key={r.title}>{i ? <Divider /> : null}<Row icon={r.icon} title={r.title} onPress={() => router.push(r.href as never)} /></Fragment>
        ))}
        {DEMO ? <><Divider /><Row icon="eye" title="View as" subtitle="Demo build: see another role" onPress={() => router.push('/view-as')} /></> : null}
      </Card>
      {!DEMO && me.roles.length > 1 ? (
        <Card>
          <T kind="heading">Working as</T>
          <Chips options={me.roles.map((value) => ({ value, label: ROLE_LABEL[value] }))} value={me.role} onChange={switchRole} />
        </Card>
      ) : null}
      <Button quiet tone="danger" icon="log-out" label="Sign out" onPress={signOut} />
    </Screen>
  );
}
