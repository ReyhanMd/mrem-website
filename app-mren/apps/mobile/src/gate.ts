import type { ScanEvent, Verdict } from '@mren/api';
import { DEMO } from './session';

/**
 * Judge a pass QR on the guard phone, without the network.
 * Real tokens are checked with the Ed25519 public key from /gate/keys (Track B, item B3, adds
 * `verifyPassToken` to @mren/core). Until then only demo tokens can be judged, and only in the demo build.
 */
export interface Judged { verdict: Verdict; passId: string | null; code: string | null; roll: string | null; student: string | null; direction: 'out' | 'in'; why: string }

export function judge(token: string, log: ScanEvent[], now = new Date()): Judged {
  const blank = { passId: null, code: null, roll: null, student: null, direction: 'out' as const };
  if (!DEMO || !token.startsWith('demo.')) return { ...blank, verdict: 'not_valid', why: DEMO ? 'This code was not issued by MREM.' : 'Pass checking arrives with Sprint 5.' };
  let p: { pass?: string; roll?: string; code?: string; to?: string | null; name?: string };
  try { p = JSON.parse(atob(token.slice(5))); } catch { return { ...blank, verdict: 'not_valid', why: 'This code was not issued by MREM.' }; }
  if (!p.pass || !p.roll) return { ...blank, verdict: 'not_valid', why: 'This code was not issued by MREM.' };
  const last = log.find((e) => e.passId === p.pass && e.verdict === 'valid');
  const direction = last?.direction === 'out' ? 'in' : 'out';
  const base = { passId: p.pass, code: p.code ?? null, roll: p.roll, student: p.name ?? null, direction } as const;
  if (last?.direction === 'in') return { ...base, direction: 'out', verdict: 'already_out', why: 'This pass was already used to leave and return.' };
  if (direction === 'out' && p.to && new Date(p.to) < now) return { ...base, verdict: 'expired', why: 'The time on this pass has run out.' };
  return { ...base, verdict: 'valid', why: direction === 'out' ? 'Let them out.' : 'Welcome back.' };
}

export const toEvent = (j: Judged, at = new Date()): ScanEvent => ({
  id: `${at.getTime()}-${Math.random().toString(36).slice(2, 8)}`, passId: j.passId, code: j.code, student: j.student, roll: j.roll,
  direction: j.direction, verdict: j.verdict, at: at.toISOString(), synced: false,
});
