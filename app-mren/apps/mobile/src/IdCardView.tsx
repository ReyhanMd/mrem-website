import { useMemo } from 'react';
import { View } from 'react-native';
import QRCode from 'qrcode';
import { Card, EmptyState, Loading, OfflineBanner, T } from '@mren/ui';
import { api } from './session';
import { useData } from './useData';

/** Black on white whatever the theme, so scanners can read it. */
function Qr({ value }: { value: string }) {
  const { size, data } = useMemo(() => QRCode.create(value, { errorCorrectionLevel: 'M' }).modules, [value]);
  const cell = Math.max(2, Math.floor(240 / size));
  return (
    <View accessibilityLabel="ID card QR code" style={{ alignSelf: 'center', padding: cell * 4, backgroundColor: '#ffffff' }}>
      {Array.from({ length: size }, (_, y) => (
        <View key={y} style={{ flexDirection: 'row' }}>
          {Array.from({ length: size }, (_, x) => <View key={x} style={{ width: cell, height: cell, backgroundColor: data[y * size + x] ? '#000000' : '#ffffff' }} />)}
        </View>
      ))}
    </View>
  );
}

export function IdCardView() {
  const { data, asOf, offline, error, loading } = useData('id-card', api.idCard);
  if (loading && !data) return <Loading />;
  if (!data) return <EmptyState title="ID card not available" hint={error ?? undefined} />;
  return (
    <>
      {offline && asOf ? <OfflineBanner asOf={asOf} /> : null}
      <Card>
        <T kind="small" tone="muted">MREM student ID</T>
        <T kind="title">{data.name}</T>
        <T>{`${data.roll_no} · ${data.section ?? data.department}`}</T>
        <Qr value={data.token} />
        <T kind="small" tone="muted">{`Signed by the college server on ${data.validOn}`}</T>
      </Card>
    </>
  );
}
