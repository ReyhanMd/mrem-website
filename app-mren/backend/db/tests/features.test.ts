/** Student details, timetable changes, attendance, holds, requests, the gate, safety and notices: who may, and who may not. */
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import type pg from 'pg';
import { ROLES, type Role } from '@mren/core';
import { asUser, rebuild } from '../db.ts';
import { DEMO, seed } from '../seed/seed.ts';

let db: pg.Pool;
let ids: Record<string, string>;
let today: string, past: string, next: string;        // past and next are never a Sunday and never today
before(async () => {
  db = await rebuild('mrem_test_features');
  ids = await seed(db);
  ({ rows: [{ today, past, next }] } = await db.query(`select app.today()::text today,
    (app.today() - case when extract(isodow from app.today()) = 1 then 2 else 1 end)::text past,
    (app.today() + case when extract(isodow from app.today()) = 6 then 2 else 1 end)::text next`));
});
after(() => db.end());

const ASHA = '24DEMO001', BALA = '24DEMO002', CHARAN = '24DEMO003', DIVYA = '24DEMO101';
const ROLE_OF: Record<string, Role> = { [ASHA]: 'student', [BALA]: 'student', [CHARAN]: 'student', [DIVYA]: 'student', PARENT1: 'parent',
  'DEMO-F1': 'faculty', 'DEMO-F2': 'faculty', 'DEMO-F9': 'faculty', 'DEMO-H1': 'hod', 'DEMO-P1': 'principal', 'DEMO-C1': 'chairman',
  'DEMO-A1': 'admin', 'DEMO-E1': 'exam', 'DEMO-L1': 'library', 'DEMO-T1': 'tnp', 'DEMO-G1': 'guard' };
/** Run one statement as this person, through row-level security. */
const as = (key: string, sql: string, params: unknown[] = [], role: string = ROLE_OF[key]!) =>
  asUser(db, { sub: ids[key]!, role }, async (c) => (await c.query(sql, params)).rows as any[]);
const one = async (key: string, sql: string, params: unknown[] = []) => Object.values((await as(key, sql, params))[0])[0] as any;
const count = (key: string, table: string, role?: string) => as(key, `select count(*)::int n from app.${table}`, [], role).then((r) => r[0].n as number);
const refused = (p: Promise<unknown>, why: RegExp) => assert.rejects(p, why);
const keyFor = (role: Role) => (role === 'parent' ? 'PARENT1' : DEMO[role]);
const periodOn = async (day: string, section: string, starts: string) =>
  (await db.query(`select id from app.period where section_id = $1 and weekday = extract(isodow from $2::date) and starts = $3`, [section, day, starts])).rows[0].id as string;

// ---- Details ---------------------------------------------------------------------------------

test('student details reach only the people who need them', async () => {
  // 4 students, 4 staff profiles. Contact and guardian rows are narrower than the profile: an HOD sees no phone numbers.
  const expect: Record<Role, [profile: number, contact: number, guardian: number, staff: number]> = {
    student: [1, 1, 1, 0], parent: [1, 1, 1, 0], faculty: [2, 2, 2, 1], hod: [3, 0, 0, 3], principal: [4, 0, 0, 4], chairman: [0, 0, 0, 0],
    admin: [4, 4, 4, 4], exam: [0, 0, 0, 0], library: [0, 0, 0, 0], tnp: [0, 0, 0, 0], guard: [0, 0, 0, 0],
  };
  for (const role of ROLES) {
    const got = [];
    for (const t of ['student_profile', 'student_contact', 'guardian', 'staff_profile']) got.push(await count(keyFor(role), t));
    assert.deepEqual(got, expect[role], role);
  }
});

test('only the office edits details, and the log names the columns but not the values', async () => {
  for (const role of ROLES) {
    const rows = await as(keyFor(role), `update app.student_contact set phone = '9848000099' where student_id = $1 returning 1`, [ids[ASHA]]);
    assert.equal(rows.length, role === 'admin' ? 1 : 0, role);
  }
  const { rows: [log] } = await db.query(`select detail from app.audit_log where action = 'student_contact.update'`);
  assert.deepEqual(log.detail, { columns: ['phone'] });
});

