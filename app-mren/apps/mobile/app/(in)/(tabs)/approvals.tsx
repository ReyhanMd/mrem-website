import { EmptyState, Screen, T } from '@mren/ui';
import { RequestCard } from '../../../src/RequestCard';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { useData } from '../../../src/useData';

export default function Approvals() {
  const q = useData('approvals', api.approvals);
  return (
    <Screen onRefresh={q.refresh} refreshing={q.loading && !!q.data}>
      <Status q={q} what="Approvals">
        {(list) => list.length === 0 ? <EmptyState icon="check-circle" title="Nothing waiting for you" hint="New requests from your mentees show up here." /> : (
          <>
            <T tone="muted">{`${list.length} waiting · oldest first`}</T>
            {list.map((r) => <RequestCard key={r.id} r={r} href={`/approval/${r.id}`} />)}
          </>
        )}
      </Status>
    </Screen>
  );
}
