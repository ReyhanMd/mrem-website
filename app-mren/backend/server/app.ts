import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage } from 'node:http';
import type pg from 'pg';
import { asUser } from '../db/db.ts';
import { hashPassword } from '../db/password.ts';
import { login, rolesOf, session, type Session } from './auth.ts';
import { HttpError, readJson, text } from './http.ts';
import { commit, preview } from './import.ts';
import { loadKey, signToken } from './signing.ts';

const ORIGINS = (process.env.ORIGINS ?? 'http://localhost:8081,http://localhost:5173').split(',');

export function createApp(db: pg.Pool) {
  const key = loadKey();
  const hits = new Map<string, number[]>();
  // Only failures count: a whole campus can share one address.
  const failures = (ip: string) => (hits.get(ip) ?? []).filter((t) => t > Date.now() - 60_000);

  async function route(req: IncomingMessage): Promise<unknown> {
    const url = new URL(req.url ?? '/', 'http://local');
    const path = `${req.method} ${url.pathname}`;
    if (path === 'GET /health') return { ok: true };
    if (path === 'POST /auth/login') {
      const ip = req.socket.remoteAddress ?? '';
      if (failures(ip).length >= 30) throw new HttpError(429, 'Too many tries. Wait a minute.');
      const b = await readJson(req);
      try {
        return await login(db, text(b.kind, 'Account type'), text(b.login, 'ID'), text(b.password, 'Password'));
      } catch (e) {
        hits.set(ip, [...failures(ip), Date.now()]);
        throw e;
      }
    }

    const who = await session(db, req.headers.authorization);
    const claims = { sub: who.sub, role: who.role };
    const read = <T>(fn: (c: pg.PoolClient) => Promise<T>) => asUser(db, claims, fn);
    const only = (...roles: string[]) => { if (!roles.includes(who.role)) throw new HttpError(403, 'Your role cannot do this'); };

    if (path === 'POST /auth/logout') {
      await db.query('delete from private.session where token_hash = $1', [who.tokenHash]);
      return { ok: true };
    }
    if (path === 'POST /auth/role') {
      const role = text((await readJson(req)).role, 'Role');
      if (!(await rolesOf(db, who.sub)).includes(role)) throw new HttpError(403, 'You do not hold that role');
      await db.query('update private.session set role = $1 where token_hash = $2', [role, who.tokenHash]);
      return { role };
    }
    if (path === 'GET /me') {
      const roles = await rolesOf(db, who.sub);
      return read(async (c) => {
        const { rows: [p] } = await c.query(
          `select p.name, p.roll_no, p.employee_id, p.department_id as department, e.section_id as section
           from app.person p left join app.enrolment e on e.student_id = p.id where p.id = app.uid()`);
        return { ...p, role: who.role, roles };
      });
    }
    if (path === 'GET /timetable') {
      const date = url.searchParams.get('date') ?? '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) throw new HttpError(400, 'Give a date as YYYY-MM-DD');
      return read(async (c) => {
        const { rows } = await c.query(
          `with week as (select d::date as day, extract(isodow from d)::int as dow
             from generate_series(date_trunc('week', $1::date), date_trunc('week', $1::date) + interval '5 days', interval '1 day') d)
           select p.id, p.weekday, to_char(p.starts,'HH24:MI') as start, to_char(p.ends,'HH24:MI') as "end",
             s.name as subject, s.code, p.room, p.section_id as section,
             app.staff_name(coalesce(ch.substitute_id, p.teacher_id)) as teacher, coalesce(ch.kind, 'scheduled') as status
           from app.period p join app.subject s on s.code = p.subject_code
           join week w on w.dow = p.weekday
           left join app.period_change ch on ch.period_id = p.id and ch.day = w.day
           order by p.weekday, p.starts`, [date]);
        return { date, periods: rows };
      });
    }
    if (path === 'GET /id-card') {
      only('student');
      return read(async (c) => {
        const { rows: [p] } = await c.query(
          `select p.id, p.name, p.roll_no, p.department_id as department, e.section_id as section
           from app.person p left join app.enrolment e on e.student_id = p.id where p.id = app.uid()`);
        const validOn = new Date().toISOString().slice(0, 10);
        return { ...p, validOn, token: signToken({ v: 1, kind: 'id', person: p.id, roll: p.roll_no, validOn }, key.privateKey), publicKey: key.publicKey };
      });
    }
    if (path === 'GET /settings') return read(async (c) => (await c.query('select key, label, kind, value from app.setting order by label')).rows);
    if (req.method === 'PUT' && url.pathname.startsWith('/settings/')) {
      only('admin', 'principal');
      const name = url.pathname.slice('/settings/'.length);
      const { value = null } = await readJson(req);
      return read(async (c) => {
        const { rows: [s] } = await c.query('select kind from app.setting where key = $1', [name]);
        if (!s) throw new HttpError(404, 'No such setting');
        if (value !== null && (typeof value !== (s.kind === 'number' ? 'number' : 'string') || value === '')) throw new HttpError(400, `Enter a ${s.kind}`);
        await c.query('update app.setting set value = $2 where key = $1', [name, value === null ? null : JSON.stringify(value)]);
        return { key: name, value };
      });
    }

    only('admin');
    if (path === 'POST /admin/import/preview') { const b = await readJson(req); return preview(db, who, b.kind, b.table); }
    if (path === 'POST /admin/import/commit') return commit(db, who, text((await readJson(req)).batchId, 'Preview'));
    if (path === 'GET /admin/audit') return read(async (c) => (await c.query(
      `select a.at, a.action, a.entity, a.detail, a.actor_role, p.name as actor
       from app.audit_log a left join app.person p on p.id = a.actor_id order by a.id desc limit 100`)).rows);
    // Password reset and parent codes: the office hands the new secret to the person (ARCHITECTURE AQ3 still open).
    if (path === 'POST /admin/reset-password') return reset(db, who, text((await readJson(req)).login, 'Login').toUpperCase());
    if (path === 'POST /admin/parent-code') return parentCode(db, who, text((await readJson(req)).rollNo, 'Roll number').toUpperCase());
    throw new HttpError(404, 'Not found');
  }

  return createServer(async (req, res) => {
    const origin = req.headers.origin;
    if (origin && ORIGINS.includes(origin)) {
      res.setHeader('access-control-allow-origin', origin);
      res.setHeader('access-control-allow-headers', 'authorization, content-type');
      res.setHeader('access-control-allow-methods', 'GET, POST, PUT');
    }
    if (req.method === 'OPTIONS') return void res.writeHead(204).end();
    let status = 200, body: unknown;
    try { body = await route(req); }
    catch (e) {
      status = e instanceof HttpError ? e.status : 500;
      body = { error: e instanceof HttpError ? e.message : 'Something went wrong' };
      if (status === 500) console.error(e);
    }
    res.writeHead(status, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(body));
  });
}

