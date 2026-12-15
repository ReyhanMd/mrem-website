import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, RefreshControl, Text, TextInput, View, type TextInputProps } from 'react-native';
import { tokens, type Accent, type Density, type Mode, type ThemeName, type Tokens } from '@mren/core';

export interface Prefs { theme: ThemeName; mode: Mode | 'system'; accent: Accent; scale: number; density: Density }
export const DEFAULT_PREFS: Prefs = { theme: 'rays', mode: 'system', accent: 'indigo', scale: 1, density: 'comfortable' };

interface Theme extends Tokens { scale: number; gap: number }
const Ctx = createContext<Theme>({ ...tokens('rays', 'light', 'indigo'), scale: 1, gap: 12 });
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ prefs, system, children }: { prefs: Prefs; system: Mode; children: ReactNode }) {
  const value = useMemo(() => ({
    ...tokens(prefs.theme, prefs.mode === 'system' ? system : prefs.mode, prefs.accent),
    scale: prefs.scale, gap: prefs.density === 'compact' ? 8 : 12,
  }), [prefs, system]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

type Tone = 'text' | 'muted' | 'accent' | 'success' | 'attention' | 'blocking' | 'onAccent';
const SIZE = { title: 24, heading: 17, body: 15, small: 13 };

export function T({ children, kind = 'body', tone = 'text', strike }: { children: ReactNode; kind?: keyof typeof SIZE; tone?: Tone; strike?: boolean }) {
  const t = useTheme();
  return (
    <Text accessibilityRole={kind === 'title' ? 'header' : undefined}
      style={{ color: t[tone], fontSize: SIZE[kind] * t.scale, lineHeight: SIZE[kind] * t.scale * 1.4,
        fontWeight: kind === 'title' || kind === 'heading' ? '700' : '400', textDecorationLine: strike ? 'line-through' : 'none' }}>
      {children}
    </Text>
  );
}

export function Screen({ children, onRefresh, refreshing = false }: { children: ReactNode; onRefresh?: () => void; refreshing?: boolean }) {
  const t = useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }} contentContainerStyle={{ padding: 16, gap: t.gap, maxWidth: 640, width: '100%', alignSelf: 'center' }}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.accent} /> : undefined}>
      {children}
    </ScrollView>
  );
}

export function Card({ children, highlight }: { children: ReactNode; highlight?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.surface, borderRadius: t.radius, borderWidth: highlight ? 2 : t.borderWidth, borderColor: highlight ? t.accent : t.border,
      padding: t.gap + 4, gap: 6, boxShadow: t.shadow ? `0px ${t.shadow}px ${t.shadow * 4}px rgba(0,0,0,0.08)` : undefined }}>
      {children}
    </View>
  );
}

export function Button({ label, onPress, quiet, disabled }: { label: string; onPress: () => void; quiet?: boolean; disabled?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
      style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, borderRadius: t.radius,
        borderWidth: Math.max(1, t.borderWidth), borderColor: t.accent, backgroundColor: quiet ? t.surface : t.accent, opacity: disabled ? 0.5 : 1 }}>
      <T tone={quiet ? 'accent' : 'onAccent'}>{label}</T>
    </Pressable>
  );
}

export function Chips<V extends string | number>({ options, value, onChange }: { options: { value: V; label: string }[]; value: V; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}
            style={{ minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, borderRadius: t.radius,
              borderWidth: Math.max(1, t.borderWidth), borderColor: on ? t.accent : t.border, backgroundColor: on ? t.accent : t.surface }}>
            <T kind="small" tone={on ? 'onAccent' : 'text'}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <T kind="small" tone="muted">{label}</T>
      <TextInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} {...props}
        style={{ minHeight: 44, color: t.text, fontSize: 15 * t.scale, paddingHorizontal: 12, borderRadius: t.radius,
          borderWidth: Math.max(1, t.borderWidth), borderColor: t.border, backgroundColor: t.surface }} />
    </View>
  );
}

const STATUS = {
  waiting: ['attention', '…'], approved: ['success', '✓'], declined: ['blocking', '✕'],
  substitute: ['attention', '⇄'], cancelled: ['blocking', '✕'], now: ['accent', '●'],
} as const;

/** Icon and words as well as colour, so meaning never rests on colour alone. */
export function StatusChip({ state, label }: { state: keyof typeof STATUS; label: string }) {
  const t = useTheme();
  const [tone, icon] = STATUS[state];
  return (
    <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: t[tone], borderRadius: t.radius, paddingHorizontal: 8 }}>
      <T kind="small" tone={tone}>{`${icon} ${label}`}</T>
    </View>
  );
}

/** Who has a request now. Used by every request type from Sprint 4. */
export function RouteLine({ steps }: { steps: { who: string; state: 'approved' | 'waiting' | 'declined'; when?: string }[] }) {
  return (
    <View style={{ gap: 6 }}>
      {steps.map((s) => <StatusChip key={s.who} state={s.state} label={s.when ? `${s.who} · ${s.when}` : s.who} />)}
    </View>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return <Card><T kind="heading">{title}</T>{hint ? <T tone="muted">{hint}</T> : null}</Card>;
}

export function OfflineBanner({ asOf }: { asOf: string }) {
  const time = new Date(asOf).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return <Card><T tone="attention">{`Offline · showing data from ${time}`}</T></Card>;
}

export function Loading() {
  const t = useTheme();
  return <ActivityIndicator accessibilityLabel="Loading" color={t.accent} style={{ padding: 24 }} />;
}
