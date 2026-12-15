import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import type { CampusRequest } from '@mren/api';
import { EmptyState, Screen, Section, Segmented, T, Tile, Tiles } from '@mren/ui';
import { RequestCard } from '../../../src/RequestCard';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { LivePassCard } from '../../../src/today/Student';
import { useData } from '../../../src/useData';

type Filter = 'all' | 'passes' | 'leave' | 'certificates';
const MATCH: Record<Filter, (r: CampusRequest) => boolean> = {
  all: () => true, passes: (r) => r.type === 'gate_pass', leave: (r) => r.type === 'leave' || r.type === 'on_duty', certificates: (r) => r.type === 'certificate',
};
const moving = (r: CampusRequest) => r.status === 'waiting' || r.status === 'ready' || (r.status === 'approved' && !!r.passId);

export default function Requests() {
  const q = useData('requests', api.requests);
  const [filter, setFilter] = useState<Filter>('all');
  return (
    <Screen onRefresh={q.refresh} refreshing={q.loading && !!q.data}>
      <Status q={q} what="Requests">
        {(all) => {
          const list = all.filter(MATCH[filter]);
          const now = list.filter(moving);
          const earlier = list.filter((r) => !moving(r));
          const count = (f: (r: CampusRequest) => boolean) => all.filter(f).length;
          return (
            <>
              <View style={{ flexDirection: 'row', gap: 24 }}>
                {[['waiting', count((r) => r.status === 'waiting')], ['ready', count((r) => r.status === 'ready' || (r.status === 'approved' && !!r.passId))],
                  ['closed', count((r) => !moving(r))]].map(([label, n]) => (
                  <View key={label}><T kind="display">{String(n)}</T><T kind="small" tone="muted">{String(label)}</T></View>
                ))}
              </View>
              <Section title="Ask for">
                <Tiles>
                  <Tile icon="log-out" label="Gate pass" onPress={() => router.push('/ask/gate-pass')} />
                  <Tile icon="calendar" label="Leave or OD" onPress={() => router.push('/ask/leave')} />
                  <Tile icon="award" label="Certificate" onPress={() => router.push('/ask/certificate')} />
                  <Tile icon="clock" label="Appointment" onPress={() => router.push('/soon?title=Appointment&sprint=7&audit=3.10')} />
                </Tiles>
              </Section>
              <Segmented value={filter} onChange={setFilter} options={[
                { value: 'all', label: 'All', count: all.length }, { value: 'passes', label: 'Passes', count: count(MATCH.passes) },
                { value: 'leave', label: 'Leave & OD', count: count(MATCH.leave) }, { value: 'certificates', label: 'Certificates', count: count(MATCH.certificates) }]} />
              {list.length === 0 ? <EmptyState title="No requests yet" hint="Ask for a gate pass, leave or a certificate above." /> : null}
              {now.length ? (
                <Section title={`Moving · ${now.length}`}>
                  {now.map((r) => (r.type === 'gate_pass' && r.passId ? <LivePassCard key={r.id} passId={r.passId} /> : null))}
                  {now.filter((r) => !(r.type === 'gate_pass' && r.passId)).map((r) => <RequestCard key={r.id} r={r} />)}
                </Section>
              ) : null}
              {earlier.length ? <Section title="Earlier">{earlier.map((r) => <RequestCard key={r.id} r={r} />)}</Section> : null}
            </>
          );
        }}
      </Status>
    </Screen>
  );
}
