import { Fragment } from 'react';
import { Card, Divider, EmptyState, Row, Screen, Section, StatusChip } from '@mren/ui';
import { api } from '../../../src/session';
import { Status } from '../../../src/Status';
import { timeOf } from '../../../src/time';
import { useData } from '../../../src/useData';

const LABEL = { valid: 'Valid', not_valid: 'Not valid', expired: 'Expired', already_out: 'Already used' } as const;

export default function Log() {
  const q = useData('gate-log', api.gateLog);
  return (
    <Screen onRefresh={q.refresh} refreshing={q.loading && !!q.data}>
      <Status q={q} what="Gate log">
        {(l) => (
          <>
            <Section title={`Out of campus now · ${l.outNow.length}`}>
              {l.outNow.length === 0 ? <EmptyState icon="home" title="Everyone with a pass is back" /> : (
                <Card>{l.outNow.map((e, i) => <Fragment key={e.id}>{i ? <Divider /> : null}<Row title={`${e.student ?? ''} ${e.roll ?? ''}`} subtitle={`Out at ${timeOf(e.at)} · code ${e.code ?? ''}`} /></Fragment>)}</Card>
              )}
            </Section>
            <Section title={`Today · ${l.today.length} scans`}>
              {l.today.length === 0 ? <EmptyState icon="list" title="No scans yet today" /> : (
                <Card>
                  {l.today.map((e, i) => (
                    <Fragment key={e.id}>
                      {i ? <Divider /> : null}
                      <Row title={`${e.roll ?? 'Unknown code'} · ${e.direction === 'out' ? 'Out' : 'In'}`} subtitle={timeOf(e.at)}
                        right={<StatusChip state={e.verdict === 'valid' ? 'approved' : 'declined'} label={LABEL[e.verdict]} />} />
                    </Fragment>
                  ))}
                </Card>
              )}
            </Section>
          </>
        )}
      </Status>
    </Screen>
  );
}
