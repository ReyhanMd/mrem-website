/**
 * Demo client: the whole app on fake, on-device data, like the original pitch build.
 * Every name here is fictional. State lives in memory and resets when the app reloads.
 * "View as" is switchRole: in demo every person holds every role.
 */
import { ROLES, type Period, type Role } from '@mren/core';
import type {
  AppNotification, AttendanceSummary, CalendarEvent, CampusApi, CampusRequest, Circular, ExamSchedule,
  FeeItem, GatePassDuration, LibraryDesk, Mark, PaperAhead, Pass, Pulse, RouteStep, ScanEvent, StudentBrief,
} from './contract.ts';

export const DEMO_PEOPLE: Record<Role, { name: string; login: string; dept: string | null }> = {
  student: { name: 'Sai Charan', login: 'DM25EC0412', dept: 'ECE' },
  parent: { name: 'Lakshmi Charan', login: 'DM25EC0412', dept: null },
  faculty: { name: 'Prof. N. Kavitha', login: 'EMP-ECE-014', dept: 'ECE' },
  hod: { name: 'Dr. R. Suresh', login: 'EMP-ECE-001', dept: 'ECE' },
  principal: { name: 'Dr. A. Ramaswamy', login: 'EMP-PR-001', dept: null },
  chairman: { name: 'Sri V. Narayana', login: 'EMP-CH-001', dept: null },
  admin: { name: 'K. Padma', login: 'EMP-AD-003', dept: null },
  exam: { name: 'M. Ravi Teja', login: 'EMP-EX-002', dept: null },
  library: { name: 'S. Anjali', login: 'EMP-LB-001', dept: null },
  tnp: { name: 'P. Harish', login: 'EMP-TP-001', dept: null },
  guard: { name: 'B. Yadagiri', login: 'EMP-SC-007', dept: null },
};

const STUDENT = { id: 'stu-0412', name: 'Sai Charan', roll: 'DM25EC0412', programme: 'II B.Tech · ECE', section: 'ECE-A' };
const MENTOR = DEMO_PEOPLE.faculty.name;

const SUBJECTS: Record<string, [string, string]> = {
  DLD: ['Digital Logic Design', 'Prof. N. Kavitha'],
  EDC: ['Electronic Devices and Circuits', 'Prof. R. Kumar'],
  SS: ['Signals and Systems', 'Prof. S. Meena'],
  PS: ['Probability and Statistics', 'Prof. K. Rao'],
  NA: ['Network Analysis', 'Prof. T. Joseph'],
  PSP: ['Python Programming Lab', 'Prof. A. Farooq'],
};
const SLOTS = [['09:30', '10:20'], ['10:20', '11:10'], ['11:20', '12:10'], ['12:10', '13:00'], ['13:40', '14:30'], ['14:30', '15:20'], ['15:20', '16:10']];
const WEEK = [
  ['EDC', 'PS', 'DLD', 'SS', 'PSP', 'PSP', 'NA'],
  ['DLD', 'SS', 'NA', 'EDC', 'PS', 'DLD', 'SS'],
  ['PS', 'EDC', 'SS', 'DLD', 'NA', 'NA', 'EDC'],
  ['SS', 'DLD', 'EDC', 'PS', 'PSP', 'PSP', 'DLD'],
  ['NA', 'PS', 'DLD', 'EDC', 'SS', 'PS', 'NA'],
  ['EDC', 'NA', 'SS', 'DLD', 'PS', 'EDC', 'SS'],
];
const FIRST = ['Aditya', 'Bhavana', 'Chaitanya', 'Deepika', 'Eshwar', 'Fathima', 'Gowtham', 'Harini', 'Imran', 'Jyothi', 'Karthik', 'Lavanya', 'Manoj', 'Niharika', 'Omkar', 'Pranavi', 'Rahul', 'Sneha', 'Tarun', 'Varsha'];
const LAST = ['R.', 'K.', 'S.', 'M.', 'P.', 'B.', 'N.', 'V.', 'A.', 'G.'];

