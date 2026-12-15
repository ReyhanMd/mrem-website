import { router } from 'expo-router';
import { ROLES, ROLE_LABEL } from '@mren/core';
import { DEMO_PEOPLE } from '@mren/api';
import { Card, Divider, Row, Screen, T } from '@mren/ui';
import { Fragment } from 'react';
import { useSession } from '../../src/session';

/** Demo builds only: see the app as any of the eleven roles. */
export default function ViewAs() {
  const { me, switchRole } = useSession();
  return (
    <Screen>
      <T tone="muted">Demo build. Pick a role to see the app as that person. Store builds have no View as.</T>
      <Card>
        {ROLES.map((r, i) => (
          <Fragment key={r}>
            {i ? <Divider /> : null}
            <Row title={ROLE_LABEL[r]} subtitle={DEMO_PEOPLE[r].name} right={me?.role === r ? <T kind="small" tone="accent">Now</T> : undefined}
              onPress={async () => { await switchRole(r); router.dismissTo('/'); }} />
          </Fragment>
        ))}
      </Card>
    </Screen>
  );
}
