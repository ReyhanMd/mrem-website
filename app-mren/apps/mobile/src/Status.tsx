import type { ReactNode } from 'react';
import { EmptyState, Loading, OfflineBanner } from '@mren/ui';

/** The states every data screen shares: loading, offline copy, not on the server yet, error. */
export function Status<D>({ q, children, what }: { q: { data: D | null; asOf: string | null; offline: boolean; error: string | null; notBuilt: boolean; loading: boolean; refresh: () => void }; children: (data: D) => ReactNode; what: string }) {
  if (q.loading && q.data === null && !q.error) return <Loading />;
  if (q.notBuilt) return <EmptyState icon="tool" title={`${what} is not on the server yet`} hint="Open the demo build to see this screen with sample data." />;
  if (q.data === null) return <EmptyState icon="alert-circle" title={`Could not load ${what.toLowerCase()}`} hint={q.error ?? undefined} action="Try again" onAction={q.refresh} />;
  return <>{q.offline && q.asOf ? <OfflineBanner asOf={q.asOf} /> : null}{children(q.data)}</>;
}
