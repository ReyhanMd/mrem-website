/**
 * Fictional data only. Every demo account uses DEMO_PASSWORD; it exists solely in local databases.
 * Sign in with the login shown: roll number, employee ID, or (parent) the ward's roll number.
 */
import type pg from 'pg';
import { hashPassword } from '../password.ts';

export const DEMO_PASSWORD = 'mrem-demo-1';

export const DEMO = {
  student: '24DEMO001', parent: '24DEMO001', faculty: 'DEMO-F1', hod: 'DEMO-H1', principal: 'DEMO-P1',
  chairman: 'DEMO-C1', admin: 'DEMO-A1', exam: 'DEMO-E1', library: 'DEMO-L1', tnp: 'DEMO-T1', guard: 'DEMO-G1',
} as const;

export async function seed(db: pg.Pool) {
  const hash = hashPassword(DEMO_PASSWORD);
  await db.query(`insert into app.department values ('CSE','Computer Science'), ('ECE','Electronics')`);
  await db.query(`insert into app.section (id, department_id, programme, year, label) values
    ('CSE-A','CSE','B.Tech',2,'A'), ('CSE-B','CSE','B.Tech',2,'B'), ('ECE-A','ECE','B.Tech',3,'A')`);
  await db.query(`insert into app.subject values ('CS301','Database Systems','CSE'), ('CS302','Operating Systems','CSE'),
    ('CS303','Computer Networks','CSE'), ('EC301','Signals','ECE')`);

  const ids: Record<string, string> = {};
  const add = async (key: string, kind: string, login: string, name: string, dept: string | null, role: string) => {
    const col = kind === 'student' ? 'roll_no' : kind === 'staff' ? 'employee_id' : null;
    const { rows } = col
      ? await db.query(`insert into app.person (kind, ${col}, name, department_id) values ($1,$2,$3,$4) returning id`, [kind, key, name, dept])
      : await db.query(`insert into app.person (kind, name) values ($1,$2) returning id`, [kind, name]);
    const id: string = rows[0].id;
    ids[key] = id;
    await db.query(`insert into app.role_grant values ($1,$2)`, [id, role]);
    await db.query(`insert into private.account (person_id, login, password_hash) values ($1,$2,$3)`, [id, login, hash]);
  };

  await add('24DEMO001', 'student', '24DEMO001', 'Asha Demo', 'CSE', 'student');
  await add('24DEMO002', 'student', '24DEMO002', 'Bala Demo', 'CSE', 'student');
  await add('24DEMO003', 'student', '24DEMO003', 'Charan Demo', 'CSE', 'student');
  await add('24DEMO101', 'student', '24DEMO101', 'Divya Demo', 'ECE', 'student');
  await add('PARENT1', 'parent', 'parent:24DEMO001', 'Parent of Asha', null, 'parent');
  const staff: [string, string, string, string | null, string][] = [
    ['DEMO-F1', 'Faculty One', 'faculty', 'CSE', 'faculty'], ['DEMO-F2', 'Faculty Two', 'faculty', 'CSE', 'faculty'],
    ['DEMO-F9', 'Faculty Nine', 'faculty', 'ECE', 'faculty'], ['DEMO-H1', 'Head CSE', 'hod', 'CSE', 'hod'],
    ['DEMO-P1', 'Principal Demo', 'principal', null, 'principal'], ['DEMO-C1', 'Chairman Demo', 'chairman', null, 'chairman'],
    ['DEMO-A1', 'Office Admin', 'admin', null, 'admin'], ['DEMO-E1', 'Exam Branch', 'exam', null, 'exam'],
    ['DEMO-L1', 'Librarian Demo', 'library', null, 'library'], ['DEMO-T1', 'Placement Officer', 'tnp', null, 'tnp'],
    ['DEMO-G1', 'Gate Guard', 'guard', null, 'guard'],
  ];
  for (const [key, name, , dept, role] of staff) await add(key, 'staff', key, name, dept, role);
  // A head of department who also teaches: exercises the role switcher.
  await db.query(`insert into app.role_grant values ($1,'faculty')`, [ids['DEMO-H1']]);

  for (const [roll, section, mentor] of [['24DEMO001','CSE-A','DEMO-F1'], ['24DEMO002','CSE-A','DEMO-F1'],
    ['24DEMO003','CSE-B','DEMO-F2'], ['24DEMO101','ECE-A','DEMO-F9']] as const) {
    await db.query(`insert into app.enrolment values ($1,$2)`, [ids[roll], section]);
    await db.query(`insert into app.mentor_link values ($1,$2)`, [ids[roll], ids[mentor]]);
  }
  await db.query(`insert into app.parent_link values ($1,$2)`, [ids.PARENT1, ids['24DEMO001']]);

  // Student details. 98480000xx numbers and example.com addresses are placeholders, not real people.
  const profiles = [['24DEMO001', 'O+', 'day_scholar', null, 'Route 4'], ['24DEMO002', 'B+', 'hostel', 'H1-204', null],
    ['24DEMO003', 'A-', 'day_scholar', null, null], ['24DEMO101', 'AB+', 'day_scholar', null, 'Route 2']] as const;
  for (const [i, [roll, blood, residence, room, bus]] of profiles.entries()) {
    const id = ids[roll];
    await db.query(`insert into app.student_profile (student_id, admission_no, batch, semester, date_of_birth, blood_group, residence, hostel_room, bus_route)
      values ($1,$2,2024,3,$3,$4,$5,$6,$7)`, [id, `ADM-DEMO-${i + 1}`, `2006-0${i + 1}-15`, blood, residence, room, bus]);
    await db.query(`insert into app.student_contact (student_id, phone, email) values ($1,$2,$3)`, [id, `984800000${i}`, `${roll.toLowerCase()}@example.com`]);
    await db.query(`insert into app.guardian (student_id, name, relation, phone, is_primary) values ($1,$2,'Parent',$3,true)`, [id, `Parent of ${roll}`, `984800010${i}`]);
  }
  for (const [key, title] of [['DEMO-F1', 'Assistant Professor'], ['DEMO-F2', 'Assistant Professor'], ['DEMO-F9', 'Associate Professor'], ['DEMO-H1', 'Professor and Head']] as const)
    await db.query(`insert into app.staff_profile (person_id, designation) values ($1,$2)`, [ids[key], title]);
  await db.query(`insert into app.duty values ($1,'anti_ragging_squad',true), ($2,'anti_ragging_squad',false), ($3,'anti_ragging_committee',false)`,
    [ids['DEMO-F2'], ids['DEMO-F9'], ids['DEMO-H1']]);
  await db.query(`insert into app.circular (title, body, sender, category, to_year, published_by) values
    ('Welcome to the new semester', 'Classes follow the new timetable from Monday.', 'Administration', 'general', null, $1),
    ('Mid-I timetable', 'The timetable is on the notice board.', 'Examination Branch', 'exams', 2, $2)`, [ids['DEMO-A1'], ids['DEMO-E1']]);

  const slots = [['09:30','10:20'], ['10:20','11:10'], ['11:20','12:10'], ['13:00','13:50']];
  const plan: [string, string[], string[]][] = [
    ['CSE-A', ['CS301','CS302','CS303','CS301'], ['DEMO-F1','DEMO-F2','DEMO-H1','DEMO-F1']],
    ['CSE-B', ['CS302','CS301','CS301','CS303'], ['DEMO-F2','DEMO-F2','DEMO-F2','DEMO-H1']],
    ['ECE-A', ['EC301','EC301','EC301','EC301'], ['DEMO-F9','DEMO-F9','DEMO-F9','DEMO-F9']],
  ];
  for (let day = 1; day <= 6; day++)
    for (const [section, subjects, teachers] of plan)
      for (let i = 0; i < slots.length; i++)
        await db.query(`insert into app.period (section_id, weekday, starts, ends, subject_code, teacher_id, room) values ($1,$2,$3,$4,$5,$6,$7)`,
          [section, day, slots[i]![0], slots[i]![1], subjects[i], ids[teachers[i]!], `${section.slice(0, 3)}-10${i + 1}`]);
  return ids;
}
