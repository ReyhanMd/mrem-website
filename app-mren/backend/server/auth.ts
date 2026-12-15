import { createHash, randomBytes } from 'node:crypto';
import type pg from 'pg';
import { checkPassword, hashPassword } from '../db/password.ts';
import { HttpError } from './http.ts';

const MAX_FAILS = 5;
const LOCK_MINUTES = 15;
const SESSION_HOURS = 12;
const DUMMY = hashPassword('no-such-account');
const digest = (token: string) => createHash('sha256').update(token).digest('hex');

export interface Session { sub: string; role: string; tokenHash: string }

export async function login(db: pg.Pool, kind: string, id: string, password: string) {
  if (!['student', 'staff', 'parent'].includes(kind)) throw new HttpError(400, 'Choose Student, Staff or Parent');
  const key = id.trim().toUpperCase();
  const name = kind === 'parent' ? `parent:${key}` : key;
  const { rows: [a] } = await db.query(
    `select a.*, p.kind, p.name from private.account a join app.person p on p.id = a.person_id where a.login = $1`, [name]);
  if (a?.locked_until && a.locked_until > new Date()) throw new HttpError(429, 'Too many tries. Wait 15 minutes or visit the admin office.');
  // Hash even for unknown logins so timing does not reveal which accounts exist.
  const ok = checkPassword(password, a?.password_hash ?? DUMMY) && a?.kind === kind;
  if (!ok) {
    if (a) await db.query(
      `update private.account set
         failed_count = case when failed_count + 1 >= $2 then 0 else failed_count + 1 end,
         locked_until = case when failed_count + 1 >= $2 then now() + make_interval(mins => $3) else null end
       where person_id = $1`, [a.person_id, MAX_FAILS, LOCK_MINUTES]);
    throw new HttpError(401, 'Those details do not match. Check them or visit the admin office.');
  }
  await db.query(`update private.account set failed_count = 0, locked_until = null where person_id = $1`, [a.person_id]);
  const roles = await rolesOf(db, a.person_id);
  if (!roles.length) throw new HttpError(403, 'This account has no role yet. Visit the admin office.');
  const token = randomBytes(32).toString('base64url');
  await db.query(`insert into private.session values ($1,$2,$3, now() + make_interval(hours => $4))`,
    [digest(token), a.person_id, roles[0], SESSION_HOURS]);
  return { token, role: roles[0]!, roles, name: a.name as string };
}

// A person with several roles starts in the most senior one.
const ORDER = ['principal', 'chairman', 'hod', 'admin', 'exam', 'faculty', 'library', 'tnp', 'guard', 'parent', 'student'];
export async function rolesOf(db: pg.Pool, personId: string): Promise<string[]> {
  const { rows } = await db.query(`select role from app.role_grant where person_id = $1`, [personId]);
  return rows.map((r) => r.role as string).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
}

export async function session(db: pg.Pool, header: string | undefined): Promise<Session> {
  const token = header?.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) throw new HttpError(401, 'Sign in first');
  const tokenHash = digest(token);
  const { rows: [s] } = await db.query(
    `select person_id, role from private.session where token_hash = $1 and expires_at > now()`, [tokenHash]);
  if (!s) throw new HttpError(401, 'Your session has ended. Sign in again.');
  return { sub: s.person_id, role: s.role, tokenHash };
}
