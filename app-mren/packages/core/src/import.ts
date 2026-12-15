export const IMPORT_KINDS = ['students','staff','timetable'] as const;
export type ImportKind = (typeof IMPORT_KINDS)[number];

export const COLUMNS: Record<ImportKind, { required: string[]; optional: string[] }> = {
  students: { required: ['roll_no','name','department','section'], optional: ['mentor_id'] },
  staff: { required: ['employee_id','name','department','role'], optional: [] },
  timetable: { required: ['section','weekday','start','end','subject_code','subject_name','employee_id'], optional: ['room'] },
};

// Dropped before anything is validated, staged or stored (F-11).
const FORBIDDEN = /caste|religion|aadha?ar|income|category/i;
export const STAFF_ROLES = ['faculty','hod','principal','chairman','admin','exam','library','tnp','guard'];
export const WEEKDAYS = ['mon','tue','wed','thu','fri','sat'];

export interface RowError { row: number; column: string; message: string }
export interface ParsedImport { rows: Record<string, string>[]; errors: RowError[]; droppedColumns: string[] }

const norm = (h: string) => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

export function parseImport(kind: ImportKind, table: string[][]): ParsedImport {
  const errors: RowError[] = [];
  const [header = [], ...body] = table;
  const names = header.map((h) => norm(String(h ?? '')));
  const droppedColumns = header.filter((h) => FORBIDDEN.test(String(h))).map(String);
  const known = [...COLUMNS[kind].required, ...COLUMNS[kind].optional];
  for (const col of COLUMNS[kind].required)
    if (!names.includes(col)) errors.push({ row: 1, column: col, message: `Missing column "${col}"` });
  if (errors.length) return { rows: [], errors, droppedColumns };
  if (!body.length) errors.push({ row: 1, column: '', message: 'The file has no rows' });

  const rows: Record<string, string>[] = [];
  const seen = new Map<string, number>();
  body.forEach((cells, i) => {
    const line = i + 2;
    const r: Record<string, string> = {};
    for (const col of known) r[col] = String(cells[names.indexOf(col)] ?? '').trim();
    const fail = (column: string, message: string) => errors.push({ row: line, column, message });
    for (const col of COLUMNS[kind].required) if (!r[col]) fail(col, 'Required');

    if (kind === 'students') r.roll_no = r.roll_no!.toUpperCase();
    if (r.employee_id) r.employee_id = r.employee_id.toUpperCase();
    if (r.mentor_id) r.mentor_id = r.mentor_id.toUpperCase();
    if (kind === 'staff') {
      r.role = r.role!.toLowerCase();
      if (r.role && !STAFF_ROLES.includes(r.role)) fail('role', `Unknown role "${r.role}"`);
    }
    if (kind === 'timetable') {
      r.weekday = r.weekday!.slice(0, 3).toLowerCase();
      if (r.weekday && !WEEKDAYS.includes(r.weekday)) fail('weekday', 'Use Mon to Sat');
      for (const col of ['start', 'end']) {
        const m = /^(\d{1,2}):(\d{2})(:00)?$/.exec(r[col]!);
        if (m && +m[1]! < 24 && +m[2]! < 60) r[col] = `${m[1]!.padStart(2, '0')}:${m[2]}`;
        else if (r[col]) fail(col, 'Use 24-hour time such as 09:30');
      }
      if (r.start && r.end && r.start >= r.end) fail('end', 'End must be after start');
    }
    const key = kind === 'students' ? r.roll_no! : kind === 'staff' ? r.employee_id! : `${r.section}|${r.weekday}|${r.start}`;
    if (seen.has(key)) fail(kind === 'timetable' ? 'start' : known[0]!, `Duplicate of row ${seen.get(key)}`);
    seen.set(key, line);
    rows.push(r);
  });
  return { rows, errors, droppedColumns };
}
