import { Fragment } from 'react';
import { View } from 'react-native';
import { Button, Card, Divider, StatusChip, T } from '@mren/ui';
import { api } from './session';
import { Status } from './Status';
import { dayMonth } from './time';
import { useData } from './useData';

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function FeesView({ studentId }: { studentId?: string }) {
  const q = useData(`fees:${studentId ?? 'me'}`, () => api.fees(studentId));
  return (
    <Status q={q} what="Fees">
      {(items) => {
        const due = items.filter((f) => !f.paid);
        return (
          <>
            <Card>
              <T kind="label" tone="muted">Due now</T>
              <T kind="display">{rupees(due.reduce((n, f) => n + f.amount, 0))}</T>
              <Button label="Pay online" onPress={() => {}} disabled />
              <T kind="small" tone="muted">Online payment opens when MREM picks a payment gateway (Sprint 11). Pay at the accounts office until then.</T>
            </Card>
            <Card>
              {items.map((f, i) => (
                <Fragment key={f.id}>
                  {i ? <Divider /> : null}
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: 56 }}>
                    <View style={{ flex: 1 }}>
                      <T>{f.name}</T>
                      <T kind="small" tone="muted">{f.paid ? `Paid ${dayMonth(f.paidOn!)}` : `Due ${dayMonth(f.due)}`}</T>
                    </View>
                    <View style={{ alignItems: 'flex-end', gap: 4 }}>
                      <T kind="heading">{rupees(f.amount)}</T>
                      <StatusChip state={f.paid ? 'approved' : 'waiting'} label={f.paid ? 'Paid' : 'Due'} />
                    </View>
                  </View>
                </Fragment>
              ))}
            </Card>
          </>
        );
      }}
    </Status>
  );
}
