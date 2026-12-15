import { router } from 'expo-router';
import { View } from 'react-native';
import type { CampusRequest, RequestStatus } from '@mren/api';
import { Card, StatusChip, Steps, T, type ChipState } from '@mren/ui';
import { when } from './time';

export const TYPE_LABEL = { gate_pass: 'Gate pass', leave: 'Leave', on_duty: 'On duty', certificate: 'Certificate', appointment: 'Appointment' } as const;
export const STATUS_LABEL: Record<RequestStatus, string> = { waiting: 'Waiting', approved: 'Approved', declined: 'Declined', cancelled: 'Cancelled', ready: 'Ready', closed: 'Closed' };
export const statusChip = (s: RequestStatus): ChipState => s;

export function RequestCard({ r, href }: { r: CampusRequest; href?: string }) {
  const current = r.steps.find((s) => s.state === 'current');
  return (
    <Card onPress={() => router.push((href ?? `/request/${r.id}`) as never)} label={`${r.title}, ${STATUS_LABEL[r.status]}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <T kind="label" tone="muted">{TYPE_LABEL[r.type]}</T>
        <StatusChip state={statusChip(r.status)} label={STATUS_LABEL[r.status]} />
      </View>
      <T kind="heading">{r.student && href ? `${r.student.name} · ${r.title}` : r.title}</T>
      <T kind="small" tone="muted">{r.detail}</T>
      <Steps steps={r.steps.map((s) => ({ label: s.label, state: s.state }))} />
      <T kind="small" tone="muted">{current ? `With ${current.who ?? current.label}` : when(r.createdAt)}</T>
    </Card>
  );
}