test('internal functions and direct writes are closed to every role', async () => {
  const id = ids[ASHA];
  for (const role of ROLES) for (const sql of [
    `select app.notify('${id}', 'x')`, `select app.new_code()`, `select app.excuse('${id}', now(), now())`, `select app.approver('${id}', 'mentor')`,
    `select app.on_hold('${id}', 'exams')`, `select * from app.student_circle('${id}')`, `select * from app.my_sections()`,
    `insert into app.pass (request_id, student_id, code, valid_from, approved_by) values ('${id}','${id}','AAAA',now(),'${id}')`,
    `update app.request set status = 'approved'`, `update app.request_step set state = 'done'`, `update app.attendance_mark set mark = 'present'`,
    `delete from app.hold`, `delete from app.safety_alert`, `delete from app.ragging_complaint`, `update app.grievance set status = 'closed'`,
    `create temp table role_grant (person_id uuid, role text)`,
    `insert into app.notification (person_id, title) values ('${id}','x')`, `update app.gate_scan set verdict = 'valid'`,
  ]) await refused(as(keyFor(role), sql), /permission denied/);
});

// ---- Timetable and attendance ----------------------------------------------------------------

test('the HOD sets a substitute who is free; nobody else can', async () => {
  const period = await periodOn(next, 'CSE-A', '09:30');
  const change = (key: string, kind: string, sub: string | null = null, p = period) =>
    as(key, 'select app.change_period($1,$2,$3,$4)', [p, next, kind, sub && ids[sub]]);
  for (const role of ROLES) if (role !== 'hod' && role !== 'admin') await refused(change(keyFor(role), 'cancelled'), /HOD or the office/);
  await refused(change('DEMO-H1', 'cancelled', null, await periodOn(next, 'ECE-A', '09:30')), /HOD or the office/);
  await refused(change('DEMO-H1', 'substitute', 'DEMO-F2'), /has a class at this time/);   // F2 teaches CSE-B then
  await refused(change('DEMO-H1', 'substitute', 'DEMO-F1'), /another teacher/);
  await refused(change('DEMO-H1', 'substitute', ASHA), /another teacher/);
  await change('DEMO-H1', 'substitute', 'DEMO-H1');
  assert.deepEqual(await as(ASHA, `select kind, app.staff_name(substitute_id) who from app.period_change`), [{ kind: 'substitute', who: 'Head CSE' }]);
  assert.equal(await count(DIVYA, 'period_change'), 0);
  await change('DEMO-H1', 'scheduled');
  assert.equal(await count(ASHA, 'period_change'), 0);
});

test('only the class teacher marks attendance, once, then with a reason', async () => {
  const period = await periodOn(past, 'CSE-A', '09:30');   // DEMO-F1
  const sheet = (a: string, b: string) => JSON.stringify([{ student: ids[ASHA], mark: a }, { student: ids[BALA], mark: b }]);
  const save = (key: string, marks: string, reason: string | null = null, day = past, p = period) =>
    as(key, 'select app.save_attendance($1,$2,$3,$4) n', [p, day, marks, reason]).then((r) => r[0].n);
  for (const role of ROLES) if (role !== 'faculty') await refused(save(keyFor(role), sheet('present', 'present')), /Only the teacher/);
  await refused(save('DEMO-F2', sheet('present', 'present')), /Only the teacher/);
  await refused(save('DEMO-F1', sheet('present', 'present'), null, next, await periodOn(next, 'CSE-A', '09:30')), /on or after the day/);
  await refused(save('DEMO-F1', JSON.stringify([{ student: ids[DIVYA], mark: 'present' }])), /not in this section/);
  await refused(save('DEMO-F1', '[]'), /empty/);

  assert.equal(await save('DEMO-F1', sheet('present', 'absent')), 2);
  await refused(save('DEMO-F1', sheet('absent', 'absent')), /Give a reason/);
  assert.equal(await save('DEMO-F1', sheet('late', 'absent'), 'Came at 9:40'), 1);
  assert.deepEqual(await as(ASHA, 'select from_mark, to_mark, reason from app.attendance_edit'), [{ from_mark: 'present', to_mark: 'late', reason: 'Came at 9:40' }]);

  const marks: Record<string, number> = { [ASHA]: 1, [BALA]: 1, [CHARAN]: 0, [DIVYA]: 0, PARENT1: 1, 'DEMO-F1': 2, 'DEMO-F2': 0, 'DEMO-H1': 2, 'DEMO-P1': 2, 'DEMO-C1': 0, 'DEMO-A1': 2, 'DEMO-L1': 0, 'DEMO-G1': 0 };
  for (const [key, n] of Object.entries(marks)) assert.equal(await count(key, 'attendance_mark'), n, key);
});

