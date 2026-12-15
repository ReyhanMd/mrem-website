import { createContext, useContext, useEffect, useMemo, useRef, type ComponentProps, type ReactNode } from 'react';
import { ActivityIndicator, Animated, Platform, Pressable, RefreshControl, ScrollView, Text, TextInput, View, type TextInputProps } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { tokens, type Accent, type Density, type Mode, type ThemeName, type Tokens } from '@mren/core';

export interface Prefs { theme: ThemeName; mode: Mode | 'system'; accent: Accent; scale: number; density: Density }
export const DEFAULT_PREFS: Prefs = { theme: 'rays', mode: 'system', accent: 'indigo', scale: 1, density: 'comfortable' };

interface Theme extends Tokens { scale: number; gap: number; dark: boolean }
const Ctx = createContext<Theme>({ ...tokens('rays', 'light', 'indigo'), scale: 1, gap: 12, dark: false });
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ prefs, system, children }: { prefs: Prefs; system: Mode; children: ReactNode }) {
  const value = useMemo(() => {
    const mode = prefs.mode === 'system' ? system : prefs.mode;
    return { ...tokens(prefs.theme, mode, prefs.accent), scale: prefs.scale, gap: prefs.density === 'compact' ? 8 : 12, dark: mode === 'dark' };
  }, [prefs, system]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

const SERIF = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
type Tone = 'text' | 'muted' | 'accent' | 'success' | 'attention' | 'blocking' | 'onAccent' | 'liveText' | 'onLive';
const SIZE = { hero: 52, display: 30, title: 24, heading: 17, body: 15, small: 13, label: 11 };
export type TextKind = keyof typeof SIZE;

/** Text. `hero`, `display` and `title` use the theme's display face. */
export function T({ children, kind = 'body', tone = 'text', strike, center, lines }: { children: ReactNode; kind?: TextKind; tone?: Tone; strike?: boolean; center?: boolean; lines?: number }) {
  const t = useTheme();
  const size = SIZE[kind] * t.scale;
  const display = kind === 'hero' || kind === 'display' || kind === 'title';
  return (
    <Text numberOfLines={lines} accessibilityRole={kind === 'title' || kind === 'display' ? 'header' : undefined}
      style={{ color: t[tone], fontSize: size, lineHeight: Math.round(size * (kind === 'hero' ? 1.05 : 1.35)),
        fontFamily: display && t.serif ? SERIF : undefined, fontWeight: display ? (t.serif ? '600' : '700') : kind === 'heading' ? '700' : kind === 'label' ? '600' : '400',
        letterSpacing: kind === 'label' ? 1.2 : 0, textTransform: kind === 'label' ? 'uppercase' : 'none',
        textDecorationLine: strike ? 'line-through' : 'none', textAlign: center ? 'center' : undefined }}>
      {children}
    </Text>
  );
}

export type IconName = ComponentProps<typeof Feather>['name'];
export function Icon({ name, size = 20, tone = 'text' }: { name: IconName; size?: number; tone?: Tone }) {
  const t = useTheme();
  return <Feather name={name} size={size * Math.min(t.scale, 1.15)} color={t[tone]} />;
}

export function Screen({ children, onRefresh, refreshing = false, padTop = true }: { children: ReactNode; onRefresh?: () => void; refreshing?: boolean; padTop?: boolean }) {
  const t = useTheme();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.bg }}
      contentContainerStyle={{ padding: 16, paddingTop: padTop ? 16 : 0, paddingBottom: 32, gap: t.gap, maxWidth: 640, width: '100%', alignSelf: 'center' }}
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.accent} /> : undefined}>
      {children}
    </ScrollView>
  );
}

export function Card({ children, highlight, tone, onPress, label }: { children: ReactNode; highlight?: boolean; tone?: 'live'; onPress?: () => void; label?: string }) {
  const t = useTheme();
  const style = {
    backgroundColor: tone === 'live' ? t.liveSoft : t.surface, borderRadius: t.radius,
    borderWidth: highlight || tone ? 2 : t.borderWidth, borderColor: tone === 'live' ? t.live : highlight ? t.accent : t.border,
    padding: t.gap + 4, gap: 8, boxShadow: t.shadow ? `0px ${t.shadow}px ${t.shadow * 4}px rgba(0,0,0,0.08)` : undefined,
  } as const;
  if (!onPress) return <View style={style}>{children}</View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [style, { opacity: pressed ? 0.85 : 1 }]}>{children}</Pressable>;
}