const pad = (n: number) => String(n).padStart(2, '0');
const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const addMin = (d: Date, m: number) => new Date(d.getTime() + m * 60_000);
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const weekday = (d: Date) => d.getDay() || 7;
const wait = <T>(value: T, ms = 120) => new Promise<T>((done) => setTimeout(() => done(structuredClone(value)), ms));
const fail = (message: string) => Promise.reject(Object.assign(new Error(message), { status: 400 }));
let seq = 100;
const newId = (p: string) => `${p}-${++seq}`;
const code4 = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 31)]).join('');
/** Fixed pseudo-random numbers, so the demo looks the same on every load. */
const rand = (n: number) => { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); };

function periodsFor(date: Date, teacher?: string): Period[] {
  const monday = addDays(date, 1 - weekday(date));
  const out: Period[] = [];
  WEEK.forEach((day, d) => day.forEach((code, i) => {
    const [name, who] = SUBJECTS[code]!;
    if (teacher && who !== teacher) return;
    const isToday = isoDate(addDays(monday, d)) === isoDate(date);
    out.push({
      id: `p-${d + 1}-${i}`, weekday: d + 1, start: SLOTS[i]![0]!, end: SLOTS[i]![1]!, subject: name, code,
      teacher: isToday && code === 'SS' ? 'Prof. L. Divya' : who, room: code === 'PSP' ? 'Lab 2' : 'E-204', section: STUDENT.section,
      status: isToday && code === 'SS' ? 'substitute' : isToday && i === 6 ? 'cancelled' : 'scheduled',
    });
  }));
  return out;
}

function attendanceHistory(): AttendanceSummary {
  const today = new Date();
  const subjects = Object.entries(SUBJECTS).map(([code, [name, teacher]], s) => {
    const recent: { date: string; mark: Mark }[] = [];
    let attended = 0, held = 0;
    for (let k = 0; k < 30; k++) {
      const r = rand(s * 100 + k);
      const mark: Mark = r < 0.04 ? 'cancelled' : r < 0.07 ? 'on_duty' : r < 0.07 + 0.08 + s * 0.035 ? 'absent' : r < 0.25 ? 'late' : 'present';
      if (mark !== 'cancelled') held++;
      if (mark !== 'cancelled' && mark !== 'absent') attended++;
      if (k >= 18) recent.push({ date: isoDate(addDays(today, -(30 - k))), mark });
    }
    return { code, name, teacher, attended, held, percent: Math.round((attended / held) * 100), recent };
  }).sort((a, b) => a.percent - b.percent);
  const attended = subjects.reduce((n, s) => n + s.attended, 0);
  const held = subjects.reduce((n, s) => n + s.held, 0);
  return {
    percent: Math.round((attended / held) * 1000) / 10, attended, held, threshold: 75,
    canMiss: Math.max(0, Math.floor(attended / 0.75 - held)),
    lastMarked: { at: addMin(today, -40).toISOString(), by: MENTOR, subject: 'Digital Logic Design' },
    subjects,
  };
}

function steps(...list: [string, string | null, RouteStep['state'], Date | null, string?][]): RouteStep[] {
  return list.map(([label, who, state, at, note]) => ({ label, who, state, at: at?.toISOString() ?? null, note: note ?? null }));
}

const DURATION: Record<GatePassDuration, [number | null, string]> = {
  '30m': [30, '30 min'], '1h': [60, '1 hour'], '2h': [120, '2 hours'], '3h': [180, '3 hours'], not_returning: [null, 'Not returning today'],
};
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

