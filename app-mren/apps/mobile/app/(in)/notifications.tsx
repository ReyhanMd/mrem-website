import { router, Stack } from 'expo-router';
import { Fragment } from 'react';
import { Button, Card, Divider, EmptyState, Row, Screen } from '@mren/ui';
import { api } from '../../src/session';
import { Status } from '../../src/Status';
import { when } from '../../src/time';
import { useData } from '../../src/useData';

export default function Notifications() {
  const q = useData('notifications', api.notifications);
  return (
    <Screen>
      <Stack.Screen options={{ title: 'Notifications' }} />
      <Status q={q} what="Notifications">
        {(list) => list.length === 0 ? <EmptyState icon="bell" title="Nothing new" /> : (
          <>
            <Card>
              {list.map((n, i) => (
                <Fragment key={n.id}>
                  {i ? <Divider /> : null}
                  <Row title={n.title} subtitle={`${n.body} · ${when(n.at)}`} dot={!n.read} onPress={n.link ? () => router.push(n.link as never) : undefined} />
                </Fragment>
              ))}
            </Card>
            {list.some((n) => !n.read) ? <Button quiet label="Mark all as read" onPress={async () => { await api.markNotificationsRead(); q.refresh(); }} /> : null}
          </>
        )}
      </Status>
    </Screen>
  );
}