async function asOwner<T>(db: pg.Pool, who: Session, fn: (c: pg.PoolClient) => Promise<T>) {
  const c = await db.connect();
  try {
    await c.query('begin');
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(who)]);
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) { await c.query('rollback'); throw e; }
  finally { c.release(); }
}

const reset = (db: pg.Pool, who: Session, name: string) => asOwner(db, who, async (c) => {
  const password = randomBytes(9).toString('base64url');
  const { rows: [a] } = await c.query(
    `update private.account set password_hash = $2, failed_count = 0, locked_until = null where login = $1 returning person_id`,
    [name, hashPassword(password)]);
  if (!a) throw new HttpError(404, 'No account with that ID');
  await c.query('delete from private.session where person_id = $1', [a.person_id]);
  await c.query(`select app.audit('account.reset', 'person', $1)`, [a.person_id]);
  return { login: name, password };
});

const parentCode = (db: pg.Pool, who: Session, rollNo: string) => asOwner(db, who, async (c) => {
  const { rows: [s] } = await c.query(`select id, name from app.person where roll_no = $1`, [rollNo]);
  if (!s) throw new HttpError(404, 'No student with that roll number');
  const password = randomBytes(6).toString('base64url');
  const login = `parent:${rollNo}`;
  let { rows: [a] } = await c.query('update private.account set password_hash = $2, failed_count = 0, locked_until = null where login = $1 returning person_id',
    [login, hashPassword(password)]);
  if (!a) {
    ({ rows: [a] } = await c.query(`insert into app.person (kind, name) values ('parent', $1) returning id as person_id`, [`Parent of ${s.name}`]));
    await c.query(`insert into app.role_grant values ($1, 'parent')`, [a.person_id]);
    await c.query(`insert into app.parent_link values ($1, $2)`, [a.person_id, s.id]);
    await c.query(`insert into private.account (person_id, login, password_hash) values ($1,$2,$3)`, [a.person_id, login, hashPassword(password)]);
  }
  await c.query('delete from private.session where person_id = $1', [a.person_id]);
  await c.query(`select app.audit('account.parent_code', 'person', $1)`, [s.id]);
  return { rollNo, password };
});
