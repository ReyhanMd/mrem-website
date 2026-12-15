/**
 * The contract between the app (UI track) and the server (backend track).
 *
 * Every call the app makes is listed in CampusApi with its HTTP route. The demo client
 * (demo.ts) answers from fake data; the HTTP client (http.ts) calls the server. A screen
 * works in demo mode as soon as the UI track builds it, and in live mode as soon as the
 * backend track serves the route.
 *
 * Change this file only in a pull request that changes nothing else, and tell the other track.
 * Times are ISO 8601 strings; dates are YYYY-MM-DD; clock times are HH:MM (24-hour).
 */
import type { Period, Role, Setting } from '@mren/core';

export type { Period, Role, Setting };

// ---- Built (Sprints 1 and 2) --------------------------------------------------------------

export interface Session { token: string; role: Role; roles: Role[]; name: string }
export interface Me { name: string; role: Role; roles: Role[]; roll_no: string | null; employee_id: string | null; department: string | null; section: string | null }
export interface IdCard { id: string; name: string; roll_no: string; department: string; section: string | null; validOn: string; token: string; publicKey: string }

// ---- Attendance (Sprint 3, marking Sprint 9) -----------------------------------------------

export type Mark = 'present' | 'absent' | 'late' | 'on_duty' | 'cancelled';
export interface SubjectAttendance {
  code: string; name: string; teacher: string;
  attended: number; held: number; percent: number;
  /** Latest classes, oldest first. */
  recent: { date: string; mark: Mark }[];
}
export interface AttendanceSummary {
  /** null before any class is held. On duty counts as attended; cancelled is not held. */
  percent: number | null; attended: number; held: number;
  /** null until MREM confirms the threshold. */
  threshold: number | null;
  /** Classes that can still be missed while staying at or above threshold; null if threshold unset. */
  canMiss: number | null;
  lastMarked: { at: string; by: string; subject: string } | null;
  /** Weakest first. */
  subjects: SubjectAttendance[];
}
export interface RosterStudent { id: string; roll: string; name: string; onHold: boolean; mark: Mark | null }
export interface Roster { periodId: string; date: string; subject: string; section: string; start: string; saved: boolean; students: RosterStudent[] }
export interface RosterInput { periodId: string; date: string; marks: { studentId: string; mark: Exclude<Mark, 'cancelled'> }[]; reason?: string }

// ---- Requests: one engine, many types (Sprint 4) -------------------------------------------

export type RequestType = 'gate_pass' | 'leave' | 'on_duty' | 'certificate' | 'appointment';
export type RequestStatus = 'waiting' | 'approved' | 'declined' | 'cancelled' | 'ready' | 'closed';
export interface RouteStep {
  label: string;          // "Mentor", "HOD", "Office review"
  who: string | null;     // "Prof. N. Kavitha"
  state: 'done' | 'current' | 'waiting' | 'declined' | 'skipped';
  at: string | null;
  note?: string | null;   // decision note, visible to the requester
}
export interface StudentBrief { id: string; name: string; roll: string; section: string; attendance: number | null; passesThisMonth: number }
export interface CampusRequest {
  id: string; type: RequestType; status: RequestStatus;
  title: string;          // "Gate pass · Family"
  detail: string;         // "Today 11:30 – 12:30"
  createdAt: string;
  steps: RouteStep[];
  /** Set once a gate pass is approved. */
  passId: string | null;
  /** Only the requester and the deciding mentor receive this. Never on the pass or at the gate. */
  privateNote: string | null;
  /** Only for approvers. */
  student: StudentBrief | null;
  hasAttachment: boolean;
}
export type GatePassDuration = '30m' | '1h' | '2h' | '3h' | 'not_returning';
export type GatePassReason = 'family' | 'medical' | 'official' | 'other';
export interface GatePassInput { duration: GatePassDuration; reason: GatePassReason; note?: string }
export interface LeaveInput { kind: 'leave' | 'on_duty'; from: string; to: string; reason: string; photo?: string | null }
export interface CertificateInput { kind: 'bonafide' | 'conduct' | 'transfer' | 'other'; purpose: string }
/** What stops a student from asking, so the form can say why before they fill it in. */
export interface AskRules { mentor: string | null; passesUsed: number; passLimit: number | null; onHold: boolean; holdReason: string | null }

// ---- Passes and the gate (Sprint 5) --------------------------------------------------------

