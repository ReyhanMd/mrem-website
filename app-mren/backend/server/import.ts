import { randomBytes } from 'node:crypto';
import type pg from 'pg';
import { IMPORT_KINDS, parseImport, type ImportKind, type RowError } from '@mren/core';
import { hashPassword } from '../db/password.ts';
import { HttpError } from './http.ts';
import type { Session } from './auth.ts';

export interface Diff { add: number; change: number; same: number; remove: number }
type Row = Record<string, string>;

const byKey = async (db: pg.Pool | pg.PoolClient, sql: string) =>
  new Map<string, any>((await db.query(sql)).rows.map((r) => [r.key, r]));

/** Check references against current data and count what a commit would do. Writes nothing. */
async function compare(db: pg.Pool, kind: ImportKind, rows: Row[]) {
  const errors: RowError[] = [];
  const diff: Diff = { add: 0, change: 0, same: 0, remove: 0 };
  const staff = await byKey(db, `select employee_id as key, name, department_id, kind from app.person where employee_id is not null`);
  const count = (old: unknown, unchanged: boolean) => { if (!old) diff.add++; else if (unchanged) diff.same++; else diff.change++; };

  if (kind === 'students') {
    const now = await byKey(db, `select p.roll_no as key, p.name, p.department_id, e.section_id, m.employee_id as mentor
      from app.person p left join app.enrolment e on e.student_id = p.id
      left join app.mentor_link l on l.student_id = p.id left join app.person m on m.id = l.mentor_id where p.roll_no is not null`);
    const sections = await byKey(db, `select id as key, department_id from app.section`);
    const newSections = new Map<string, string>();
    rows.forEach((r, i) => {
      const dept = sections.get(r.section!)?.department_id ?? newSections.get(r.section!);
      if (dept && dept !== r.department) errors.push({ row: i + 2, column: 'section', message: `Section ${r.section} belongs to ${dept}` });
      newSections.set(r.section!, dept ?? r.department!);
      if (r.mentor_id && !staff.has(r.mentor_id)) errors.push({ row: i + 2, column: 'mentor_id', message: `No staff member ${r.mentor_id}` });
      const old = now.get(r.roll_no!);
      count(old, !!old && old.name === r.name && old.department_id === r.department && old.section_id === r.section
        && (!r.mentor_id || old.mentor === r.mentor_id));
    });
  } else if (kind === 'staff') {
    const roles = new Set((await db.query(`select p.employee_id || '|' || g.role as key from app.role_grant g join app.person p on p.id = g.person_id`)).rows.map((r) => r.key));
    for (const r of rows) {
      const old = staff.get(r.employee_id!);
      count(old, !!old && old.name === r.name && old.department_id === r.department && roles.has(`${r.employee_id}|${r.role}`));
    }
  } else {
    const sections = await byKey(db, `select id as key from app.section`);
    const now = await byKey(db, `select t.section_id || '|' || t.weekday || '|' || to_char(t.starts,'HH24:MI') as key,
      t.section_id, to_char(t.ends,'HH24:MI') as ends, t.subject_code, p.employee_id, coalesce(t.room,'') as room
      from app.period t join app.person p on p.id = t.teacher_id`);
    const seen = new Set<string>();
    rows.forEach((r, i) => {
      if (!sections.has(r.section!)) errors.push({ row: i + 2, column: 'section', message: `Unknown section ${r.section}. Import students first.` });
      if (!staff.has(r.employee_id!)) errors.push({ row: i + 2, column: 'employee_id', message: `No staff member ${r.employee_id}` });
      const key = `${r.section}|${dayNumber(r.weekday!)}|${r.start}`;
      seen.add(key);
      const old = now.get(key);
      count(old, !!old && old.ends === r.end && old.subject_code === r.subject_code && old.employee_id === r.employee_id && old.room === r.room);
    });
    const touched = new Set(rows.map((r) => r.section));
    for (const [key, p] of now) if (touched.has(p.section_id) && !seen.has(key)) diff.remove++;
  }
  return { errors, diff };
}

const dayNumber = (d: string) => ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(d) + 1;