test('a new timetable does not remove past attendance', async () => {
  const c = await db.connect();
  try {
    await c.query('begin');
    await c.query(`delete from app.period where section_id = 'CSE-A'`);
    const { rows: [r] } = await c.query(`select count(*)::int n, min(s.subject_code) subject from app.attendance_mark m join app.attendance_session s on s.id = m.session_id`);
    assert.deepEqual(r, { n: 2, subject: 'CS301' });
  } finally { await c.query('rollback'); c.release(); }
});

// ---- Requests --------------------------------------------------------------------------------

const askPass = (key: string, minutes: number | null = 60, note: string | null = null) =>
  one(key, `select app.ask('gate_pass', now(), now() + make_interval(mins => $1), 'family', null, $2)`, [minutes, note]);
const decide = (key: string, id: string, decision: string, note: string | null = null, role?: string) =>
  as(key, 'select app.decide($1,$2,$3) s', [id, decision, note], role).then((r) => r[0].s);

test('gate pass: mentor approves, the guard scans out and in, the request closes', async () => {
  for (const role of ROLES) if (role !== 'student') await refused(askPass(keyFor(role)), /Only a student/);
  const id = await askPass(ASHA, 60, 'Please do not tell the gate why');
  for (const key of ['DEMO-F2', 'DEMO-H1', 'DEMO-P1', 'DEMO-A1', ASHA, 'PARENT1']) await refused(decide(key, id, 'approve'), /not waiting for you/);

  // The request: the student, the parent and the mentor. The private note: never the parent.
  for (const [key, req, note] of [[ASHA, 1, 1], ['PARENT1', 1, 0], ['DEMO-F1', 1, 1], [BALA, 0, 0], ['DEMO-F2', 0, 0], ['DEMO-H1', 0, 0], ['DEMO-A1', 0, 0], ['DEMO-G1', 0, 0]] as const) {
    assert.equal(await count(key, 'request'), req, key);
    assert.equal(await count(key, 'request_note'), note, key);
  }
  assert.equal(await decide('DEMO-F1', id, 'approve'), 'approved');
  await refused(decide('DEMO-F1', id, 'approve'), /not waiting for you/);

  const [pass] = await as('DEMO-G1', 'select id, code from app.pass');
  assert.match(pass.code, /^[A-Z2-9]{4}$/);
  assert.deepEqual(await as('DEMO-G1', 'select * from app.pass_holder($1)', [pass.id]), [{ name: 'Asha Demo', roll_no: ASHA, section: 'CSE-A', programme: 'B.Tech' }]);
  assert.equal((await as(BALA, 'select * from app.pass_holder($1)', [pass.id])).length, 0);
  assert.equal(await count(BALA, 'pass'), 0);

  const scan = (n: string, dir: string, by: string | null = pass.id, code: string | null = null, key = 'DEMO-G1') =>
    one(key, `select app.record_scan($1,$2,$3,$4,'valid',now())`, [n, by, code, dir]);
  for (const role of ROLES) if (role !== 'guard') await refused(scan('x', 'out', pass.id, null, keyFor(role)), /Only the gate/);
  assert.equal(await scan('s0', 'in'), 'not_valid');                           // has not left yet
  assert.equal(await scan('s1', 'out'), 'valid');
  assert.equal(await scan('s1', 'out'), 'valid');                              // the same scan sent twice
  assert.equal(await scan('s2', 'out'), 'already_out');
  assert.equal(await scan('s3', 'in', null, pass.code.toLowerCase()), 'valid'); // code typed by hand
  assert.equal(await scan('s4', 'in'), 'already_out');
  assert.equal(await scan('s5', 'out', null, 'ZZZZ'), 'not_valid');
  assert.deepEqual(await as(ASHA, 'select r.status, p.state from app.request r join app.pass p on p.request_id = r.id'), [{ status: 'closed', state: 'returned' }]);
});