function initialState() {
  const now = new Date();
  const brief: StudentBrief = { id: STUDENT.id, name: STUDENT.name, roll: STUDENT.roll, section: STUDENT.section, attendance: 85.2, passesThisMonth: 1 };
  const livePass: Pass = {
    id: 'pass-1', code: 'MEDN', student: { name: STUDENT.name, roll: STUDENT.roll, programme: STUDENT.programme, section: 'Section A' },
    validFrom: addMin(now, -10).toISOString(), validTo: addMin(now, 50).toISOString(), state: 'live', outAt: null, inAt: null,
    approvedBy: MENTOR, approvedAt: addMin(now, -10).toISOString(), token: '',
  };
  const requests: CampusRequest[] = [
    { id: 'req-1', type: 'gate_pass', status: 'approved', title: 'Gate pass · Medical', detail: `Today ${hhmm(addMin(now, -10))} – ${hhmm(addMin(now, 50))}`,
      createdAt: addMin(now, -25).toISOString(), passId: 'pass-1', privateNote: 'Dentist appointment, Kompally.', student: brief, hasAttachment: false,
      steps: steps(['Asked', STUDENT.name, 'done', addMin(now, -25)], ['Mentor', MENTOR, 'done', addMin(now, -10)]) },
    { id: 'req-2', type: 'certificate', status: 'ready', title: 'Bonafide certificate', detail: 'For a bank account',
      createdAt: addDays(now, -3).toISOString(), passId: null, privateNote: null, student: brief, hasAttachment: false,
      steps: steps(['Requested', STUDENT.name, 'done', addDays(now, -3)], ['Office review', 'Administration', 'done', addDays(now, -2)],
        ['Ready', null, 'done', addDays(now, -1)], ['Collect', 'Admin office', 'current', null]) },
    { id: 'req-3', type: 'leave', status: 'closed', title: 'Leave · 2 days', detail: 'Family function',
      createdAt: addDays(now, -24).toISOString(), passId: null, privateNote: null, student: brief, hasAttachment: true,
      steps: steps(['Asked', STUDENT.name, 'done', addDays(now, -24)], ['Mentor', MENTOR, 'done', addDays(now, -24)], ['HOD', DEMO_PEOPLE.hod.name, 'done', addDays(now, -23)]) },
  ];
  // Requests from other students, waiting for the mentor.
  const others: CampusRequest[] = [0, 1].map((i) => {
    const s: StudentBrief = { id: `stu-${i}`, name: `${FIRST[i + 3]} ${LAST[i]}`, roll: `DM25EC04${20 + i}`, section: 'ECE-A', attendance: [78.4, 91.0][i]!, passesThisMonth: i };
    return { id: `req-o${i}`, type: i ? 'on_duty' as const : 'gate_pass' as const, status: 'waiting' as const,
      title: i ? 'On duty · Paper presentation' : 'Gate pass · Family', detail: i ? 'Tomorrow, full day · JNTU Hyderabad' : `Today ${hhmm(addMin(now, 15))} – ${hhmm(addMin(now, 135))}`,
      createdAt: addMin(now, -6 - i * 20).toISOString(), passId: null, privateNote: i ? null : 'My grandmother is unwell.', student: s, hasAttachment: !!i,
      steps: steps(['Asked', s.name, 'done', addMin(now, -6 - i * 20)], ['Mentor', MENTOR, 'current', null], ...(i ? [['HOD', DEMO_PEOPLE.hod.name, 'waiting', null] as [string, string, RouteStep['state'], null]] : [])) };
  });
  const circulars: Circular[] = [
    ['Mid-I examinations: timetable', 'Examination Branch', 'II B.Tech, all branches', 0, 'The Mid-I examinations begin next week. Papers run in two sessions, 10:00 to 11:30 and 14:00 to 15:30. Carry your ID card. Seating is published two days before the first paper.', true],
    ['Wi-Fi maintenance in Block B this evening', 'Administration', 'Everyone', 0, 'Wi-Fi in Block B will be off from 18:00 to 20:00 for maintenance.', false],
    ['Reminder: second fee instalment due', 'Accounts', 'II B.Tech', 1, 'The second instalment is due by the end of this month. Pay at the accounts office or in the app when online payment opens.', false],
    ['Internal hackathon round: register your team', 'T&P Cell', 'All students', 2, 'Teams of up to four. Register by Friday. The best three teams go to the regional round.', false],
    ['Library hours during examinations', 'Library', 'Everyone', 4, 'The library stays open until 20:00 on examination days.', false],
  ].map(([title, from, audience, ago, body, must], i) => ({
    id: `c-${i + 1}`, title: title as string, from: from as string, audience: audience as string, at: addDays(now, -(ago as number)).toISOString(),
    body: body as string, mustAcknowledge: must as boolean, read: i > 2, attachments: i === 0 ? [{ name: 'Mid-I timetable.pdf', url: '#' }] : [], receipts: null,
  }));
  const ev = (d: number, title: string, category: CalendarEvent['category'], time: string | null, place: string | null, seatsLeft: number | null = null): CalendarEvent =>
    ({ id: `e-${title}`, title, date: isoDate(addDays(now, d)), time, place, category, seatsLeft });
  const calendar = [ev(1, 'Resume clinic', 'event', '14:30', 'T&P Cell', 3), ev(3, 'Circuit sprint: hardware hackathon', 'event', '09:30', 'Seminar hall'),
    ev(6, 'Mid-I examinations begin', 'exam', '10:00', null), ev(9, 'Fee instalment due', 'deadline', null, null), ev(14, 'Founders’ day', 'holiday', null, null)];
  const notifications: AppNotification[] = [
    { id: 'n-1', title: 'Gate pass approved', body: `${MENTOR} approved your gate pass.`, at: addMin(now, -10).toISOString(), read: false, link: '/pass/pass-1' },
    { id: 'n-2', title: 'Certificate ready', body: 'Your bonafide certificate is ready to collect.', at: addDays(now, -1).toISOString(), read: false, link: '/request/req-2' },
    { id: 'n-3', title: 'New circular', body: 'Mid-I examinations: timetable', at: addDays(now, 0).toISOString(), read: true, link: '/notice/c-1' },
  ];
  const exams: ExamSchedule = { name: 'Mid-I examinations', papers: ['SS', 'DLD', 'EDC', 'PS', 'NA'].map((c, i) => ({
    code: c, name: SUBJECTS[c]![0], date: isoDate(addDays(now, 6 + i)), session: 'FN', time: '10:00 – 11:30', room: i < 2 ? 'E-301' : null, seat: i < 2 ? `B-${14 + i}` : null })) };
  const fees: FeeItem[] = [
    { id: 'f-1', name: 'Tuition, first instalment', amount: 45000, due: isoDate(addDays(now, -60)), paid: true, paidOn: isoDate(addDays(now, -70)) },
    { id: 'f-2', name: 'Tuition, second instalment', amount: 45000, due: isoDate(addDays(now, 9)), paid: false, paidOn: null },
    { id: 'f-3', name: 'Transport', amount: 12000, due: isoDate(addDays(now, 9)), paid: false, paidOn: null },
  ];
  return { requests: [...requests, ...others], passes: [livePass], circulars, calendar, notifications, exams, fees, scans: [] as ScanEvent[], marked: new Set<string>() };
}