export async function preview(db: pg.Pool, who: Session, kind: unknown, table: unknown) {
  if (!IMPORT_KINDS.includes(kind as ImportKind)) throw new HttpError(400, 'Unknown file type');
  if (!Array.isArray(table) || !table.every(Array.isArray)) throw new HttpError(400, 'No rows in the file');
  const parsed = parseImport(kind as ImportKind, table as string[][]);
  let diff: Diff = { add: 0, change: 0, same: 0, remove: 0 };
  let errors = parsed.errors;
  if (!errors.length) ({ errors, diff } = await compare(db, kind as ImportKind, parsed.rows));
  let batchId: string | null = null;
  if (!errors.length) batchId = (await db.query(`insert into app.import_batch (kind, rows, diff, created_by) values ($1,$2,$3,$4) returning id`,
    [kind, JSON.stringify(parsed.rows), JSON.stringify(diff), who.sub])).rows[0].id;
  return { batchId, diff, errors: errors.slice(0, 200), errorCount: errors.length, droppedColumns: parsed.droppedColumns };
}

/** All or nothing. Returns first-time passwords once, for the office to hand out. */
export async function commit(db: pg.Pool, who: Session, batchId: string) {
  const c = await db.connect();
  const credentials: { login: string; password: string }[] = [];
  try {
    await c.query('begin');
    await c.query(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(who)]);
    const { rows: [batch] } = await c.query(
      `select * from app.import_batch where id::text = $1 and committed_at is null and created_at > now() - interval '1 hour' for update`, [batchId]);
    if (!batch) throw new HttpError(409, 'This preview has expired or was already saved. Upload the file again.');
    const rows: Row[] = batch.rows;

    const savePerson = async (kind: 'student' | 'staff', key: string, r: Row) => {
      const col = kind === 'student' ? 'roll_no' : 'employee_id';
      const { rows: [p] } = await c.query(
        `insert into app.person (kind, ${col}, name, department_id) values ($1,$2,$3,$4)
         on conflict (${col}) do update set name = excluded.name, department_id = excluded.department_id returning id`,
        [kind, key, r.name, r.department]);
      const password = randomBytes(9).toString('base64url');
      const made = await c.query(`insert into private.account (person_id, login, password_hash) values ($1,$2,$3) on conflict do nothing`,
        [p.id, key, hashPassword(password)]);
      if (made.rowCount) credentials.push({ login: key, password });
      return p.id as string;
    };
    const ensureDept = (d: string) => c.query(`insert into app.department values ($1,$1) on conflict do nothing`, [d]);
    const staffId = async (e: string) => (await c.query(`select id from app.person where employee_id = $1`, [e])).rows[0].id;

    if (batch.kind === 'timetable') {
      await c.query(`delete from app.period where section_id = any($1) and (section_id || '|' || weekday || '|' || to_char(starts,'HH24:MI')) <> all($2)`,
        [rows.map((r) => r.section), rows.map((r) => `${r.section}|${dayNumber(r.weekday!)}|${r.start}`)]);
    }
    for (const r of rows) {
      if (batch.kind === 'students') {
        await ensureDept(r.department!);
        await c.query(`insert into app.section values ($1,$2) on conflict do nothing`, [r.section, r.department]);
        const id = await savePerson('student', r.roll_no!, r);
        await c.query(`insert into app.role_grant values ($1,'student') on conflict do nothing`, [id]);
        await c.query(`insert into app.enrolment values ($1,$2) on conflict (student_id) do update set section_id = excluded.section_id`, [id, r.section]);
        if (r.mentor_id) await c.query(`insert into app.mentor_link values ($1,$2) on conflict (student_id) do update set mentor_id = excluded.mentor_id`,
          [id, await staffId(r.mentor_id)]);
      } else if (batch.kind === 'staff') {
        await ensureDept(r.department!);
        const id = await savePerson('staff', r.employee_id!, r);
        await c.query(`insert into app.role_grant values ($1,$2) on conflict do nothing`, [id, r.role]);
      } else {
        await c.query(`insert into app.subject select $1,$2,department_id from app.section where id = $3
          on conflict (code) do update set name = excluded.name`, [r.subject_code, r.subject_name, r.section]);
        await c.query(`insert into app.period (section_id, weekday, starts, ends, subject_code, teacher_id, room) values ($1,$2,$3,$4,$5,$6,$7)
          on conflict (section_id, weekday, starts) do update set ends = excluded.ends, subject_code = excluded.subject_code,
          teacher_id = excluded.teacher_id, room = excluded.room`,
          [r.section, dayNumber(r.weekday!), r.start, r.end, r.subject_code, await staffId(r.employee_id!), r.room || null]);
      }
    }
    await c.query(`update app.import_batch set committed_at = now() where id = $1`, [batch.id]);
    await c.query(`select app.audit('import.commit', $1, $2, $3)`, [batch.kind, batch.id, JSON.stringify(batch.diff)]);
    await c.query('commit');
    return { diff: batch.diff as Diff, credentials };
  } catch (e) {
    await c.query('rollback');
    throw e;
  } finally {
    c.release();
  }
}
