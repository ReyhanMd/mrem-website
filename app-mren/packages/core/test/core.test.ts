import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACCENTS, ROLES, TABS, THEMES, contrast, nowNext, parseCsv, parseImport, tokens, type Period } from '../src/index.ts';

test('every role has a tab bar; guard starts on Scan', () => {
  for (const r of ROLES) assert.ok(TABS[r].length >= 3 && TABS[r].length <= 5, r);
  assert.equal(TABS.guard[0], 'scan');
  assert.deepEqual(TABS.student, ['today','classes','requests','notices','me']);
});

test('every theme x mode x accent passes WCAG AA', () => {
  const failures: string[] = [];
  for (const t of THEMES) for (const m of ['light','dark'] as const) for (const a of ACCENTS) {
    const k = tokens(t, m, a);
    const pairs = [['text','bg'],['text','surface'],['muted','bg'],['muted','surface'],['accent','surface'],
      ['accent','bg'],['onAccent','accent'],['success','surface'],['attention','surface'],['blocking','surface'],
      ['onLive','live'],['liveText','surface'],['liveText','bg'],['liveText','liveSoft'],['text','liveSoft']] as const;
    for (const [fg, bg] of pairs) {
      const c = contrast(k[fg], k[bg]);
      if (c < 4.5) failures.push(`${t}/${m}/${a} ${fg} on ${bg}: ${c.toFixed(2)}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('csv handles quotes, commas, CRLF and blank lines', () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n\r\n'), [['a','b'], ['x, y','say "hi"']]);
});

test('import drops forbidden columns and reports bad rows', () => {
  const r = parseImport('students', parseCsv('Roll No,Name,Department,Section,Caste,Aadhaar Number\n a1,One,CSE,CSE-A,x,1\nA1,Two,CSE,CSE-A,y,2\n,Three,CSE,CSE-A,z,3'));
  assert.deepEqual(r.droppedColumns, ['Caste','Aadhaar Number']);
  assert.ok(!JSON.stringify(r.rows).includes('Caste') && !('caste' in r.rows[0]!));
  assert.deepEqual(r.errors.map((e) => [e.row, e.column]), [[3,'roll_no'], [4,'roll_no']]);
});

test('import validates timetable times', () => {
  const head = 'section,weekday,start,end,subject_code,subject_name,employee_id\n';
  assert.equal(parseImport('timetable', parseCsv(head + 'CSE-A,Monday,9:30,10:20,CS1,DBMS,F1')).errors.length, 0);
  assert.equal(parseImport('timetable', parseCsv(head + 'CSE-A,Sun,11:00,10:00,CS1,DBMS,F1')).errors.length, 2);
  assert.equal(parseImport('timetable', [['section']]).rows.length, 0);
});

test('now and next skip cancelled periods', () => {
  const p = (start: string, end: string, status: Period['status'] = 'scheduled'): Period =>
    ({ id: start, weekday: 1, start, end, status, subject: 's', code: 'c', teacher: 't', room: null, section: 'x' });
  const day = [p('09:30','10:20'), p('10:20','11:10','cancelled'), p('11:20','12:10')];
  assert.equal(nowNext(day, '09:45').minutesLeft, 35);
  assert.equal(nowNext(day, '10:30').current, null);
  assert.equal(nowNext(day, '10:30').next?.start, '11:20');
  assert.equal(nowNext(day, '17:00').next, null);
});