test('gate pass: longer passes can also need the HOD', async () => {
  const rule = `insert into app.approval_chain values ('gate_pass', 119, '{mentor,hod}')`;
  for (const role of ROLES) if (role !== 'admin' && role !== 'principal') await refused(as(keyFor(role), rule), /row-level security/);
  await as('DEMO-A1', rule);
  const short = await askPass(BALA, 60), long = await askPass(BALA, 120), gone = await askPass(BALA, null);
  const steps = async (id: string) => (await as(BALA, 'select role from app.request_step where request_id = $1 order by seq', [id])).map((r) => r.role);
  assert.deepEqual([await steps(short), await steps(long), await steps(gone)], [['mentor'], ['mentor', 'hod'], ['mentor', 'hod']]);

  await refused(decide('DEMO-H1', long, 'approve'), /not waiting for you/);
  assert.equal(await decide('DEMO-F1', long, 'approve'), 'waiting');
  await refused(decide('DEMO-H1', long, 'approve', null, 'faculty'), /not waiting for you/);  // signed in as a teacher, not as head
  await refused(decide('DEMO-H1', long, 'decline'), /Say why/);
  assert.equal(await decide('DEMO-H1', long, 'decline', 'Exam this afternoon'), 'declined');
  await decide('DEMO-F1', gone, 'decline', 'Not today');
  assert.deepEqual((await as('DEMO-H1', 'select id from app.request')).map((r) => r.id), [long]);   // one declined before it reached the HOD stays unseen

  await refused(as(ASHA, 'select app.cancel_request($1)', [short]), /still waiting/);
  await as(BALA, 'select app.cancel_request($1)', [short]);
  await refused(decide('DEMO-F1', short, 'approve'), /not waiting for you/);
});

test('gate pass: the monthly limit, a hold, and a withdrawn pass', async () => {
  await db.query(`update app.setting set value = '1' where key = 'monthly_pass_limit'`);
  await refused(askPass(ASHA), /used 1 of 1/);
  const id = await askPass(CHARAN);
  await decide('DEMO-F2', id, 'approve');
  const [pass] = await as(CHARAN, 'select id from app.pass');
  await refused(as('DEMO-F1', `select app.revoke_pass($1,'x')`, [pass.id]), /Only the mentor/);
  await as('DEMO-F2', `select app.revoke_pass($1,'Plans changed')`, [pass.id]);
  assert.equal(await one('DEMO-G1', `select app.record_scan('r1',$1,null,'out','valid',now())`, [pass.id]), 'not_valid');
  await db.query(`update app.setting set value = null where key = 'monthly_pass_limit'`);

  for (const key of ['DEMO-F1', 'DEMO-A1', 'DEMO-F9', ASHA]) await refused(as(key, `select app.place_hold($1,'{gate_pass}','Attendance 60%')`, [ids[ASHA]]), /Only the HOD/);
  await refused(as('DEMO-H1', `select app.place_hold($1,'{gate_pass}','Attendance 60%')`, [ids[DIVYA]]), /Only the HOD/);
  const hold = await one('DEMO-H1', `select app.place_hold($1,'{gate_pass,exams}','Attendance 60%')`, [ids[ASHA]]);
  await refused(askPass(ASHA), /A hold is on your account/);
  for (const [key, n] of [[ASHA, 1], ['PARENT1', 1], ['DEMO-F1', 1], ['DEMO-E1', 1], [BALA, 0], ['DEMO-F2', 0], ['DEMO-G1', 0]] as const) assert.equal(await count(key, 'hold'), n, key);
  await refused(as('DEMO-H1', `select app.lift_hold($1,' ')`, [hold]), /Write why/);
  await as('DEMO-H1', `select app.lift_hold($1,'Attendance is above the limit')`, [hold]);
  await askPass(ASHA);
});

