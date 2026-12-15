export const THEMES = ['rays','glass','soft','brutal','obsidian','dawn','blueprint','tonal','swiss'] as const;
export type ThemeName = (typeof THEMES)[number];
export const ACCENTS = ['saffron','laurel','indigo'] as const;
export type Accent = (typeof ACCENTS)[number];
export type Mode = 'light'|'dark';
export const TEXT_SCALES = [0.9, 1, 1.15, 1.3] as const;
export type Density = 'comfortable'|'compact';

export interface Tokens {
  bg: string; surface: string; text: string; muted: string; border: string;
  accent: string; onAccent: string; success: string; attention: string; blocking: string;
  /** Saffron, for things happening now (a live pass): fill, text on the fill, text on surfaces, soft card background. */
  live: string; onLive: string; liveText: string; liveSoft: string;
  serif: boolean;
  radius: number; borderWidth: number; shadow: number;
}

type Base = Pick<Tokens,'bg'|'surface'|'text'|'muted'|'border'>;
type Shape = Pick<Tokens,'radius'|'borderWidth'|'shadow'>;

// Placeholder colours: the audit shows themes only as pictures. A designer must tune them;
// the contrast test keeps any change readable.
const BASE: Record<ThemeName, Record<Mode, Base> & Shape> = {
  rays:      { light: { bg:'#f7f2e8', surface:'#fffdf8', text:'#1d1b3a', muted:'#55527a', border:'#e4dccb' }, dark: { bg:'#14132b', surface:'#1e1c3d', text:'#f4f1ff', muted:'#b7b3d9', border:'#34315c' }, radius:16, borderWidth:1, shadow:2 },
  glass:     { light: { bg:'#e9eef8', surface:'#f8faff', text:'#16213d', muted:'#475272', border:'#d3dbee' }, dark: { bg:'#0f1424', surface:'#1b2236', text:'#eef2ff', muted:'#adb8d8', border:'#303a58' }, radius:20, borderWidth:1, shadow:3 },
  soft:      { light: { bg:'#f1efec', surface:'#faf9f7', text:'#262422', muted:'#57534e', border:'#e7e3de' }, dark: { bg:'#1c1b1a', surface:'#272524', text:'#f5f3f0', muted:'#bbb5ae', border:'#3a3735' }, radius:24, borderWidth:0, shadow:4 },
  brutal:    { light: { bg:'#fffbea', surface:'#ffffff', text:'#000000', muted:'#333333', border:'#000000' }, dark: { bg:'#000000', surface:'#111111', text:'#ffffff', muted:'#cccccc', border:'#ffffff' }, radius:0, borderWidth:3, shadow:0 },
  obsidian:  { light: { bg:'#f6f4ee', surface:'#ffffff', text:'#111111', muted:'#4d4a42', border:'#ddd6c3' }, dark: { bg:'#000000', surface:'#0d0d0d', text:'#f7f1df', muted:'#bfb599', border:'#2b2718' }, radius:12, borderWidth:1, shadow:0 },
  dawn:      { light: { bg:'#fdf0ea', surface:'#fffaf7', text:'#3a1f24', muted:'#6e4a50', border:'#f0d9d0' }, dark: { bg:'#22141a', surface:'#2f1d25', text:'#ffeef0', muted:'#d8b4bb', border:'#4a2f39' }, radius:18, borderWidth:1, shadow:2 },
  blueprint: { light: { bg:'#eaf2fb', surface:'#f7fbff', text:'#0c2a4d', muted:'#36567c', border:'#8fb0d8' }, dark: { bg:'#08203b', surface:'#0d2b4e', text:'#e6f1ff', muted:'#a9c6e8', border:'#3d6697' }, radius:4, borderWidth:1, shadow:0 },
  tonal:     { light: { bg:'#f3eff7', surface:'#fcf9ff', text:'#221d2b', muted:'#534b62', border:'#e3dbec' }, dark: { bg:'#17141c', surface:'#221e2a', text:'#f2ecfa', muted:'#beb4cd', border:'#39323f' }, radius:20, borderWidth:0, shadow:1 },
  swiss:     { light: { bg:'#ffffff', surface:'#ffffff', text:'#111111', muted:'#4a4a4a', border:'#111111' }, dark: { bg:'#111111', surface:'#111111', text:'#fafafa', muted:'#b8b8b8', border:'#fafafa' }, radius:0, borderWidth:1, shadow:0 },
};

const ACCENT: Record<Accent, Record<Mode, [string, string]>> = {
  saffron: { light: ['#9a4a00','#ffffff'], dark: ['#ffb45c','#241200'] },
  laurel:  { light: ['#1f6b3b','#ffffff'], dark: ['#7fd69c','#062413'] },
  indigo:  { light: ['#3b35a8','#ffffff'], dark: ['#b4afff','#14104a'] },
};

const SEMANTIC: Record<Mode, Pick<Tokens,'success'|'attention'|'blocking'|'live'|'onLive'|'liveText'|'liveSoft'>> = {
  light: { success:'#176338', attention:'#7d4a00', blocking:'#a81b1b', live:'#f08a24', onLive:'#1d1b3a', liveText:'#9a4a00', liveSoft:'#fff1e0' },
  dark:  { success:'#74d99a', attention:'#ffc266', blocking:'#ff9a9a', live:'#ffb45c', onLive:'#241200', liveText:'#ffb45c', liveSoft:'#3a2410' },
};

// Themes that use the serif display face for headings and big numbers.
const SERIF: Record<ThemeName, boolean> = { rays:true, glass:false, soft:false, brutal:false, obsidian:true, dawn:true, blueprint:false, tonal:false, swiss:false };

export function tokens(theme: ThemeName, mode: Mode, accent: Accent): Tokens {
  const b = BASE[theme];
  const [a, onA] = ACCENT[accent][mode];
  return { ...b[mode], ...SEMANTIC[mode], accent: a, onAccent: onA, radius: b.radius, borderWidth: b.borderWidth, shadow: b.shadow, serif: SERIF[theme] };
}

/** WCAG 2.x contrast ratio between two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}
