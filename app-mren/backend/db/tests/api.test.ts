import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import type pg from 'pg';
import type { AddressInfo } from 'node:net';
import { ROLES, parseCsv } from '@mren/core';
import { rebuild } from '../db.ts';
import { DEMO, DEMO_PASSWORD, seed } from '../seed/seed.ts';
import { createApp } from '../../server/app.ts';

let db: pg.Pool;
let server: ReturnType<typeof createApp>;
let base: string;
before(async () => {
  db = await rebuild('mrem_test_api');
  await seed(db);
  server = createApp(db);
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
after(async () => { server.closeAllConnections(); server.close(); await db.end(); });

async function call(path: string, token?: string, body?: unknown, method = body ? 'POST' : 'GET') {
  const res = await fetch(base + path, { method, headers: token ? { authorization: `Bearer ${token}` } : {}, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, body: (await res.json()) as any };
}
const kindOf = (role: string) => (role === 'student' || role === 'parent' ? role : 'staff');
const signIn = async (role: keyof typeof DEMO) =>
  (await call('/auth/login', undefined, { kind: kindOf(role), login: DEMO[role], password: DEMO_PASSWORD })).body.token as string;

test('all eleven demo accounts sign in and land on their role', async () => {
  for (const role of ROLES) {
    const me = await call('/me', await signIn(role));
    assert.equal(me.body.role, role);
  }
});

test('wrong password, wrong tab and lockout', async () => {
  const bad = (kind: string, login: string, password = 'nope') => call('/auth/login', undefined, { kind, login, password });
  assert.equal((await bad('staff', DEMO.student, DEMO_PASSWORD)).status, 401);
  for (let i = 0; i < 5; i++) assert.equal((await bad('student', '24DEMO002')).status, 401);
  assert.equal((await bad('student', '24DEMO002', DEMO_PASSWORD)).status, 429);
});

test('sign out ends the session', async () => {
  const t = await signIn('student');
  await call('/auth/logout', t, {});
  assert.equal((await call('/me', t)).status, 401);
  assert.equal((await call('/me')).status, 401);
});

test('timetable is scoped and applies substitutions', async () => {
  const { rows: [p] } = await db.query(`select id from app.period where section_id='CSE-A' and weekday=1 and starts='09:30'`);
  await db.query(`insert into app.period_change select $1, '2026-12-14', 'substitute', id from app.person where employee_id='DEMO-F2'`, [p.id]);
  const t = await call('/timetable?date=2026-12-14', await signIn('student'));
  assert.equal(t.body.periods.length, 24);
  assert.deepEqual([t.body.periods[0].status, t.body.periods[0].teacher], ['substitute', 'Faculty Two']);
  assert.equal((await call('/timetable?date=nope', await signIn('student'))).status, 400);
});

test('ID card is signed and a changed payload fails', async () => {
  const { body } = await call('/id-card', await signIn('student'));
  const [data, sig] = body.token.split('.');
  const key = createPublicKey({ key: Buffer.from(body.publicKey, 'base64'), format: 'der', type: 'spki' });
  const ok = (bytes: Buffer) => verify(null, bytes, key, Buffer.from(sig, 'base64url'));
  assert.equal(ok(Buffer.from(data, 'base64url')), true);
  assert.equal(ok(Buffer.from(data, 'base64url').reverse()), false);
});

test('import: preview writes nothing, commit is admin only, forbidden columns never stored', async () => {
  const admin = await signIn('admin');
  const table = parseCsv('roll_no,name,department,section,mentor_id,religion\n24NEW001,New Student,MECH,MECH-A,DEMO-F1,secretvalue');
  assert.equal((await call('/admin/import/preview', await signIn('faculty'), { kind: 'students', table })).status, 403);
  const p = (await call('/admin/import/preview', admin, { kind: 'students', table })).body;
  assert.deepEqual([p.diff.add, p.errorCount, p.droppedColumns], [1, 0, ['religion']]);
  const count = async () => (await db.query(`select count(*)::int n from app.person where roll_no='24NEW001'`)).rows[0].n;
  assert.equal(await count(), 0);
  const done = (await call('/admin/import/commit', admin, { batchId: p.batchId })).body;
  assert.equal(done.credentials.length, 1);
  assert.equal(await count(), 1);
  assert.equal((await call('/admin/import/commit', admin, { batchId: p.batchId })).status, 409);
  const stored = (await db.query(`select (select json_agg(b) from app.import_batch b)::text || (select json_agg(a) from app.audit_log a)::text as t`)).rows[0].t;
  assert.ok(!stored.includes('secretvalue'));
  const signed = await call('/auth/login', undefined, { kind: 'student', login: '24NEW001', password: done.credentials[0].password });
  assert.equal(signed.status, 200);
  const again = (await call('/admin/import/preview', admin, { kind: 'students', table })).body;
  assert.deepEqual([again.diff.add, again.diff.same], [0, 1]);
});

test('import with one bad row saves nothing', async () => {
  const table = parseCsv('section,weekday,start,end,subject_code,subject_name,employee_id\nCSE-A,mon,09:30,10:20,CS301,Database Systems,DEMO-F1\nCSE-A,tue,09:30,10:20,CS301,Database Systems,NOBODY');
  const p = (await call('/admin/import/preview', await signIn('admin'), { kind: 'timetable', table })).body;
  assert.equal(p.batchId, null);
  assert.equal(p.errors[0].row, 3);
});

test('timetable import replaces the section timetable', async () => {
  const admin = await signIn('admin');
  const table = parseCsv('section,weekday,start,end,subject_code,subject_name,employee_id,room\nECE-A,mon,09:30,10:20,EC301,Signals,DEMO-F9,E1');
  const p = (await call('/admin/import/preview', admin, { kind: 'timetable', table })).body;
  assert.equal(p.diff.remove, 23);
  await call('/admin/import/commit', admin, { batchId: p.batchId });
  assert.equal((await db.query(`select count(*)::int n from app.period where section_id='ECE-A'`)).rows[0].n, 1);
});

test('settings start unset, change is audited, wrong type refused', async () => {
  const admin = await signIn('admin');
  const list = (await call('/settings', await signIn('student'))).body;
  assert.ok(list.every((s: any) => s.value === null));
  assert.equal((await call('/settings/attendance_threshold', admin, { value: 'high' }, 'PUT')).status, 400);
  assert.equal((await call('/settings/attendance_threshold', admin, { value: 75 }, 'PUT')).status, 200);
  assert.equal((await call('/settings/attendance_threshold', await signIn('student'), { value: 1 }, 'PUT')).status, 403);
  const log = (await call('/admin/audit', admin)).body;
  assert.ok(log.some((a: any) => a.action === 'setting.change' && a.actor === 'Office Admin'));
});

test('parent code and password reset', async () => {
  const admin = await signIn('admin');
  const code = (await call('/admin/parent-code', admin, { rollNo: '24demo002' })).body;
  const t = await call('/auth/login', undefined, { kind: 'parent', login: '24DEMO002', password: code.password });
  assert.equal(t.body.role, 'parent');
  const r = (await call('/admin/reset-password', admin, { login: 'demo-g1' })).body;
  assert.equal((await call('/auth/login', undefined, { kind: 'staff', login: 'DEMO-G1', password: r.password })).status, 200);
});
