import { useMemo, type ReactNode } from 'react';
import { View } from 'react-native';
import QRCode from 'qrcode';

/** Black on white whatever the theme, so any scanner can read it. */
export function Qr({ value, size = 220, label, children }: { value: string; size?: number; label: string; children?: ReactNode }) {
  const { size: n, data } = useMemo(() => QRCode.create(value, { errorCorrectionLevel: 'M' }).modules, [value]);
  const cell = Math.max(2, Math.floor(size / n));
  return (
    <View accessibilityLabel={label} style={{ alignSelf: 'center', padding: cell * 3, backgroundColor: '#ffffff', overflow: 'hidden' }}>
      {Array.from({ length: n }, (_, y) => (
        <View key={y} style={{ flexDirection: 'row' }}>
          {Array.from({ length: n }, (_, x) => <View key={x} style={{ width: cell, height: cell, backgroundColor: data[y * n + x] ? '#000000' : '#ffffff' }} />)}
        </View>
      ))}
      {children}
    </View>
  );
}