export type PassState = 'live' | 'out' | 'returned' | 'expired' | 'revoked';
export interface Pass {
  id: string; code: string;              // four characters, shown to the guard
  student: { name: string; roll: string; programme: string; section: string };
  validFrom: string; validTo: string | null;   // null: not returning today
  state: PassState; outAt: string | null; inAt: string | null;
  approvedBy: string; approvedAt: string;
  /** Signed token for the QR: base64url(payload).base64url(Ed25519 signature). */
  token: string;
}
export type Verdict = 'valid' | 'not_valid' | 'expired' | 'already_out';
export interface ScanEvent {
  id: string;            // made on the guard phone; the server ignores repeats
  passId: string | null; code: string | null;
  student: string | null; roll: string | null;
  direction: 'out' | 'in';
  verdict: Verdict; at: string; synced: boolean;
}
export interface GateKey { keyId: string; publicKey: string; validTo: string | null }
export interface GateLog { outNow: ScanEvent[]; today: ScanEvent[] }

// ---- Notices, calendar, notifications (Sprint 6) -------------------------------------------

export interface Circular {
  id: string; title: string; from: string; audience: string; at: string;
  body: string; mustAcknowledge: boolean; read: boolean;
  attachments: { name: string; url: string }[];
  /** Only for the sender. */
  receipts: { read: number; notRead: number } | null;
}
export interface CalendarEvent { id: string; title: string; date: string; time: string | null; place: string | null; category: 'exam' | 'event' | 'holiday' | 'deadline'; seatsLeft: number | null }
export interface AppNotification { id: string; title: string; body: string; at: string; read: boolean; link: string | null }

// ---- Exams, fees, today extras (Sprints 7 to 11) -------------------------------------------

export interface ExamPaper { code: string; name: string; date: string; session: 'FN' | 'AN'; time: string; room: string | null; seat: string | null }
export interface ExamSchedule { name: string; papers: ExamPaper[] }
export interface FeeItem { id: string; name: string; amount: number; due: string; paid: boolean; paidOn: string | null }
export interface Thought { text: string; by: string }
export interface Hold { reason: string; since: string; by: string }

// ---- Staff dashboards ----------------------------------------------------------------------

export interface DeptAttendance { scope: string; percent: number | null; belowThreshold: number; sections: { name: string; percent: number | null }[] }

/** The figures at the top of an HOD's or the Principal's Today (audit 6.1, 7.1). Semester to date. */
export interface Pulse {
  scope: string;                 // "ECE" for an HOD, "Institute" for the Principal and Chairman
  percent: number | null;        // classes attended; null when nothing is marked yet
  threshold: number | null;      // from settings; null while MREM has not set it
  belowThreshold: number;
  students: number;
  /** Sections for an HOD, departments for the Principal. */
  groups: { name: string; students: number; percent: number | null; belowThreshold: number }[];
}
/** A paper on the exam plan, for the HOD, Principal and Examination Branch (6.1, 7.1, 10.1). */
export interface PaperAhead {
  code: string; name: string; exam: string;        // exam: "Mid-I examinations"
  date: string; session: 'FN' | 'AN'; department: string;
  seated: number; seatingOut: boolean;
}
/** The certificate queue on the office's Today (9.1). */
export interface CertificateQueue {
  new: number; inReview: number; ready: number;
  /** Up to six open requests, oldest first. */
  items: { id: string; student: string; roll: string; programme: string; kind: string; status: 'new' | 'in_review' | 'ready'; requestedAt: string }[];
}
/** The library desk today (11.1). A student is inside when their latest desk record today is an entry. */
export interface LibraryDesk {
  inside: number; entriesToday: number; overdue: number;
  dueToday: { copy: string; title: string; borrower: string; roll: string }[];
  overdueLoans: { copy: string; title: string; borrower: string; roll: string; due: string; daysLate: number }[];
  reservations: { title: string; borrower: string; placedAt: string; ready: boolean }[];
  latest: { direction: 'entry' | 'exit'; name: string; roll: string; at: string }[];
}

// ---- The calls -----------------------------------------------------------------------------

export interface CampusApi {
  // Built
  login(kind: string, login: string, password: string): Promise<Session>;  // POST /auth/login
  logout(): Promise<unknown>;                                                // POST /auth/logout
  switchRole(role: Role): Promise<unknown>;                                  // POST /auth/role
  me(): Promise<Me>;                                                         // GET  /me
  timetable(date: string): Promise<{ date: string; periods: Period[] }>;     // GET  /timetable?date=
  idCard(): Promise<IdCard>;                                                 // GET  /id-card
  settings(): Promise<Setting[]>;                                            // GET  /settings

  // Sprint 3 (read side), Sprint 9 (marking)
  attendance(studentId?: string): Promise<AttendanceSummary>;                // GET  /attendance?student=
  roster(periodId: string, date: string): Promise<Roster>;                   // GET  /roster?period=&date=
  saveAttendance(input: RosterInput): Promise<{ saved: number }>;           // POST /attendance/marks
  departmentAttendance(date: string): Promise<DeptAttendance>;               // GET  /attendance/department?date=