// ---- Staff Today (fictional figures) --------------------------------------------------------

const ECE_PULSE: Pulse = { scope: 'ECE', percent: 79.1, threshold: 75, belowThreshold: 75, students: 238, groups: [
  { name: 'II B.Tech · Section A', students: 62, percent: 79.6, belowThreshold: 19 },
  { name: 'II B.Tech · Section B', students: 60, percent: 79.3, belowThreshold: 17 },
  { name: 'II B.Tech · Section C', students: 59, percent: 78.1, belowThreshold: 21 },
  { name: 'IV B.Tech · Section A', students: 57, percent: 79.5, belowThreshold: 18 },
] };
const INSTITUTE_PULSE: Pulse = { scope: 'Institute', percent: 78.8, threshold: 75, belowThreshold: 136, students: 417, groups: [
  { name: 'Electronics and Communication Engineering', students: 238, percent: 79.1, belowThreshold: 75 },
  { name: 'Computer Science and Engineering (Data Science)', students: 179, percent: 78.5, belowThreshold: 61 },
] };

function papersAhead(now: Date): PaperAhead[] {
  const p = (d: number, code: string, name: string, department: string, out: boolean): PaperAhead => ({
    code, name, exam: 'Mid-I examinations', date: isoDate(addDays(now, d)), session: 'FN', department, seated: out ? (department === 'ECE' ? 181 : 179) : 0, seatingOut: out });
  return [p(6, 'DS', 'Data Structures', 'CSE (DS)', true), p(6, 'SS', 'Signals and Systems', 'ECE', true), p(7, 'DM', 'Discrete Mathematics', 'CSE (DS)', true),
    p(7, 'EDC', 'Electronic Devices and Circuits', 'ECE', true), p(8, 'DBMS', 'Database Management Systems', 'CSE (DS)', true), p(8, 'NA', 'Network Analysis', 'ECE', true),
    p(10, 'CO', 'Computer Organisation', 'CSE (DS)', false), p(10, 'DLD', 'Digital Logic Design', 'ECE', false)];
}