/** A small uppercase heading over a group, with an optional door on the right ("All ›"). */
export function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children?: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 24 }}>
        <T kind="label" tone="muted">{title}</T>
        {action && onAction ? <Pressable accessibilityRole="link" onPress={onAction} hitSlop={12}><T kind="small" tone="accent">{action}</T></Pressable> : null}
      </View>
      {children}
    </View>
  );
}

export function Button({ label, onPress, quiet, disabled, tone, icon }: { label: string; onPress: () => void; quiet?: boolean; disabled?: boolean; tone?: 'live' | 'danger'; icon?: IconName }) {
  const t = useTheme();
  const fill = tone === 'live' ? t.live : tone === 'danger' ? t.blocking : t.accent;
  const ink: Tone = quiet ? (tone === 'danger' ? 'blocking' : tone === 'live' ? 'liveText' : 'accent') : tone === 'live' ? 'onLive' : 'onAccent';
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} onPress={onPress} disabled={disabled}
      style={({ pressed }) => ({ minHeight: 48, flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, borderRadius: t.radius,
        borderWidth: Math.max(1, t.borderWidth), borderColor: fill, backgroundColor: quiet ? t.surface : fill, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 })}>
      {icon ? <Icon name={icon} size={18} tone={ink} /> : null}
      <T tone={ink}>{label}</T>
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

/** Underlined tabs inside a screen: "All 3 · Passes 2 · Leave 0". */
export function Segmented<V extends string>({ options, value, onChange }: { options: { value: V; label: string; count?: number }[]; value: V; onChange: (v: V) => void }) {
  const t = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, borderBottomWidth: 1, borderColor: t.border }} contentContainerStyle={{ gap: 18 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}
            style={{ minHeight: 44, justifyContent: 'center', borderBottomWidth: 2, borderColor: on ? t.accent : 'transparent' }}>
            <T kind="small" tone={on ? 'accent' : 'muted'}>{o.count === undefined ? o.label : `${o.label} ${o.count}`}</T>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

export function Field({ label, hint, ...props }: { label: string; hint?: string } & TextInputProps) {
  const t = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <T kind="small" tone="muted">{label}</T>
      <TextInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} placeholderTextColor={t.muted} {...props}
        style={{ minHeight: props.multiline ? 88 : 44, color: t.text, fontSize: 15 * t.scale, paddingHorizontal: 12, paddingVertical: 10, borderRadius: t.radius,
          borderWidth: Math.max(1, t.borderWidth), borderColor: t.border, backgroundColor: t.surface, textAlignVertical: props.multiline ? 'top' : 'center' }} />
      {hint ? <T kind="small" tone="muted">{hint}</T> : null}
    </View>
  );
}

const STATUS = {
  waiting: ['attention', 'clock'], approved: ['success', 'check'], declined: ['blocking', 'x'], cancelled: ['muted', 'slash'],
  ready: ['success', 'check-circle'], closed: ['muted', 'archive'], substitute: ['attention', 'repeat'], live: ['liveText', 'radio'],
  now: ['accent', 'play'], unset: ['attention', 'help-circle'], below: ['attention', 'alert-triangle'], late: ['blocking', 'alert-circle'],
  entry: ['success', 'log-in'], exit: ['muted', 'log-out'],
} as const satisfies Record<string, [Tone, IconName]>;
export type ChipState = keyof typeof STATUS;

/** Icon and words as well as colour, so meaning never rests on colour alone. */
export function StatusChip({ state, label }: { state: ChipState; label: string }) {
  const t = useTheme();
  const [tone, icon] = STATUS[state];
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderColor: t[tone], borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Icon name={icon} size={12} tone={tone} />
      <T kind="small" tone={tone}>{label}</T>
    </View>
  );
}

