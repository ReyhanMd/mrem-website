# MREM Campus App: UI Flow Audit

**Purpose.** A map of the app's structure: which panel (screen) lives where, what features each panel holds, how panels are arranged and reached, and how work moves between roles. It says nothing about colour, type or look. It exists so that `DATA-FLOW.md` and `ARCHITECTURE.md` can be designed from the real shape of the product.

**Source.** `docs/reference/MREM-Campus-App-Audit-and-User-Manual.pdf` (pitch build, 5 Dec 2026). Section numbers like §3.6 refer to that PDF. Where this document adds a screen the PDF does not show (back office, settings), it is marked **[NEW]**.

**Status.** Draft v0.1, 9 December 2026. Next: `DATA-FLOW.md`, then `ARCHITECTURE.md`, then `UI-UX.md` (visual and interaction design).

---

## 1. How the app is put together

### 1.1 One app, role-shaped

There is one binary. After sign-in the role decides everything: which tab bar appears, which cards sit on Today, which workspaces open. There is no role picker in production; "View as" is demo-only (§2.4).

```
COLD START
  Launch film (§2.1)  ──►  Seal scene (§2.2)  ──►  Signed in already?
                                                     │ no                    │ yes
                                                     ▼                       ▼
                                               Sign in (§2.3)           Role home (first tab)
                                          [Student | Staff | Parent]
                                                     │
                                                     └──────────────►  Role home
```