test('on duty: approval turns absences into on duty, before and after marking', async () => {
  const id = await one(BALA, `select app.ask('on_duty', $1::date::timestamp at time zone 'Asia/Kolkata', ($1::date + 1)::timestamp at time zone 'Asia/Kolkata', 'official', 'Hackathon')`, [past]);
  await decide('DEMO-F1', id, 'approve');
  assert.deepEqual(await as(BALA, 'select mark from app.attendance_mark'), [{ mark: 'on_duty' }]);        // marked absent earlier
  await as('DEMO-F2', 'select app.save_attendance($1,$2,$3)', [await periodOn(past, 'CSE-A', '10:20'), past, JSON.stringify([{ student: ids[BALA], mark: 'absent' }])]);
  assert.deepEqual(await as(BALA, 'select distinct mark from app.attendance_mark'), [{ mark: 'on_duty' }]);
  await refused(as(BALA, `select app.ask('leave', now())`), /check constraint/);                           // leave needs a last day
});

test('certificate: any office account takes it up, approves it and hands it over', async () => {
  const id = await one(ASHA, `select app.ask('certificate', p_detail => 'Bank', p_certificate => 'bonafide')`);
  await refused(as('DEMO-P1', `select app.office_step($1,'take_up')`, [id]), /Only the office/);
  await as('DEMO-A1', `select app.office_step($1,'take_up')`, [id]);
  await refused(as('DEMO-A1', `select app.office_step($1,'collected')`, [id]), /moved on/);
  assert.equal(await decide('DEMO-A1', id, 'approve'), 'ready');
  await as('DEMO-A1', `select app.office_step($1,'collected')`, [id]);
  assert.equal(await one(ASHA, 'select status from app.request where id = $1', [id]), 'closed');
  assert.equal(await count('DEMO-F1', 'request') > 0 && (await as('DEMO-F1', 'select 1 from app.request where id = $1', [id])).length, 0);
});

// ---- Safety ----------------------------------------------------------------------------------

test('get help now: the squad and the Principal answer; nobody else learns of it', async () => {
  for (const role of ROLES) if (role !== 'student') await refused(as(keyFor(role), `select app.raise_alert('canteen')`), /Only a student/);
  const id = await one(ASHA, `select app.raise_alert('canteen','Near the tea counter')`);
  const told = (await db.query(`select p.employee_id, n.title, n.body from app.notification n join app.person p on p.id = n.person_id where n.link = '/care/alerts' order by 1`)).rows;
  assert.deepEqual(told.map((t) => t.employee_id), ['DEMO-F2', 'DEMO-P1']);             // F9 is off duty
  assert.ok(!told.some((t) => /asha|canteen|tea/i.test(t.title + t.body)), 'a lock screen never shows who or where');

  const sees: Record<string, number> = { [ASHA]: 1, [BALA]: 0, PARENT1: 0, 'DEMO-F1': 0, 'DEMO-F2': 1, 'DEMO-F9': 1, 'DEMO-H1': 1, 'DEMO-P1': 1, 'DEMO-A1': 0, 'DEMO-C1': 0, 'DEMO-G1': 0 };
  for (const [key, n] of Object.entries(sees)) { assert.equal(await count(key, 'safety_alert'), n, key); assert.equal(await count(key, 'safety_alert_step'), n, key); }

  const answer = (key: string, kind: string, note: string | null = null) => as(key, 'select app.answer_alert($1,$2,$3)', [id, kind, note]);
  await refused(answer('DEMO-F1', 'on_the_way'), /Only the anti-ragging squad/);
  await refused(answer('DEMO-F2', 'safe'), /Only the student/);
  await answer('DEMO-F2', 'on_the_way');
  await answer(ASHA, 'safe');
  await refused(answer('DEMO-F2', 'resolved'), /Write what was done/);
  await answer('DEMO-F2', 'resolved', 'Spoke to both students');
  await refused(answer('DEMO-F9', 'on_the_way'), /already resolved/);
  assert.deepEqual((await as(ASHA, 'select kind from app.safety_alert_step order by id')).map((r) => r.kind), ['raised', 'on_the_way', 'safe', 'resolved']);
});