function libraryDesk(now: Date): LibraryDesk {
  const at = (m: number) => addMin(now, -m).toISOString();
  const due = (d: number) => isoDate(addDays(now, -d));
  return {
    inside: 4, entriesToday: 8, overdue: 14,
    dueToday: [
      { copy: 'LIB-00171', title: 'Engineering Mathematics: Course Notes, Vol. 1', borrower: STUDENT.name, roll: STUDENT.roll },
      { copy: 'LIB-00192', title: 'Engineering Physics: Practice Book', borrower: 'Mounika Rao', roll: 'DM25CD0467' },
      { copy: 'LIB-00132', title: 'Embedded Systems: Course Notes, Vol. 1', borrower: 'Pooja Chary', roll: 'DM25CD0370' },
    ],
    overdueLoans: [
      { copy: 'LIB-00088', title: 'Discrete Mathematics: Course Notes, Vol. 2', borrower: 'Spandana Goud', roll: 'DM25EC0580', due: due(6), daysLate: 6 },
      { copy: 'LIB-00104', title: 'Basic Electrical Engineering: Workbook', borrower: 'Arjun Yadav', roll: 'DM25EC0506', due: due(6), daysLate: 6 },
      { copy: 'LIB-00117', title: 'EDC Lab: Viva Questions', borrower: 'Rahul Yadav', roll: 'DM25EC0526', due: due(6), daysLate: 6 },
      { copy: 'LIB-00063', title: 'Electronic Devices and Circuits: Course Notes, Vol. 1', borrower: 'Meghana', roll: 'DM23EC0419', due: due(5), daysLate: 5 },
    ],
    reservations: [
      { title: 'Signals and Systems: Course Notes, Vol. 1', borrower: 'Spandana Varma', placedAt: addDays(now, -2).toISOString(), ready: false },
      { title: 'Network Analysis: Problem Book', borrower: 'Keerthi Raju', placedAt: addDays(now, -1).toISOString(), ready: true },
    ],
    latest: [
      { direction: 'entry', name: 'Ramya Goud', roll: 'DM25CD0366', at: at(4) }, { direction: 'exit', name: 'Keerthi Raju', roll: 'DM25CD0460', at: at(7) },
      { direction: 'exit', name: 'Sathvik Goud', roll: 'DM25EC0480', at: at(18) }, { direction: 'entry', name: 'Mounika Raju', roll: 'DM25EC0531', at: at(35) },
    ],
  };
}

