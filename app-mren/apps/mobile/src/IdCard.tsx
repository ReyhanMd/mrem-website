import { Card, T } from '@mren/ui';
import { Qr } from './Qr';
import { api } from './session';
import { Status } from './Status';
import { useData } from './useData';

export function IdCard() {
  const q = useData('id-card', api.idCard);
  return (
    <Status q={q} what="ID card">
      {(c) => (
        <Card>
          <T kind="label" tone="liveText">MREM · Student ID</T>
          <T kind="title">{c.name}</T>
          <T tone="muted">{`${c.roll_no} · ${c.section ?? c.department}`}</T>
          <Qr value={c.token} size={180} label="ID card QR code" />
          <T kind="small" tone="muted" center>{`Show at the library desk and in exams · signed for ${c.validOn}`}</T>
        </Card>
      )}
    </Status>
  );
}