test('a ragging complaint: the committee acts on it, and an anonymous writer stays unnamed', async () => {
  const file = (key: string, anonymous: boolean) => one(key, `select app.file_complaint('Seniors forced us to run errands', $1, 'Hostel', null, null, $2)`, [today, anonymous]);
  const hidden = await file(BALA, true), named = await file(CHARAN, false);
  for (const [key, n] of [[BALA, 1], [CHARAN, 1], [ASHA, 0], ['DEMO-H1', 2], ['DEMO-P1', 2], ['DEMO-F2', 0], ['DEMO-A1', 0], ['DEMO-C1', 0]] as const) assert.equal(await count(key, 'ragging_complaint'), n, key);
  for (const key of ['DEMO-H1', 'DEMO-P1']) assert.deepEqual(await as(key, 'select complaint_id, person_id from app.complaint_writer'), [{ complaint_id: named, person_id: ids[CHARAN] }]);
  assert.equal((await db.query(`select 1 from app.audit_log where entity_id = $1 and actor_id is not null`, [hidden])).rowCount, 0);

  const update = (key: string, note: string, forWriter = true) => as(key, `select app.update_complaint($1,'inquiry',$2,$3)`, [hidden, note, forWriter]);
  await refused(update('DEMO-F2', 'Looking into it'), /Only the anti-ragging committee/);
  await refused(update(BALA, 'Looking into it'), /Only the anti-ragging committee/);
  await update('DEMO-H1', 'An inquiry has started');
  await update('DEMO-H1', 'Statement taken from a witness', false);
  assert.deepEqual((await as(BALA, 'select note from app.complaint_step order by id')).map((r) => r.note), [null, 'An inquiry has started']);
  assert.equal((await as('DEMO-P1', 'select 1 from app.complaint_step where complaint_id = $1', [hidden])).length, 3);
});

test('a grievance: only the writer and the person it is written to, reopened once', async () => {
  const id = await one(ASHA, `select app.write_grievance('principal','facilities','Projector not working','It has not worked for two weeks.')`);
  const toChair = await one('PARENT1', `select app.write_grievance('chairman','fees','Fee receipt missing','I paid but have no receipt.')`);
  await refused(as('DEMO-P1', `select app.write_grievance('principal','other','To myself','This should be refused.')`), /cannot write/);
  await refused(as('DEMO-C1', `select app.write_grievance('principal','other','From the chair','This should be refused.')`), /cannot write/);
  for (const role of ROLES) {
    const got = (await as(keyFor(role), 'select id from app.grievance')).map((r) => r.id);
    assert.deepEqual(got, role === 'student' || role === 'principal' ? [id] : role === 'parent' || role === 'chairman' ? [toChair] : [], role);
  }
  const move = (key: string, action: string, note: string | null = null, g = id) => as(key, 'select app.move_grievance($1,$2,$3)', [g, action, note]);
  await refused(move('DEMO-P1', 'take_up', null, toChair), /not addressed to you/);
  await refused(move('DEMO-A1', 'answer', 'Done'), /not addressed to you/);
  await move('DEMO-P1', 'take_up');
  await refused(move('DEMO-P1', 'answer'), /Write your answer/);
  await move('DEMO-P1', 'answer', 'A technician will come on Monday.');
  await refused(move('DEMO-P1', 'settle'), /Only the writer/);
  await move(ASHA, 'reopen', 'Nobody came.');
  await move('DEMO-P1', 'answer', 'It was replaced today.');
  await refused(move(ASHA, 'reopen', 'Still broken.'), /reopened once/);
  await move(ASHA, 'settle');
  assert.equal(await one(ASHA, 'select status from app.grievance'), 'closed');
});