export function createDemoClient(): CampusApi {
  let role: Role | null = null;
  const s = initialState();
  const passState = (p: Pass): Pass => (p.state === 'live' && p.validTo && new Date(p.validTo) < new Date() ? { ...p, state: 'expired' } : p);
  const sign = (p: Pass) => `demo.${btoa(JSON.stringify({ v: 1, pass: p.id, roll: p.student.roll, code: p.code, to: p.validTo }))}`;
  for (const p of s.passes) p.token = sign(p);
  const mine = () => s.requests.filter((r) => r.student?.id === STUDENT.id);
  const find = (id: string) => s.requests.find((r) => r.id === id) ?? null;
  const notify = (title: string, body: string, link: string | null) =>
    s.notifications.unshift({ id: newId('n'), title, body, at: new Date().toISOString(), read: false, link });

  const ask = (r: Omit<CampusRequest, 'id' | 'createdAt' | 'passId' | 'student' | 'status'>) => {
    const req: CampusRequest = { ...r, id: newId('req'), status: 'waiting', createdAt: new Date().toISOString(), passId: null,
      student: { id: STUDENT.id, name: STUDENT.name, roll: STUDENT.roll, section: STUDENT.section, attendance: 85.2, passesThisMonth: 1 } };
    s.requests.unshift(req);
    return wait(req, 400);
  };

  return {
    login: (_kind, login) => {
      const found = (Object.keys(DEMO_PEOPLE) as Role[]).find((r) => DEMO_PEOPLE[r].login === login.toUpperCase() || r === login.toLowerCase());
      if (!found) return fail('Pick one of the demo people');
      role = found;
      return wait({ token: `demo-${found}`, role: found, roles: [...ROLES], name: DEMO_PEOPLE[found].name });
    },
    logout: () => { role = null; return wait({}); },
    switchRole: (r) => { role = r; return wait({ role: r }); },
    me: () => {
      if (!role) return Promise.reject(Object.assign(new Error('Sign in first'), { status: 401 }));
      const p = DEMO_PEOPLE[role];
      const student = role === 'student';
      return wait({ name: p.name, role, roles: [...ROLES], roll_no: student ? STUDENT.roll : null, employee_id: student || role === 'parent' ? null : p.login,
        department: p.dept, section: student ? STUDENT.section : null });
    },
    timetable: (date) => wait({ date, periods: periodsFor(new Date(`${date}T12:00:00`), role === 'faculty' || role === 'hod' ? MENTOR : undefined) }),
    idCard: () => wait({ id: STUDENT.id, name: STUDENT.name, roll_no: STUDENT.roll, department: 'ECE', section: STUDENT.section, validOn: isoDate(new Date()),
      token: `demo.${btoa(JSON.stringify({ v: 1, kind: 'id', roll: STUDENT.roll, on: isoDate(new Date()) }))}`, publicKey: '' }),
    settings: () => wait([
      { key: 'attendance_threshold', label: 'Attendance threshold (%)', kind: 'number', value: 75 },
      { key: 'half_day_rule', label: 'Half-day rule', kind: 'text', value: null },
      { key: 'monthly_pass_limit', label: 'Gate passes per month', kind: 'number', value: 4 },
      { key: 'gate_pass_approvers', label: 'Who approves a gate pass', kind: 'text', value: 'Mentor' },
    ]),

    attendance: () => wait(attendanceHistory()),
    roster: (periodId, date) => {
      const p = periodsFor(new Date(`${date}T12:00:00`)).find((x) => x.id === periodId);
      return wait({ periodId, date, subject: p?.subject ?? 'Class', section: STUDENT.section, start: p?.start ?? '', saved: s.marked.has(`${periodId}|${date}`),
        students: [{ id: STUDENT.id, roll: STUDENT.roll, name: STUDENT.name, onHold: false, mark: null },
          ...Array.from({ length: 23 }, (_, i) => ({ id: `stu-r${i}`, roll: `DM25EC04${pad(i + 13)}`, name: `${FIRST[i % 20]} ${LAST[i % 10]}`, onHold: i === 7, mark: null }))]
          .sort((a, b) => a.roll.localeCompare(b.roll)) });
    },
    saveAttendance: (input) => { s.marked.add(`${input.periodId}|${input.date}`); return wait({ saved: input.marks.length }, 500); },
    departmentAttendance: () => wait({ scope: 'ECE', percent: 84.1, belowThreshold: 23, sections: [{ name: 'A', percent: 86.3 }, { name: 'B', percent: 83.0 }, { name: 'C', percent: 81.2 }] }),

    askRules: () => wait({ mentor: MENTOR, passesUsed: mine().filter((r) => r.type === 'gate_pass' && r.status !== 'cancelled').length, passLimit: 4, onHold: false, holdReason: null }),
    requests: () => wait(mine()),
    request: (id) => (find(id) ? wait(find(id)!) : fail('No such request')),
    askGatePass: (input) => {
      const [mins, label] = DURATION[input.duration];
      const from = new Date();
      return ask({ type: 'gate_pass', title: `Gate pass · ${cap(input.reason)}`, detail: mins ? `Today ${hhmm(from)} – ${hhmm(addMin(from, mins))}` : `From ${hhmm(from)} · ${label}`,
        privateNote: input.note?.trim() || null, hasAttachment: false,
        steps: steps(['Asked', STUDENT.name, 'done', from], ['Mentor', MENTOR, 'current', null]) });
    },
    askLeave: (input) => ask({ type: input.kind, title: input.kind === 'leave' ? 'Leave' : 'On duty', detail: `${input.from} to ${input.to} · ${input.reason}`,
      privateNote: null, hasAttachment: !!input.photo,
      steps: steps(['Asked', STUDENT.name, 'done', new Date()], ['Mentor', MENTOR, 'current', null], ['HOD', DEMO_PEOPLE.hod.name, 'waiting', null]) }),
    askCertificate: (input) => ask({ type: 'certificate', title: `${cap(input.kind)} certificate`, detail: input.purpose, privateNote: null, hasAttachment: false,
      steps: steps(['Requested', STUDENT.name, 'done', new Date()], ['Office review', 'Administration', 'current', null], ['Ready', null, 'waiting', null], ['Collect', 'Admin office', 'waiting', null]) }),
    cancelRequest: (id) => {
      const r = find(id);
      if (!r || r.status !== 'waiting') return fail('Only a request that is still waiting can be cancelled');
      r.status = 'cancelled';
      r.steps = r.steps.map((st) => (st.state === 'current' || st.state === 'waiting' ? { ...st, state: 'skipped' } : st));
      return wait(r);
    },
    approvals: () => wait(s.requests.filter((r) => r.status === 'waiting' && r.steps.some((st) => st.state === 'current' && st.who === MENTOR))),
    decide: (id, decision, note) => {
      const r = find(id);
      if (!r || r.status !== 'waiting') return fail('This request was already decided or cancelled');
      const now = new Date();
      const i = r.steps.findIndex((st) => st.state === 'current');
      r.steps[i] = { ...r.steps[i]!, state: decision === 'approve' ? 'done' : 'declined', at: now.toISOString(), note: note?.trim() || null };
      const next = r.steps[i + 1];
      if (decision === 'decline') r.status = 'declined';
      else if (next) next.state = 'current';
      else r.status = 'approved';
      if (r.type === 'gate_pass' && r.status === 'approved' && r.student?.id === STUDENT.id) {
        const mins = /– (\d\d:\d\d)/.exec(r.detail)?.[1];
        const to = mins ? new Date(`${isoDate(now)}T${mins}:00`) : null;
        const pass: Pass = { id: newId('pass'), code: code4(), student: { name: STUDENT.name, roll: STUDENT.roll, programme: STUDENT.programme, section: 'Section A' },
          validFrom: now.toISOString(), validTo: to?.toISOString() ?? null, state: 'live', outAt: null, inAt: null, approvedBy: MENTOR, approvedAt: now.toISOString(), token: '' };
        pass.token = sign(pass);
        s.passes.push(pass);
        r.passId = pass.id;
      }
      if (r.student?.id === STUDENT.id) notify(r.status === 'declined' ? `${r.title.split(' · ')[0]} declined` : `${r.title.split(' · ')[0]} approved`,
        `${MENTOR} ${r.status === 'declined' ? 'declined' : 'approved'} your request.`, r.passId ? `/pass/${r.passId}` : `/request/${r.id}`);
      return wait(r, 300);
    },

    pass: (id) => { const p = s.passes.find((x) => x.id === id); return p ? wait(passState(p)) : fail('No such pass'); },
    gateKeys: () => wait([{ keyId: 'demo', publicKey: '', validTo: null }]),
    syncScans: (events) => {
      for (const e of events) {
        if (s.scans.some((x) => x.id === e.id)) continue;
        s.scans.unshift({ ...e, synced: true });
        const p = s.passes.find((x) => x.id === e.passId);
        if (p && e.verdict === 'valid') {
          if (e.direction === 'out') { p.state = 'out'; p.outAt = e.at; } else { p.state = 'returned'; p.inAt = e.at; }
        }
      }
      return wait({ accepted: events.map((e) => e.id), conflicts: [] });
    },
    gateLog: () => {
      const today = isoDate(new Date());
      return wait({
        outNow: s.passes.filter((p) => p.state === 'out').map((p) => s.scans.find((e) => e.passId === p.id && e.direction === 'out')!).filter(Boolean),
        today: s.scans.filter((e) => e.at.startsWith(today)),
      });
    },

    circulars: () => wait(s.circulars),
    circular: (id) => { const c = s.circulars.find((x) => x.id === id); return c ? wait({ ...c, receipts: role === 'student' || role === 'parent' ? null : { read: 212, notRead: 58 } }) : fail('No such circular'); },
    acknowledge: (id) => { const c = s.circulars.find((x) => x.id === id); if (c) c.read = true; return wait({}); },
    calendar: () => wait(s.calendar),
    notifications: () => wait(s.notifications),
    markNotificationsRead: () => { s.notifications.forEach((n) => (n.read = true)); return wait({}); },

    exams: () => wait(s.exams),
    fees: () => wait(s.fees),
    thought: () => wait({ text: 'Small, steady work beats a last-minute rush.', by: 'Principal’s office' }),
    hold: () => wait(null),
    wards: () => wait([{ id: STUDENT.id, name: STUDENT.name, roll: STUDENT.roll, section: STUDENT.section }]),

    pulse: () => (role === 'hod' ? wait(ECE_PULSE) : role === 'principal' || role === 'chairman' ? wait(INSTITUTE_PULSE) : fail('Only the HOD, Principal and Chairman see this')),
    examsAhead: () => { const all = papersAhead(new Date()); return wait(role === 'hod' ? all.filter((x) => x.department === 'ECE') : all); },
    certificateQueue: () => {
      const open = s.requests.filter((r) => r.type === 'certificate' && (r.status === 'waiting' || r.status === 'ready'));
      const items = [
        ...open.map((r) => ({ id: r.id, student: STUDENT.name, roll: STUDENT.roll, programme: 'II B.Tech · ECE · Section A', kind: r.title.replace(/ certificate$/i, '').toLowerCase(),
          status: (r.status === 'ready' ? 'ready' : 'new') as 'ready' | 'new', requestedAt: r.createdAt })),
        { id: 'cert-nd-1', student: 'Meghana', roll: 'DM23EC0419', programme: 'IV B.Tech · ECE · Section A', kind: 'no-dues', status: 'in_review' as const, requestedAt: addDays(new Date(), -14).toISOString() },
      ];
      return wait({ new: items.filter((i) => i.status === 'new').length, inReview: items.filter((i) => i.status === 'in_review').length,
        ready: items.filter((i) => i.status === 'ready').length, items: items.slice(0, 6) });
    },
    libraryDesk: () => wait(libraryDesk(new Date())),
  };
}