  // Sprint 4
  askRules(): Promise<AskRules>;                                             // GET  /requests/rules
  requests(): Promise<CampusRequest[]>;                                      // GET  /requests
  request(id: string): Promise<CampusRequest>;                               // GET  /requests/:id
  askGatePass(input: GatePassInput): Promise<CampusRequest>;                 // POST /requests/gate-pass
  askLeave(input: LeaveInput): Promise<CampusRequest>;                       // POST /requests/leave
  askCertificate(input: CertificateInput): Promise<CampusRequest>;           // POST /requests/certificate
  cancelRequest(id: string): Promise<CampusRequest>;                         // POST /requests/:id/cancel
  approvals(): Promise<CampusRequest[]>;                                     // GET  /approvals
  decide(id: string, decision: 'approve' | 'decline', note?: string): Promise<CampusRequest>; // POST /approvals/:id

  // Sprint 5
  pass(id: string): Promise<Pass>;                                           // GET  /passes/:id
  gateKeys(): Promise<GateKey[]>;                                            // GET  /gate/keys
  syncScans(events: ScanEvent[]): Promise<{ accepted: string[]; conflicts: string[] }>; // POST /gate/scans
  gateLog(): Promise<GateLog>;                                               // GET  /gate/log

  // Sprint 6
  circulars(): Promise<Circular[]>;                                          // GET  /notices
  circular(id: string): Promise<Circular>;                                   // GET  /notices/:id
  acknowledge(id: string): Promise<unknown>;                                 // POST /notices/:id/read
  calendar(month: string): Promise<CalendarEvent[]>;                         // GET  /calendar?month=YYYY-MM
  notifications(): Promise<AppNotification[]>;                               // GET  /notifications
  markNotificationsRead(): Promise<unknown>;                                 // POST /notifications/read

  // Later sprints
  exams(): Promise<ExamSchedule | null>;                                     // GET  /exams/mine
  fees(studentId?: string): Promise<FeeItem[]>;                              // GET  /fees?student=
  thought(): Promise<Thought | null>;                                        // GET  /thought
  hold(studentId?: string): Promise<Hold | null>;                            // GET  /holds/mine?student=
  wards(): Promise<{ id: string; name: string; roll: string; section: string }[]>; // GET /wards

  // Staff Today (Track A items A4, A5)
  pulse(): Promise<Pulse>;                                                   // GET  /dashboard/pulse
  examsAhead(): Promise<PaperAhead[]>;                                       // GET  /exams/ahead
  certificateQueue(): Promise<CertificateQueue>;                             // GET  /certificates/queue
  libraryDesk(): Promise<LibraryDesk>;                                       // GET  /library/desk
}

// ---- Served by the backend, no screen yet ---------------------------------------------------
//
// Kept apart from CampusApi so the demo client does not need them. When a screen is built for one,
// move it up into CampusApi and give demo.ts sample data.

/** One student's record. contact and guardians are empty for anyone but the student, parent, mentor and office. */
export interface StudentRow { id: string; name: string; roll: string; programme: string; section: string | null }
export interface StudentDetail extends StudentRow {
  department: string | null; mentor: string | null;
  admissionNo: string | null; batch: number | null; semester: number | null; dateOfBirth: string | null; bloodGroup: string | null;
  residence: 'day_scholar' | 'hostel' | null; hostelRoom: string | null; busRoute: string | null; status: string | null;
  contact: { phone: string | null; email: string | null; address: string | null } | null;
  guardians: { name: string; relation: string; phone: string | null; email: string | null; primary: boolean }[];
}
/** Only the fields sent are changed. null clears one. guardians, when sent, replaces the list. */
export type StudentEdit = Partial<Pick<StudentDetail,
  'admissionNo' | 'batch' | 'semester' | 'dateOfBirth' | 'bloodGroup' | 'residence' | 'hostelRoom' | 'busRoute' | 'guardians'>
  & { phone: string | null; email: string | null; address: string | null }>;

export interface ClassChange { periodId: string; date: string; change: 'substitute' | 'cancelled' | 'scheduled'; substituteId?: string }

export type HoldCover = 'exams' | 'labs' | 'gate_pass';
/** Below the attendance threshold, on hold, or both. Weakest attendance first. */
export interface Defaulter extends StudentRow {
  percent: number | null;
  hold: { id: string; covers: HoldCover[]; reason: string; since: string; by: string } | null;
}