test('the audit log does not tell the office who asked for help or complained', async () => {
  const seen = async (key: string) => (await as(key, `select distinct entity from app.audit_log where entity in ('safety_alert','ragging_complaint','grievance') order by 1`)).map((r) => r.entity);
  assert.deepEqual(await seen('DEMO-A1'), []);
  assert.deepEqual(await seen('DEMO-P1'), ['ragging_complaint', 'safety_alert']);
});

test('squad members switch their own duty; only the office or the Principal name members', async () => {
  const on = (key: string, who: string) => as(key, `update app.duty set on_duty = true where person_id = $1 returning 1`, [ids[who]]).then((r) => r.length);
  assert.equal(await on('DEMO-F9', 'DEMO-F9'), 1);
  assert.equal(await on('DEMO-F1', 'DEMO-F2'), 0);
  await refused(as('DEMO-F1', `insert into app.duty values ($1,'anti_ragging_squad')`, [ids['DEMO-F1']]), /row-level security/);
  await as('DEMO-P1', `insert into app.duty values ($1,'anti_ragging_squad')`, [ids['DEMO-F1']]);
});

// ---- Notices ---------------------------------------------------------------------------------

test('a circular reaches only the people it was sent to', async () => {
  const send = (key: string, dept: string | null, section: string | null = null, roles: string[] | null = null) =>
    as(key, `insert into app.circular (title, body, sender, to_department, to_section, to_roles, published_by) values ('Lab closed','Closed on Friday.','Office',$1,$2,$3,app.uid())`, [dept, section, roles]);
  for (const role of ROLES) if (!['admin', 'principal', 'exam'].includes(role)) await refused(send(keyFor(role), null), /row-level security/);
  await refused(send('DEMO-H1', 'ECE'), /row-level security/);
  await send('DEMO-H1', 'CSE', 'CSE-B');
  await send('DEMO-A1', null, null, ['faculty']);
  // The seed has one for everyone and one for second years (CSE-A and CSE-B).
  const sees: Record<string, number> = { [ASHA]: 2, [CHARAN]: 3, [DIVYA]: 1, PARENT1: 2, 'DEMO-F1': 3, 'DEMO-F2': 4, 'DEMO-F9': 2, 'DEMO-H1': 3, 'DEMO-C1': 1, 'DEMO-G1': 1, 'DEMO-L1': 1, 'DEMO-A1': 4, 'DEMO-P1': 4 };
  for (const [key, n] of Object.entries(sees)) assert.equal(await count(key, 'circular'), n, key);

  const confirm = (key: string, who: string, title: string) => as(key, `insert into app.circular_receipt (circular_id, person_id) select id, $1 from app.circular where title = $2 returning 1`, [ids[who], title]);
  assert.equal((await confirm(ASHA, ASHA, 'Mid-I timetable')).length, 1);
  assert.equal((await confirm(DIVYA, DIVYA, 'Mid-I timetable')).length, 0);
  await refused(confirm(ASHA, BALA, 'Mid-I timetable'), /row-level security/);
  assert.equal(await count('DEMO-E1', 'circular_receipt'), 1);
  assert.equal(await count(BALA, 'circular_receipt'), 0);
});

test('notifications are private, and can only be marked read', async () => {
  for (const key of [ASHA, BALA, 'DEMO-F1']) {
    const rows = await as(key, 'select person_id from app.notification');
    assert.ok(rows.length && rows.every((r) => r.person_id === ids[key]), key);
  }
  await as(ASHA, 'update app.notification set read_at = now()');
  await refused(as(ASHA, `update app.notification set title = 'x'`), /permission denied/);
  assert.equal((await db.query('select count(distinct person_id)::int n from app.notification where read_at is not null')).rows[0].n, 1);
});