/** A row of big figures, as at the top of the staff Today screens: "79.1% Classes attended". */
export function Figures({ items }: { items: { value: string; unit?: string; label: string; tone?: 'text' | 'liveText' | 'blocking' | 'success' }[] }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12 }}>
      {items.map((f) => (
        <View key={f.label} accessibilityLabel={`${f.value}${f.unit ?? ''} ${f.label}`} style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: t[f.tone ?? 'text'], fontSize: 30 * t.scale, fontFamily: t.serif ? SERIF : undefined, fontWeight: t.serif ? '600' : '700' }}>
            {f.value}{f.unit ? <Text style={{ fontSize: 15 * t.scale }}>{f.unit}</Text> : null}
          </Text>
          <T kind="small" tone="muted">{f.label}</T>
        </View>
      ))}
    </View>
  );
}

/** Who has a request now: dots joined by a line, with a label under each step. */
export function Steps({ steps }: { steps: { label: string; state: 'done' | 'current' | 'waiting' | 'declined' | 'skipped' }[] }) {
  const t = useTheme();
  const colour = { done: t.accent, current: t.live, waiting: t.border, declined: t.blocking, skipped: t.border };
  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={steps.map((s) => `${s.label}: ${s.state}`).join(', ')}>
      {steps.map((s, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
            <View style={{ flex: 1, height: 2, backgroundColor: i === 0 ? 'transparent' : colour[s.state === 'waiting' || s.state === 'skipped' ? 'waiting' : 'done'] }} />
            <View style={{ width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: colour[s.state], backgroundColor: s.state === 'waiting' || s.state === 'skipped' ? t.surface : colour[s.state] }} />
            <View style={{ flex: 1, height: 2, backgroundColor: i === steps.length - 1 ? 'transparent' : colour[steps[i + 1]!.state === 'waiting' || steps[i + 1]!.state === 'skipped' ? 'waiting' : 'done'] }} />
          </View>
          <T kind="small" tone={s.state === 'current' ? 'liveText' : 'muted'} center>{s.label}</T>
        </View>
      ))}
    </View>
  );
}

export function ProgressBar({ value, tone = 'accent' }: { value: number; tone?: 'accent' | 'live' | 'blocking' | 'success' }) {
  const t = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ now: Math.round(value * 100), min: 0, max: 100 }} style={{ height: 6, borderRadius: 3, backgroundColor: t.border, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height: 6, backgroundColor: t[tone] }} />
    </View>
  );
}

/** The MREM sunburst: forty rays around a figure, lit in proportion to the value. */
export function RaysRing({ percent, size = 96, label }: { percent: number | null; size?: number; label?: string }) {
  const t = useTheme();
  const lit = percent === null ? 0 : Math.round((percent / 100) * 40);
  const r = size / 2;
  return (
    <View accessibilityLabel={label ?? `${percent ?? 'No'} percent`} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: 40 }, (_, i) => (
        <View key={i} style={{ position: 'absolute', left: r - 1, top: r - size * 0.07, width: 2, height: size * 0.14, borderRadius: 1,
          backgroundColor: i < lit ? t.live : t.border, transform: [{ rotate: `${i * 9}deg` }, { translateY: -r + size * 0.07 }] }} />
      ))}
      <View style={{ width: size * 0.62, height: size * 0.62, borderRadius: size, backgroundColor: t.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: t.text, fontSize: size * 0.24, fontFamily: t.serif ? SERIF : undefined, fontWeight: '600' }}>
          {percent === null ? '–' : Math.round(percent)}<Text style={{ fontSize: size * 0.12 }}>%</Text>
        </Text>
      </View>
    </View>
  );
}