Sign-in tabs: Student (roll number + password), Staff (employee ID + password), Parent (ward's roll number + code from the office). Staff covers Faculty, HOD, Principal, Chairman, Administration, Examination Branch, Library, Training and Placement and Guard.

### 1.2 Three layers of navigation

| Layer | What it is | Examples |
|---|---|---|
| **L1 Tab bar** | 3 to 5 permanent tabs per role. Always visible. | Student: Today · Classes · Requests · Notices · Me |
| **L2 Launchpad** | The first tab ("Today") is a launchpad: live cards plus doors to workspaces. Staff Today shows "the door to every workspace". Students get the same through **Campus life**. | Today → Mark attendance; Today → Letters to the Principal |
| **L3 Detail and flow screens** | Pushed on top of a tab or workspace. Forms, detail, confirmations. | A circular in full (§3.12); Live Pass (§3.7) |

Rule of thumb in the PDF: anything done many times a day is a **tab**; anything done weekly or rarely is a **workspace door on Today**; anything that is one task is a **pushed screen**.

### 1.3 Global elements on every role

| Element | Where | What it does | PDF |
|---|---|---|---|
| Bell (notification centre) | Top of Today | Full list of what happened: approvals, circulars, certificates ready. Badge for unread. | §3.14 |
| Notices tab | L1, every role except Guard | Circulars (with detail) and a Calendar. Same screens for all roles, filtered to the audience. | §3.11 to 3.13 |
| Me tab | L1, every role | Profile, settings, sign-out. Student also: ID card, documents, library books, fees entry, hall of fame, feedback. | §3.15, §5.13 |
| Settings | Me → Settings | Customise (themes, accent, text size, density), motion, Today layout (students), birthday switch | §15 |
| Thought of the day | Card on Today (students and staff) | One line scheduled by Principal or Administration | §7.7 |
| Birthday wish | Card on Today | Only to the person, switchable | §14.14 |
| Hold banner | Top of student and parent Today | Shown while a hold is on | §14.7 |
| DEMO badge | Top of every screen, demo only | Opens View as | §2.4 |

### 1.4 Tab bars per role

| Role | Tabs (left to right) | First tab |
|---|---|---|
| Student | Today · Classes · Requests · Notices · Me | Today |
| Parent | Today · Meetings · Fees · Notices · Me | Today |
| Faculty (mentor) | Today · Approvals · Meetings · Notices · Me | Today |
| HOD | Today · Meetings · Notices · Me | Today |
| Principal | Today · Meetings · Notices · Me | Today |
| Chairman | Today · Notices · Me | Today |
| Administration | Today · Notices · Me | Today |
| Examination Branch | Today · Notices · Me | Today |
| Library | Today · Circulation · Catalogue · Notices · Me | Today |
| Training and Placement | Today · Notices · Me | Today |
| Guard | Scan · Log · Me | Scan |

---

## 2. Panel maps by role

Notation: `Tab → Panel` is a screen; indented lines are features inside it. **R** = reads, **W** = writes (creates or changes), **N** = notifies. Pilot flag **[P0]** means needed for the one-department pilot (PRD §5).

### 2.1 Student (§3, the biggest role)

```
TODAY  [P0]                                              §3.1
├─ Greeting + date; bell (→ Notifications §3.14)
├─ Hold banner (if any) → "See why" → attendance behind it       §14.7
├─ Class now / next, timetable strip with minutes left
│     └─ Timetable · Subjects · Exam desk · All  (card links)
├─ Attendance card (overall %, "can miss N more", who marked last)
├─ Next exam card
├─ Four shortcuts (user-editable): e.g. Gate pass, Leave/OD …
├─ Campus life card → Campus life hub
├─ Requests in motion (hidden when empty)
├─ Notices preview; this week's events
├─ Thought of the day; birthday wish
└─ Introduce yourself (start of semester) → My introduction §3.20

CLASSES  [P0]
├─ Timetable   §3.2   day strip; NOW marker; "Substitute today"; cancelled; colour key
├─ Attendance  §3.3   overall; by subject weakest first; per-class strip (present/absent/OD/cancelled)
└─ Exams       §3.4   hall ticket: days to first paper; per paper date, session, time, room, seat

REQUESTS  [P0]                                           §3.5
├─ Counts: waiting · ready · closed
├─ "Ask for" tiles
│   ├─ Gate pass      §3.6   duration, reason, private note → route (mentor) → pass code
│   │     └─ Live Pass §3.7  full-screen signed pass for guard (offline)
│   ├─ Leave / OD     §3.8   leave, medical, on-duty; photo attachment
│   ├─ Certificate    §3.9   bonafide (and others) → office
│   └─ Appointment    §3.10  mentor / HOD / Principal slot booking
├─ Filters: All · Passes · Leave & OD · Certificates
├─ Moving requests with progress line (tap to open; Cancel)
└─ Earlier requests grouped by month with outcome

NOTICES  [P0]                                            §3.11 to 3.13
├─ Circulars: today / this week / earlier; unread state; → Circular in full (sender, audience, body, attachments, "I've read" where required)
└─ Calendar: month view of exams, technical, career, cultural, service events; event detail; registration

ME  [P0]                                                 §3.15
├─ Digital ID card (flips; QR; works offline; server-signed daily)
├─ Profile; documents; library books (issued/due)
├─ Fees and dues §3.16     R fees, receipts; pay (via gateway)
├─ Hall of Fame §3.17
├─ Teaching feedback §3.18 anonymous, 4 statements × 1–5 + comment, per subject
├─ My introduction §3.20 (stored on phone only)
├─ Grievances §14.1, 14.2
├─ Settings §15 (Customise, motion, Today layout, birthday)
└─ Sign out

CAMPUS LIFE (hub; from Today)                            §3.19
├─ Learning:   Class tests §3.21 · My exams §3.22 · Semester recap §3.23
├─ Clubs §3.24  browse; club page; openings; apply (answers); my applications
│     └─ Manage club §3.25 (only if appointed President)
│           new opening (≤6 questions, seats, window, eligible departments/years), draft/publish,
│           applicants oldest-first, accept/decline with note (final), edit club page, preview
├─ Opportunities §3.26  jobs, internships, trainings, tours; eligibility with reason; register
├─ Campus news §3.27   write (≤2,000 chars), preview, draft, send for review; published feed
├─ Talk of the day §3.28  mood + lines; private; share a day with mentor
├─ Certificates and clearance §3.29  fees, timing, collection; my requests; no-dues status
├─ My ratings §3.30   discipline/behaviour ratings from teachers, with who and when
├─ Grievances §14.1
├─ Get help now §14.4   anti-ragging alert; see who is coming; "I'm safe now"
├─ New in the library §14.8
└─ Magazine §14.12     monthly piece
```

**Student feature count:** 5 tabs, about 30 destinations. Pilot P0 covers Today, Classes (Timetable, Attendance), Requests (Gate pass, Live Pass, Leave/OD, Certificate), Notices, Me (ID card, Settings), Get help now.

### 2.2 Parent (§4)

```
TODAY  §4.1      one child's latest activity + attendance; child switcher if >1 ward; hold banner §14.7
 ├─ Consent requests  §4.5   answer when a child's registration needs consent
 ├─ Library alerts    §4.6   child's visits below requirement
 ├─ Training and Placement §4.7  child's registrations; pending consent
 └─ Certificates      §4.8   fees, collection, child's requests
MEETINGS  §4.2   book time with staff (same booking flow as §3.10), upcoming meetings
FEES      §4.3   what is owed and why, which receipt covers what, pay
NOTICES   circulars + calendar (same as student)
ME        §4.4   which children are linked, profile, settings
```

### 2.3 Faculty and mentors (§5)

```
TODAY  §5.1   what is waiting, how mentees are doing, workspace doors:
 ├─ Mark attendance      §5.4   periods today; per-period roster; A/L/OD; save; correction with reason
 ├─ Class tests          §5.5   new test (file / paste / blank); resolve flags; publish; grading of written answers
 ├─ Student ratings      §5.6   monthly 1–5 with reason; concerns
 ├─ Your evaluations     §5.7   how HOD/Principal rated the teacher (read)
 ├─ Follow-ups for you   §5.8   absences HOD asked this teacher to follow
 ├─ Shared reflections   §5.9   days mentees chose to share
 ├─ Faculty notices      §5.10  from Principal/HOD/Administration
 ├─ Library alerts       §5.11  mentees who missed a library window
 ├─ Your audits          §5.12  course files, lab registers, status
 ├─ Anti-ragging alerts  §14.5  (squad members only) 
 ├─ Grievances           §14.1  write (and §14.3 for handlers)
 └─ Library visits       §14.10
APPROVALS  §5.2  mentees' gate passes, leave/OD: student, reason, dates, attendance context; Approve / Decline + note; second step to HOD where set
MEETINGS   §5.3  who is coming, by day
NOTICES    circulars + calendar for staff
ME         §5.13 staff profile, settings, feedback results
```

### 2.4 Head of Department (§6)

```
TODAY  §6.1   department pulse: attendance, students below 75%, each section, what waits
 ├─ Attendance today        §6.2   present/absent/OD before & after lunch; by year, section
 ├─ Absent today + follow-ups §6.3  list with periods missed; assign follow-up to a teacher
 ├─ Class test results      §6.4   assigned/submitted/graded counts
 ├─ Faculty notices         §6.5   write to department faculty; who has read
 ├─ FDPs, papers, audits    §6.6   counts
 ├─ Examinations            §6.7   status by subject/branch; marks moderation (propose change)
 ├─ Best Student            §6.8   propose a student + citation
 ├─ Letters to the Principal §6.9  write, attach, follow status, edit if returned
 ├─ Clearance               §6.10  no-dues, per-office sign-off, blockers
 ├─ Library alerts          §6.11
 ├─ Student ratings         §6.12  same as faculty, own students only
 ├─ Insights                §6.13  rating averages by branch/year/rater
 ├─ Your evaluations        §6.14
 ├─ Incidents               §6.15  restricted; report incident involving faculty
 ├─ Defaulters and holds    §14.6  mark, hold exams/labs, lift with reason
 ├─ Anti-ragging alerts / Grievances / Library visits   §14.5, 14.1, 14.10
MEETINGS   §6.16   as §5.3
NOTICES    circulars + calendar
ME         §6.16   profile, feedback results, settings
```

### 2.5 Principal (§7)

```
TODAY  §7.1   college at a glance: attendance by department, decisions waiting
 ├─ Attendance today        §7.2   by department/year/section
 ├─ Absent today + follow-ups §7.3
 ├─ Letters                 §7.4   decide: approve / return with note / reject
 ├─ Best Student            §7.5   approve and publish to Hall of Fame
 ├─ Insights                §7.6   ratings and evaluations by branch/year/department/faculty
 ├─ Thought of the day      §7.7   schedule day by day
 ├─ Club Presidents         §7.8   list of appointments
 ├─ Exams, tests, FDPs, clearance, incidents, library alerts   §7.9   as HOD, across departments
 ├─ Defaulters and holds    §14.6
 ├─ Library stock (approve removals)  §14.9
 ├─ Anti-ragging alerts     §14.5
 └─ Grievances (written to Principal) §14.3
MEETINGS · NOTICES · ME   §7.10
```

### 2.6 Chairman (§8)

```
TODAY     §8.1   headline figures; door to Insights
 └─ Insights §8.2   ratings/evaluations by branch/year/department/faculty with 3-month trend
 └─ Grievances (written to Chairman) §14.3     └─ Feedback results §14.11
NOTICES   circulars + calendar
ME        §8.3   profile, settings
```

### 2.7 Administration (§9)

```
TODAY  §9.1  certificate queue counts: new / under review / ready to collect
 ├─ Certificate queue         issue, mark ready, collect (template + QR)
 ├─ Campus news to review     §9.3   publish / return with note / decline
 ├─ Thought of the day        §9.4   schedule
 ├─ Faculty notices           §9.5   send to all faculty or a department
 ├─ Best Student              §9.6   prepare one message per outside body
 ├─ No-dues clearance         §9.7   Accounts, Hostel, Transport: Clear or Block + remark
 ├─ Letters to the Principal  §9.8
 ├─ Club Presidents           §9.9   appoint
 ├─ Editor's desk             §14.13 magazine issue
 └─ Grievances                §14.1
NOTICES · ME   §9.2
```

### 2.8 Examination Branch (§10)

```
TODAY  §10.1  upcoming papers, seating published or not
 ├─ Examinations   §10.3  plan → draft → publish; revise (describe change) / cancel (reason);
 │                         seat candidates (room capacity); assign invigilators, squads;
 │                         exam attendance; mark conducted; enter results; moderation; declare
 ├─ No-dues clearance (final)       §10.4
 ├─ Certificate fees and timing     §10.5
 └─ Letters to the Principal        §10.6
NOTICES · ME   §10.2
```

### 2.9 Library (§11)

```
TODAY        §11.1  students inside now; due today; borrowers waiting
 ├─ Library windows       §11.5  set required-visit period; check desk records; correct missed entry
 ├─ No-dues clearance     §11.6
 ├─ Library stock         §14.9  propose removal of outdated copies
 ├─ New in the library    §14.8  announce arrivals
 └─ Letters to the Principal §11.7
CIRCULATION  §11.2  record visit (scan ID QR), loan, return (copy label)
CATALOGUE    §11.3  search title: author, shelf, copy count
NOTICES · ME §11.4
```

### 2.10 Training and Placement (§12)

```
TODAY  §12.1   recent circulars; doors:
 ├─ Training and Placement  §12.3  create opportunity (job/internship/training/tour); eligibility rules (dept, year, attendance, backlogs, CGPA); parent-consent flag; follow registrations
 ├─ No-dues clearance       §12.4
 └─ Letters to the Principal §12.5
NOTICES · ME   §12.2
```

### 2.11 Guard (§13)

```
SCAN  §13.1   camera on only while scanning; verdict at a glance (valid / invalid / expired); offline
LOG   §13.2   out now on a pass; today's scans newest first
ME    §13.3   profile, post (Main gate), settings, sign out
```

---

## 3. Reused screens (build once, role-filtered)

The PDF repeatedly says "works as §X". These are the shared building blocks, and the strongest hint for the component and data design.

| Shared screen | Used by | Differences by role |
|---|---|---|
| **Notices (circulars + calendar)** §3.11–3.13 | All roles except Guard | Audience filter; staff see staff circulars |
| **Notification centre** §3.14 | All | Per-role event types |
| **Me + Settings** §5.13, §15 | All | Student adds ID card, fees, hall of fame, feedback; staff adds feedback results |
| **Meetings / appointment slots** §3.10, §5.3, §4.2 | Student, parent (book); faculty, HOD, Principal (receive) | One slot model, two views |
| **Requests with route and progress** §3.5–3.10 | Student (create); mentor/HOD/office (decide); parent (follow) | One request engine, many types |
| **Letters to the Principal** §6.9 | HOD, Exam, Admin, Library, T&P (write); Principal (decide) | One letter model with versions |
| **No-dues clearance** §6.10 | Student (request); HOD, Accounts, Hostel, Transport, Library, T&P, Exam (sign off) | One request with per-unit decisions |
| **Faculty notices** §5.10, §6.5 | HOD, Principal, Admin (send); all teaching staff (read) | Sender sees read receipts |
| **Insights** §6.13, §7.6, §8.2 | HOD (own dept), Principal, Chairman (college) | Same figures, different scope |
| **Attendance today / absent today** §6.2–6.3, §7.2–7.3 | HOD (dept), Principal (college) | Scope only |
| **Defaulters and holds** §14.6 | HOD (dept), Principal | Scope; effect shown to student and parent |
| **Library alerts** §5.11, §6.11, §4.6, §14.10 | Faculty, HOD, Principal, parent | Scope; includes staff visits |
| **Grievances** §14.1–14.3 | Everyone writes; Principal and Chairman handle | Writer sees thread; handler sees inbox |
| **Anti-ragging** §14.4–14.5 | Student raises; squad and Principal handle | Real-time |
| **Student ratings** §5.6, §6.12 | Faculty, HOD | HOD rates only students they teach or mentor |
| **Best Student** §6.8, §7.5, §9.6 | HOD proposes, Principal publishes, Admin notifies bodies | One record, three stages |
| **Club Presidents** §7.8, §9.9, §3.25 | Admin appoints; Principal views; student manages | Capability added to a student |
| **Opportunities** §3.26, §12.3, §4.7, §4.5 | T&P creates; student registers; parent consents | One record, three views |
| **Class tests** §3.21, §5.5, §6.4 | Faculty builds; student takes; HOD reads results | |
| **Thought of the day** §7.7, §9.4 | Principal/Admin schedule; all read | |

---

## 4. Cross-role flows (who hands what to whom)

Each flow lists the panels it passes through, in order. Use these as the skeleton for the data-flow diagrams.

### 4.1 Gate pass (pilot critical)
```
Student: Requests → Gate pass (form)            [creates Request(type=pass), route=mentor]
   ──N──► Mentor: Approvals                      [Approve/Decline + note; optional HOD 2nd step]
   ──N──► Student: Request detail → Show pass    [server signs pass; Live Pass screen]
   ──────► Guard: Scan                           [verify offline; log OUT]  → Log (out now)
   ──────► Guard: Scan again on return           [log IN]  → student's request closes
```

### 4.2 Leave and on-duty
```
Student: Requests → Leave/OD (+photo) ──N──► Mentor: Approvals (photo visible to approvers only)
   ──► on approval of OD: attendance for those periods = on duty (counts as present)   [§3.3]
```

### 4.3 Attendance (the spine of the app)
```
Faculty: Today → Mark attendance (per period) ──► Student: Today card, Classes → Attendance (seconds)
                                              ──► HOD: Attendance today, Absent today, Defaulters
                                              ──► Principal: Institute attendance
                                              ──► Parent: Today (child)
   Defaulter rule ──► HOD: Marked (no hold yet) ──► HOD puts on hold ──N──► student, parent, mentor
   Hold ──► exam roster refuses "present", lab sheet refuses "present"
   HOD: Absent today ──► follow-up assigned ──► Faculty: Follow-ups for you
```

### 4.4 Certificate
```
Student: Requests → Certificate ──► Administration: queue (new → under review → ready) ──N──► Student (ready; collect)
Exam Branch sets fees/timing ──► shown to Student (Campus life → Certificates) and Parent (Today → Certificates)
```

### 4.5 No-dues clearance
```
Student leaving ──► request ──► HOD ──► Library ──► Training and Placement ──► Admin: Accounts · Hostel · Transport
   each unit: Clear, or Block + remark ──N──► student
   ──► Examination Branch: issue final no-dues (only after all units cleared)
```

### 4.6 Circular with read receipt
```
Sender (faculty / HOD / Principal / Admin): compose ──► audience (class, department, college)
   ──N──► Recipients: Notices → Circulars → full view ("I've read")
   Sender: read receipts student by student ──► "remind only those who have not read"
```

### 4.7 Exam lifecycle
```
Exam Branch: Plan exam (draft) ─► Open exam ─► seat candidates ─► assign invigilators/squads ─► Publish
   ──N──► Student: Classes → Exams (hall ticket shows seat only after seating published)
Exam day: Exam Branch marks present/absent (held students cannot be marked present) ─► Mark conducted
Results: enter ─► propose mark change (HOD/Principal decide) ─► Declare results (blocked until all decided)
   ──► Student: My exams, Semester recap (values exactly as published)
```

### 4.8 Letters to the Principal
```
HOD / Exam / Admin / Library / T&P: write (+attachment) ─► Principal: Letters ─► Approve / Return with note / Reject
   Returned ─► writer edits and resends (new version). Edit after decision ─► back to review.
   Visibility: writer + Principal only.
```

### 4.9 Best Student
```
HOD: propose (period, roll no., citation) ─► Principal: approve + publish ─► Hall of Fame (all students) ─N──► awardee, once
   ─► Administration: prepare one notification record per outside body (JNTUH, AICTE …)
```

### 4.10 Campus news
```
Student: write ─► preview ─► send for review ─► Administration: publish / return with note / decline ─N──► student
   Published ─► Campus life → Campus news (feed)
```

### 4.11 Clubs
```
Admin: appoint President ─► student gains "Manage club"
President: new opening ─► publish ─► Students: Clubs → opening → apply (answers)
President: Applicants ─► Accept (final; seat taken; member; N) / Decline
```

### 4.12 Opportunities and parental consent
```
T&P: create opportunity (rules) ─► Student: Opportunities (eligible / not eligible + reason) ─► register
   if consent required ─N──► Parent: Today → Consent requests ─► Give / refuse ─► registration confirmed
   T&P: follow registrations ─► (clearance unit at exit)
```

### 4.13 Grievance
```
Anyone: write (to Principal or Chairman) ─► handler: take up ─► answer ─N──► writer
   writer: close, or send back once if unresolved
```

### 4.14 Anti-ragging alert (real-time, highest urgency)
```
Student: Get help now ─► alert pushed to all on-duty squad phones at once
   Squad: "On my way" (student sees name) ─► "Resolve" + what was done ─► history kept for committee; Principal sees all
   Student: "I'm safe now"
```

### 4.15 Library
```
Library: Circulation (visit by ID QR · issue · return)  ─► Student: Me → library books; Library windows rule
   Library: set window ─► students below requirement ─► alerts to: mentor, HOD, Principal, parent
   Library: propose stock removal ─► Principal approves ─► catalogue updated, record kept
```

### 4.16 Appointments
```
Student/Parent: book slot (mentor / HOD / Principal / office) ─► Staff: Meetings tab (who, when, what about)
```

### 4.17 Ratings and insights
```
Faculty/HOD: monthly rating (1–5 + reason) ─► Student: Campus life → My ratings (who, when)
   aggregated (no names at Chairman level) ─► HOD / Principal / Chairman: Insights
Teaching feedback (anonymous, student) ─► Faculty: Me → feedback results; HOD/Principal/Chairman
```

---

## 5. Panel-to-data touchpoints (input for DATA-FLOW.md)

Candidate entities each panel family reads (R) or writes (W). Names are working names.

| Panel family | Reads | Writes |
|---|---|---|
| Today (student) | Person, Section, TimetablePeriod, Substitution, AttendanceMark, Exam, Request, Circular, Event, Hold, Setting, Thought | none (layout preference on device) |
| Classes | TimetablePeriod, Substitution, AttendanceMark, Subject, Exam, Seat | none |
| Requests (create) | Person, Mentor link, Setting (chains, limits) | Request, RequestStep, Attachment |
| Live Pass / ID | Pass (signed), Person, Photo | none (pass issued by server on approval) |
| Approvals | Request, AttendanceMark (context), Attachment | RequestStep decision, Notification |
| Mark attendance | TimetablePeriod, Roster, Hold | AttendanceMark, AttendanceCorrection, AuditLog |
| Notices | Circular, ReadReceipt, Event | ReadReceipt |
| Compose circular / faculty notice | Audience groups | Circular, Notification |
| Fees | FeeItem, Receipt | Payment |
| Exams (Exam Branch) | Exam, Room, Staff, Seat, Result, MarkChange | Exam, Seat, Duty, ExamAttendance, Result, Declaration |
| Class tests | Test, Question, Submission | Test, Submission, Grade |
| Clubs | Club, Opening, Application, Membership | Application, Opening, Decision, ClubPage |
| Opportunities | Opportunity, EligibilityRule, student CGPA/backlogs/attendance, Registration, Consent | Registration, Consent, Opportunity |
| Letters | Letter, LetterVersion, Decision | Letter, LetterVersion, Decision |
| Clearance | ClearanceRequest, ClearanceUnit | ClearanceUnit decision, FinalIssue |
| Certificates | CertificateRequest, Template, Fee/timing setting | CertificateRequest status, IssuedCertificate (QR) |
| Library | Title, Copy, Loan, Visit, Window, StockProposal | Visit, Loan, Return, Window, StockProposal, Decision |
| Grievances | Grievance, Reply | Grievance, Reply, Closure |
| Anti-ragging | Alert, Squad roster, Duty | Alert, Ack, Resolution |
| Insights | Rating, Evaluation, Feedback (aggregated) | none |
| Ratings | Rating | Rating |
| Campus news | NewsStory | NewsStory, Review decision |
| Reflections | Reflection (private) | Reflection, ShareFlag |
| Best Student | Proposal, Award, Hall of Fame | Proposal, Decision, NotificationRecord |
| Settings | UserPreference | UserPreference |
| Guard | PublicKey, Pass, ScanEvent | ScanEvent (queued offline) |

Cross-cutting: every write produces an **AuditLog** entry (who, what, when, why) and often a **Notification**.

---

## 6. Findings from the audit that shape data flow and architecture

1. **One request engine, not six.** Gate pass, leave/OD, certificate, appointment, no-dues and (in a different guise) letters share the same pattern: requester, route of steps, decision per step, note, history, notifications. Build one workflow model with typed payloads.
2. **Role is capability, not a separate app.** A student can also be a Club President, an anti-ragging squad member can be faculty or HOD, a faculty can be a mentor. The data model needs person + roles + capabilities, and the UI must add or remove doors on Today accordingly.
3. **Scope is the main difference between screens.** Attendance today, defaulters, insights, library alerts and clearance are the same panel for HOD (department) and Principal (college). Design them as one panel parameterised by scope, with the scope enforced on the server.
4. **Two kinds of screens must work offline:** read-only (Today, ID, passes, timetable) and the guard scanner (write queue). Everything else is online-only. This splits the client into a small offline core and an online remainder.
5. **Real-time is needed in only three places:** anti-ragging alerts, request decisions reaching Live Pass, and attendance appearing on student Today. The rest can be pull-to-refresh plus push notifications.
6. **Privacy boundaries are part of the UI:** private note to mentor only; student introduction stays on the phone; reflections shared per day; letters writer and Principal only; backlog counts without names; grievances private. Each is a row-level rule to design into data flow, not an afterthought.
7. **Values are settings, not code:** attendance threshold, half-day rule, approval chains, monthly pass limit, fees, timings, Best Student criteria, window rules, hold limits. Panels must render "to be confirmed by MREM" for unset values.
8. **Imported data is read-only in the app:** timetable, marks, CGPA, fees. Faculty write attendance, but everything academic that comes from the Examination Branch or Accounts is shown as published and never recomputed.
9. **Immutable history:** attendance corrections, letter versions, hold lifts, club decisions ("final"), clearance blocks. Append-only records with who, when, why.

## 7. Gaps: screens the pitch build does not have but production needs [NEW]

| Gap | Why | Who | Pilot? |
|---|---|---|---|
| Import centre (upload, validate, preview, commit, error report) | Data arrives by Excel/CSV (PDF Part 16) | Admin / IT | P0 |
| Settings console (thresholds, chains, fees, windows, templates) | "MREM decides" rules | Admin, Principal | P0 |
| Account provisioning and parent-code issue screen | No self sign-up | Administration | P0 |
| Mentor assignment (student → mentor), section/timetable maintenance, substitution entry by HOD office | Several flows assume these exist | HOD office | P0 |
| Squad and committee roster, on-duty toggle admin | Anti-ragging needs real contacts | Principal | P0 |
| Audit log viewer | "Trust you can see" | Principal, Admin | P1 |
| Attendance correction review | Corrections are logged but nobody reviews them in the PDF | HOD | P1 |
| Forgot-password / reset flow | PDF says reset "from the same screen" | Everyone | P0 |
| Empty, offline, error and "no permission" states for every panel | Only some shown | All | P0 |
| Admin web console (browser) | Heavy data entry does not belong on a phone | Admin | P1 |

Decision to make in `ARCHITECTURE.md`: the admin web console as a separate small web app, or as part of `website/`. Recommendation: separate, behind sign-in, never on the public site.

## 8. Counts

| Item | Count |
|---|---|
| Roles | 11 |
| Documented sections (screens or screen groups) | 131 (§2.1 to §15.3, counted from the PDF) |
| Distinct panels after de-duplicating "works as §X" | roughly 70 (my estimate, not counted) |
| Cross-role flows documented above | 17 |
| Shared screen families | 20 |

## 9. Open UI-flow questions

| # | Question | Affects |
|---|---|---|
| U1 | Is "Workspaces" a visible section on staff Today, or a menu? The PDF uses both "Today → X" and "Workspaces → X". | Navigation structure |
| U2 | Can one account hold more than one role at login (faculty who is also HOD, or squad member)? If yes, role switcher or merged home? | Auth, home screen |
| U3 | Where does a mentor see a mentee's profile, attendance and history when deciding a request? Not shown in the PDF. | Approvals detail, data access |
| U4 | Does the mentor approve by notification action (without opening the app)? | Notification design |
| U5 | Parent with more than one ward: child switcher placement; do fees and meetings tabs also switch? | Parent shell |
| U6 | Student without a mentor assigned, or mentor on leave: who receives the request? | Request routing |
| U7 | Exam Branch and Library have no Meetings; should they? | Tab bars |
| U8 | Search: any global search for people, circulars, titles? Absent in the PDF. | Navigation, indexing |
| U9 | Deep links from notification to the exact panel (request, circular, alert). Implied but not specified. | Navigation, push payload |
| U10 | Tablet or web access for staff? Only phone shown. | Responsive scope |

## 10. How the next documents use this one

| Document | Takes from here |
|---|---|
| `DATA-FLOW.md` | §4 flows become sequence diagrams; §5 becomes the entity-relationship draft; §6 rules become row-level security rules |
| `ARCHITECTURE.md` | §1.2 layers and §6 findings decide client structure (offline core vs online), request engine, realtime channels, admin console |
| `UI-UX.md` | §2 panel maps become wireframe inventory; §3 shared screens become the component library; §7 gaps become design work |
