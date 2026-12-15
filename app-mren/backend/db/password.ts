import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(password, salt, 32).toString('hex')}`;
}
export function checkPassword(password: string, stored: string) {
  const [salt = '', hash = ''] = stored.split(':');
  const want = Buffer.from(hash, 'hex');
  return want.length === 32 && timingSafeEqual(scryptSync(password, Buffer.from(salt, 'hex'), 32), want);
}
