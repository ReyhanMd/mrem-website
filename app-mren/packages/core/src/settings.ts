/** A setting MREM has not confirmed has value null and is shown as such, never guessed (F-09). */
export interface Setting { key: string; label: string; kind: 'number' | 'text'; value: number | string | null }
export const UNSET = 'To be confirmed by MREM';
export const settingText = (s: Setting) => (s.value === null ? UNSET : String(s.value));
