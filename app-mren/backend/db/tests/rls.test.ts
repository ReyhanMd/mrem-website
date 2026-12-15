import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import { ROLES, type Role } from '@mren/core';
import { asUser, rebuild } from '../db.ts';
import { DEMO, seed } from '../seed/seed.ts';

let db: pg.Pool;
let ids: Record<string, string>;
const who = (role: Role) => ({ sub: ids[role === 'parent' ? 'PARENT1' : DEMO[role]]!, role });
before(async () => {
  db = await rebuild('mrem_test_rls');
  ids = await seed(db);
  await db.query(`insert into app.audit_log (action, entity) values ('seed','db')`);
});
after(() => db.end());

// Rows each role may read, out of: 16 people, 4 enrolments, 4 mentor links, 1 parent link,
// 72 periods (24 per section), 4 audit rows (three duties named in the seed, one test row).
const EXPECT: Record<Role, [person: number, enrolment: number, mentor: number, parent: number, period: number, audit: number]> = {
  student:   [1, 1, 1, 0, 24, 0],
  parent:    [2, 1, 0, 1, 24, 0],
  faculty:   [3, 2, 2, 0, 12, 0],   // self + 2 mentees; 2 own periods a day, 6 days
  hod:       [6, 3, 3, 0, 48, 0],   // own department only
  principal: [16, 4, 4, 0, 72, 4],
  chairman:  [1, 0, 0, 0, 0, 0],
  admin:     [16, 4, 4, 1, 72, 4],
  exam:      [5, 4, 0, 0, 72, 0],
  library:   [5, 0, 0, 0, 0, 0],
  tnp:       [1, 0, 0, 0, 0, 0],
  guard:     [1, 0, 0, 0, 0, 0],
};
const TABLES = ['person','enrolment','mentor_link','parent_link','period','audit_log'];

for (const role of ROLES) test(`${role} reads exactly its rows`, async () => {
  const got = await asUser(db, who(role), async (c) => {
    const n: number[] = [];
    for (const t of TABLES) n.push((await c.query(`select count(*)::int n from app.${t}`)).rows[0].n);
    return n;
  });
  assert.deepEqual(got, EXPECT[role]);
});

test('claiming a role that was never granted gets nothing extra', async () => {
  const n = await asUser(db, { sub: ids['24DEMO001']!, role: 'admin' }, async (c) =>
    (await c.query('select count(*)::int n from app.person')).rows[0].n);
  assert.equal(n, 1);
});

test('a head who also teaches sees department data only as head', async () => {
  const count = (role: string) => asUser(db, { sub: ids['DEMO-H1']!, role }, async (c) =>
    (await c.query('select count(*)::int n from app.person')).rows[0].n);
  assert.equal(await count('hod'), 6);
  assert.equal(await count('faculty'), 1);
});

test('no role can write tables directly or touch private data', async () => {
  for (const role of ROLES) for (const sql of [
    `insert into app.role_grant values (app.uid(), 'admin')`, 'delete from app.person', 'update app.audit_log set action = 1::text',
    `select app.audit('x','y','z')`, 'select * from private.account', 'select * from private.session',
  ]) await assert.rejects(asUser(db, who(role), (c) => c.query(sql)), /permission denied/, `${role}: ${sql}`);
});

test('only admin and principal change settings', async () => {
  for (const role of ROLES) {
    const n = await asUser(db, who(role), async (c) =>
      (await c.query(`update app.setting set value = '75' where key = 'attendance_threshold'`)).rowCount);
    assert.equal(n, role === 'admin' || role === 'principal' ? 1 : 0, role);
  }
});

test('audit log cannot be altered even by the owner', async () => {
  await assert.rejects(db.query('delete from app.audit_log'), /append-only/);
});