export type AlertPlace = 'classroom' | 'labs' | 'library' | 'canteen' | 'hostel' | 'college_bus' | 'grounds_parking' | 'elsewhere';
export type AlertAction = 'on_the_way' | 'safe' | 'resolved';
export interface SafetyAlert {
  id: string; ref: string; place: AlertPlace; detail: string | null;
  state: 'open' | 'on_the_way' | 'safe' | 'resolved'; raisedAt: string; mine: boolean;
  student: { name: string; roll: string; section: string | null };
  steps: { kind: 'raised' | AlertAction; who: string; at: string; note: string | null }[];
}
export interface Squad { onDuty: number; members: { name: string; onDuty: boolean }[]; me: { onDuty: boolean } | null }

export type ComplaintStatus = 'received' | 'inquiry' | 'action_taken' | 'closed';
export interface ComplaintInput { what: string; happenedOn?: string; place?: string; who?: string; witnesses?: string; anonymous: boolean }
export interface Complaint {
  id: string; ref: string; status: ComplaintStatus; what: string; happenedOn: string | null; place: string | null;
  who: string | null; witnesses: string | null; createdAt: string; mine: boolean;
  anonymous: boolean; writer: string | null;         // null when anonymous
  /** internal: the committee's own record, never sent to the writer. */
  steps: { status: ComplaintStatus; at: string; note: string | null; who: string | null; internal: boolean }[];
}

export type GrievanceCategory = 'academics' | 'facilities' | 'hostel_transport' | 'fees' | 'harassment_safety' | 'other';
export interface GrievanceInput { to: 'principal' | 'chairman'; category: GrievanceCategory; subject: string; body: string }
/** take_up and answer: the person it is written to. settle and reopen (once): the writer. */
export type GrievanceAction = 'take_up' | 'answer' | 'settle' | 'reopen';
export interface Grievance {
  id: string; ref: string; to: 'principal' | 'chairman'; category: GrievanceCategory; subject: string; body: string;
  status: 'received' | 'in_review' | 'answered' | 'closed'; reopened: boolean; createdAt: string; mine: boolean; writer: string;
  steps: { kind: 'received' | 'in_review' | 'answered' | 'closed' | 'reopened'; who: string; at: string; note: string | null }[];
}

/** Leave out every "to" field to reach everyone. An HOD can only write to their own department. The server fills in who it is from. */
export interface CircularInput {
  title: string; body: string; category?: 'exams' | 'academic' | 'events' | 'general';
  urgent?: boolean; mustAcknowledge?: boolean;
  toRoles?: Role[]; toDepartment?: string; toYear?: number; toSection?: string;
}

export interface MoreApi {
  students(search?: string): Promise<StudentRow[]>;                          // GET  /students?q=   (up to 50)
  student(id: string): Promise<StudentDetail>;                               // GET  /students/:id  ("me" for yourself)
  editStudent(id: string, input: StudentEdit): Promise<StudentDetail>;       // PUT  /students/:id  (office)

  freeTeachers(periodId: string, date: string): Promise<{ id: string; name: string }[]>; // GET /timetable/free?period=&date=
  changeClass(input: ClassChange): Promise<unknown>;                         // POST /timetable/changes

  defaulters(): Promise<Defaulter[]>;                                        // GET  /holds
  placeHold(studentId: string, covers: HoldCover[], reason: string): Promise<unknown>; // POST /holds
  liftHold(holdId: string, reason: string): Promise<unknown>;                // POST /holds/:id/lift

  certificateStep(requestId: string, action: 'take_up' | 'collected'): Promise<unknown>; // POST /certificates/:id
  sendCircular(input: CircularInput): Promise<Circular>;                     // POST /notices

  squad(): Promise<Squad>;                                                   // GET  /care/squad
  setOnDuty(onDuty: boolean): Promise<Squad>;                                // POST /care/squad
  raiseAlert(place: AlertPlace, detail?: string): Promise<SafetyAlert>;      // POST /care/alerts
  alerts(): Promise<SafetyAlert[]>;                                          // GET  /care/alerts   (open ones first)
  alert(id: string): Promise<SafetyAlert>;                                   // GET  /care/alerts/:id
  answerAlert(id: string, action: AlertAction, note?: string): Promise<SafetyAlert>; // POST /care/alerts/:id

  fileComplaint(input: ComplaintInput): Promise<Complaint>;                  // POST /care/complaints
  complaints(): Promise<Complaint[]>;                                        // GET  /care/complaints
  updateComplaint(id: string, status: Exclude<ComplaintStatus, 'received'>, note: string, internal?: boolean): Promise<Complaint>; // POST /care/complaints/:id

  writeGrievance(input: GrievanceInput): Promise<Grievance>;                 // POST /care/grievances
  grievances(): Promise<Grievance[]>;                                        // GET  /care/grievances
  moveGrievance(id: string, action: GrievanceAction, note?: string): Promise<Grievance>; // POST /care/grievances/:id
}