/** A square door with an icon: shortcuts, "Ask for" tiles, workspace grids. */
export function Tile({ icon, label, onPress, badge }: { icon: IconName; label: string; onPress: () => void; badge?: number }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge} waiting` : label} onPress={onPress}
      style={({ pressed }) => ({ flexBasis: '22%', flexGrow: 1, minWidth: 72, minHeight: 76, alignItems: 'center', justifyContent: 'center', gap: 6, padding: 8,
        borderRadius: t.radius, borderWidth: Math.max(1, t.borderWidth), borderColor: t.border, backgroundColor: t.surface, opacity: pressed ? 0.8 : 1 })}>
      <Icon name={icon} size={22} tone="accent" />
      <T kind="small" center>{label}</T>
      {badge ? <View style={{ position: 'absolute', top: 6, right: 6 }}><Badge count={badge} /></View> : null}
    </Pressable>
  );
}
export function Tiles({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{children}</View>;
}

/** A tappable list row with icon, words and a chevron. */
export function Row({ icon, title, subtitle, right, onPress, dot }: { icon?: IconName; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; dot?: boolean }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} disabled={!onPress} onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8, opacity: pressed ? 0.7 : 1 })}>
      {icon ? <Icon name={icon} tone="accent" /> : null}
      <View style={{ flex: 1, gap: 2 }}>
        {/* A status chip sits on the title line, and drops under the title when the line is full. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 4 }}>
          <View style={{ maxWidth: '100%' }}><T>{title}</T></View>
          {right}
        </View>
        {subtitle ? <T kind="small" tone="muted">{subtitle}</T> : null}
      </View>
      {dot ? <View accessibilityLabel="Unread" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.live }} /> : null}
      {onPress ? <Icon name="chevron-right" size={18} tone="muted" /> : null}
    </Pressable>
  );
}
export function Divider() {
  const t = useTheme();
  return <View style={{ height: 1, backgroundColor: t.border }} />;
}

export function Badge({ count }: { count: number }) {
  const t = useTheme();
  if (count <= 0) return null;
  return (
    <View style={{ minWidth: 18, height: 18, paddingHorizontal: 5, borderRadius: 9, backgroundColor: t.live, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: t.onLive, fontSize: 11, fontWeight: '700' }}>{count}</Text>
    </View>
  );
}

export function Banner({ icon = 'alert-triangle', text, action, onAction, tone = 'attention' }: { icon?: IconName; text: string; action?: string; onAction?: () => void; tone?: 'attention' | 'blocking' }) {
  const t = useTheme();
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: t.radius, borderWidth: 1, borderColor: t[tone], backgroundColor: t.surface }}>
      <Icon name={icon} tone={tone} />
      <View style={{ flex: 1 }}><T tone={tone}>{text}</T></View>
      {action && onAction ? <Pressable onPress={onAction} hitSlop={10}><T tone="accent">{action}</T></Pressable> : null}
    </View>
  );
}

/** Light passing over a live pass, so a screenshot is easy to tell from the real screen. */
export function MovingLight({ height }: { height: number }) {
  const x = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 2400, useNativeDriver: Platform.OS !== 'web' }));
    loop.start();
    return () => loop.stop();
  }, [x]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, height, width: 60, backgroundColor: 'rgba(240,138,36,0.25)',
      transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-60, 360] }) }, { skewX: '-20deg' }] }} />
  );
}

export function EmptyState({ title, hint, icon = 'inbox', action, onAction }: { title: string; hint?: string; icon?: IconName; action?: string; onAction?: () => void }) {
  return (
    <Card>
      <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
        <Icon name={icon} size={28} tone="muted" />
        <T kind="heading" center>{title}</T>
        {hint ? <T tone="muted" center>{hint}</T> : null}
        {action && onAction ? <Button quiet label={action} onPress={onAction} /> : null}
      </View>
    </Card>
  );
}

export function OfflineBanner({ asOf }: { asOf: string }) {
  const time = new Date(asOf).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return <Banner icon="wifi-off" text={`Offline · showing data from ${time}`} />;
}

export function Loading() {
  const t = useTheme();
  return <ActivityIndicator accessibilityLabel="Loading" color={t.accent} style={{ padding: 24 }} />;
}

/** A small pill in the corner of demo builds. Never shown in store builds. */
export function DemoBadge({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Demo build. View as another role" onPress={onPress} hitSlop={8}
      style={{ paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: t.text }}>
      <Text style={{ color: t.surface, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>DEMO</Text>
    </Pressable>
  );
}
