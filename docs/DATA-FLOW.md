# MREM Campus App: Data Flow

How data enters the app, where it lives, who may see or change it, and how it moves between roles and devices. Built from `UI-FLOW-AUDIT.md` (panels, shared screens, 17 cross-role flows, section 5 entity table). It is technology-neutral: it says what moves and what rules apply, not which product carries it. `ARCHITECTURE.md` picks the technology next.

**Status.** Draft v0.1, 9 December 2026.
**Notation.** `§` = section in the audit PDF. `UF §` = section in `UI-FLOW-AUDIT.md`. Names are working names.

---

## 1. Data principles

1. **Every fact has one owner.** Either MREM's records (imported, read-only in the app) or the app (authored here). Never both.
2. **Imported data is shown as published.** The app never recomputes marks, SGPA, CGPA or fees (PRD §2).
3. **Append, don't overwrite.** Corrections, decisions, versions, holds and lifts add rows with who, when, why. Current state is derived from history.
4. **Settings, not constants.** Thresholds, chains, fees, windows live in a settings store and carry an "unset" state shown as "to be confirmed by MREM".
5. **Scope is enforced at the data layer.** A role sees rows by relationship (own, mentee, section, department, college), never by hiding UI.
6. **Closed by default.** No table is readable until a rule opens it for a role. Every rule has an automated allow and refuse test.
7. **Derived beats stored.** Percentages, "can miss N more", eligibility, defaulter status and insights are computed from base facts by one shared rule set, so changing a threshold changes every number at once.
8. **Notifications carry pointers, not secrets.** Push payload holds an event type and an id. Detail is fetched after the app opens.
9. **Private stays private.** Some data never leaves the phone (student introduction). Some leaves only on the owner's act (shared reflection).

## 2. Data classes

| Class | Examples | Written by | In the app |
|---|---|---|---|
| **A. Imported master** | Students, staff, sections, subjects, timetable, marks, results, CGPA, backlogs, fee items, catalogue titles | MREM exports via import centre | Read-only |
| **B. Transactional** | Attendance marks, requests, decisions, scans, circulars, receipts, applications, letters, grievances, alerts, ratings | Users in the app | Create, then append |
| **C. Derived** | Attendance %, can-miss-N, defaulter flag, eligibility, insights, "out now", unread counts | Computed on read or on change | Never edited |
| **D. Configuration** | Threshold, half-day rule, approval chains, pass limits, fee display, windows, hold limits, templates | Admin / Principal in settings | Read by all, written by few |
| **E. Device-local** | Student introduction, layout, theme, cached Today, queued scans, public key | The phone | Never uploaded (except queued scans) |
| **F. Identity and security** | Accounts, roles, capabilities, sessions, pass signing key, audit log | Server | Hidden; audit log viewable by Principal and Admin |

## 3. Systems and boundaries

```mermaid
flowchart LR
  subgraph MREM["MREM sources"]
    X1[Student / staff lists]
    X2[Timetable files]
    X3[Marks / results from Exam Cell]
    X4[Fee records / receipts]
    X5[Library catalogue]
  end
  subgraph Server["MREM server (system of record)"]
    IMP[Import centre\nvalidate + stage + commit]
    DB[(Core store\nA B D F)]
    RULES[Rules engine\nclass C derivations]
    SIGN[Signer\nprivate key]
    NOTIF[Notification service]
    FILES[(Private files\nphotos, attachments)]
    AUD[(Audit log)]
  end
  subgraph Phone["Phone app"]
    CACHE[(Offline cache\nclass E)]
    QUEUE[(Scan queue)]
    UI[Panels]
  end
  PAY[Payment gateway]
  PUSH[FCM / APNs]

  X1 & X2 & X3 & X4 & X5 --> IMP --> DB
  UI <--> DB
  DB --> RULES --> UI
  DB --> SIGN -->|signed pass, signed ID| UI
  DB --> NOTIF --> PUSH --> UI
  UI --> FILES
  UI --> PAY
  PAY -->|status| DB
  UI --> CACHE
  UI --> QUEUE -->|sync when online| DB
  DB --> AUD
```

**Boundary rules**
- Phones hold only the public verification key. The private signing key never leaves the server.
- Files (leave photos, attachments) are private objects readable only by approvers of that request.
- Payment details are handled by the gateway; the app stores status and receipt reference only.
- No analytics, ads or tracking endpoints exist in the data flow.

## 4. Entity model

Grouped by domain. `PK` = key, `→` = reference. Only fields that matter to flow and access are listed.

### 4.1 Identity and organisation

| Entity | Key fields | Notes |
|---|---|---|
| **Person** | id, kind (student/staff/parent), roll_no or employee_id, name, department, photo_ref, dob (birthday wish only) | Import key: roll_no or employee_id. Forbidden columns dropped (§16). |
| **Account** | person_id, credential, last_login | Created from import. Parent account keyed by ward roll_no + issued code. |
| **RoleGrant** | person_id, role (student, parent, faculty, hod, principal, chairman, admin, exam, library, tnp, guard) | A person may hold several (UF U2). |
| **Capability** | person_id, capability (club_president:club_id, squad_member, mentor, grievance_handler, editor) | Adds doors on Today. Time-bound where appointed. |
| **Department**, **Programme**, **Section** | id, name, year, programme | Section = unit of timetable and attendance. |
| **Enrolment** | student_id, section_id, semester, status | One current per student. |
| **MentorLink** | student_id, mentor_id, valid_from, valid_to | Routes requests. Gap UF U6: fallback mentor. |
| **ParentLink** | parent_account_id, student_id | Many wards per parent. |
| **Squad / DutyRoster** | person_id, on_duty, from, to | Anti-ragging. |

### 4.2 Academics

| Entity | Key fields | Class |
|---|---|---|
| **Subject**, **SubjectOffering** | subject_id, section_id, teacher_id, semester | A |
| **TimetablePeriod** | section_id, weekday, start, end, subject_offering_id, room, kind (lecture/lab/library/activity) | A |
| **Substitution / Cancellation** | period_id, date, substitute_id or cancelled, entered_by | B |
| **AttendanceMark** | student_id, period_id, date, status (P/A/L/OD/cancelled), marked_by, marked_at | B, append-only |
| **AttendanceCorrection** | mark_id, old, new, reason, by, at | B |
| **Exam** | id, title, course_code, sections, format, max_marks, start, end, status | B |
| **Room** | id, capacity | A |
| **Seat** | exam_id, student_id, room_id, seat_no | B |
| **Duty** | exam_id, staff_id, room_id or squad | B |
| **ExamAttendance** | exam_id, student_id, status | B |
| **Result** | exam_id, student_id, marks, published_at, source | A (imported) or B (entered by Exam Branch), shown as published |
| **MarkChange** | result_id, proposed, rationale, proposer, decision, decider | B |
| **ClassTest / Question / Submission / Grade** | test_id, section_id, items, answers, scores | B, never counts to internal marks |
| **Semester recap** | derived view over attendance, results, backlogs | C |

### 4.3 Requests and approvals (one engine)

| Entity | Key fields |
|---|---|
| **Request** | id, type (pass, leave, od, certificate, appointment, no_dues), requester_id, subject_student_id, status, payload (typed JSON), created_at, closed_at, outcome |
| **RequestStep** | request_id, seq, role_or_person, state (waiting/approved/declined/cleared/blocked/skipped), decided_by, decided_at, note |
| **Attachment** | request_id, file_ref, visibility = approvers only |
| **Pass** | request_id, pass_code (4 chars), valid_from, valid_to, kind (return/not-returning), signature, issued_at |
| **ScanEvent** | scan_id (UUID from device), pass_id, guard_id, direction (out/in), scanned_at (device), received_at (server), verdict |
| **Appointment** | request_id, host_id, slot_start, slot_end, topic |
| **CertificateRequest** | request_id, cert_type, purpose, fee_ref, issued_ref, qr_token |
| **ClearanceRequest** | request_id, student_id; units: hod, library, tnp, accounts, hostel, transport, exam_final |

### 4.4 Communication

| Entity | Key fields |
|---|---|
| **Circular** | id, sender_id, audience (rules: college/department/class/staff), body, attachments, requires_ack, sent_at |
| **ReadReceipt** | circular_id, person_id, read_at |
| **Event** | id, category, start, end, audience, registration |
| **EventRegistration** | event_id, person_id (event pass later) |
| **Notification** | id, person_id, type, ref_type, ref_id, created_at, read_at, lock_safe_text |
| **Thought** | date, text, set_by |
| **FacultyNotice** | as Circular, audience = staff |

### 4.5 Campus life

| Entity | Key fields |
|---|---|
| **Club**, **ClubPage** | id, name, meeting_time, description |
| **ClubPresident** | club_id, student_id, appointed_by, term |
| **Opening** | club_id, title, seats, window, eligible_depts_years, questions[≤6], status (draft/open/closed) |
| **Application** | opening_id, student_id, answers, status, president_note, decided_at (final) |
| **Membership** | club_id, student_id, since |
| **Opportunity** | id, kind (job/internship/training/tour), rules (dept, year, attendance, backlogs, CGPA), window, seats, needs_parent_consent |
| **Registration** | opportunity_id, student_id, status |
| **Consent** | registration_id, parent_account_id, answer, at |
| **NewsStory** | author_id, headline, body ≤2000, status (draft/in review/returned/published/declined), reviewer_note |
| **Reflection** | student_id, date, mood, text, shared_with_mentor (bool) |
| **Rating** | student_id, rater_id, month, scores (discipline, behaviour 1–5), reason |
| **Evaluation** | subject_person_id (teacher or HOD), evaluator_id, month, reason |
| **Feedback** | subject_offering_id, anonymous scores 1–4 statements, comment; **no student id stored with the answer** |
| **Award (BestStudent)** | period, student_id, department, citation, state (proposed/approved/published), notices[body → record] |
| **Magazine Issue / Piece** | month, author, status |
| **Grievance / Reply** | writer_id, to (principal/chairman), thread, status (open/answered/closed/reopened-once) |
| **Alert (anti-ragging)** | student_id, raised_at, location, state (open/on-the-way/resolved), responders, resolution_text |
| **Incident** | reported_by, faculty_id, text, restricted, review |
| **Letter / LetterVersion / LetterDecision** | writer_id, subject, body, attachments, state (draft/submitted/approved/returned/rejected), decider, at |
| **FDP / Paper / Audit** | staff_id, kind, status |

### 4.6 Library and finance

| Entity | Key fields |
|---|---|
| **Title**, **Copy** | title_id, shelf, copy_label |
| **Loan** | copy_id, person_id, issued_at, due_at, returned_at |
| **LibraryVisit** | person_id, in_at, out_at, via (ID QR) |
| **LibraryWindow** | scope, period, required_visits, set_by |
| **StockProposal** | copy_id/title_id, reason, proposed_by, state, decided_by |
| **FeeItem** | student_id, description, amount, due_date (A) |
| **Payment / Receipt** | fee_item_ids, gateway_ref, status, receipt_ref (receipt from MREM accounts system) |

### 4.7 Governance and configuration

| Entity | Key fields |
|---|---|
| **Setting** | key, value or UNSET, scope, set_by, at (versioned) |
| **ApprovalChain** | request_type, conditions (e.g. duration > X), steps[roles] |
| **Hold** | student_id, facilities (exam/lab), reasons[figures], put_by, put_at, lifted_by, lift_reason, lifted_at |
| **FollowUp** | absence ref, assigned_teacher_id, state |
| **AuditLog** | at, actor_id, role, action, entity, entity_id, before/after, reason |

## 5. Ownership map: who creates and who consumes

| Data | Created by | Consumed by |
|---|---|---|
| Timetable, subjects, sections | Import | Student, parent, faculty, HOD, Principal |
| Substitution, cancellation | HOD office | Student Timetable and Today (instantly) |
| Attendance | Faculty (per period) | Student, parent, HOD, Principal, defaulter rules, library, eligibility |
| Request (pass, leave, OD) | Student | Mentor, HOD, guard (via Pass), attendance (OD), parent (follow) |
| Pass | Server on final approval | Student (Live Pass), guard |
| Scan | Guard phone | Server log, student request closure, "out now" |
| Circular | Faculty / HOD / Principal / Admin | Students, parents, staff; receipts back to sender |
| Exam, seat, duty | Exam Branch | Student hall ticket, faculty, invigilators |
| Result | Import or Exam Branch | Student My exams, Semester recap, eligibility (CGPA) |
| Fee item | Import | Student, parent |
| Certificate | Administration | Student, parent |
| Hold | HOD / Principal | Student, parent, mentor, exam roster, lab sheet |
| Opening, application | President, student | President, student |
| Opportunity, registration, consent | T&P, student, parent | All three |
| Rating, evaluation | Faculty, HOD, Principal | Student (own ratings), HOD, Principal, Chairman (aggregate) |
| Grievance | Anyone | Principal, Chairman (handlers), writer |
| Alert | Student | Squad, Principal |
| Letter | HOD / office staff | Principal; writer sees decision |

## 6. State machines

### 6.1 Request (generic)
```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Submitted: requester sends
  Submitted --> InReview: first step opens
  InReview --> InReview: step approved, next step opens
  InReview --> Approved: last step approved
  InReview --> Declined: any step declines (note kept)
  Submitted --> Cancelled: requester cancels
  InReview --> Cancelled: requester cancels (before final)
  Approved --> Closed: fulfilled (pass used, certificate collected, meeting held)
  Declined --> Closed
  Cancelled --> Closed
  Closed --> [*]
```
Steps come from `ApprovalChain` at submit time and are frozen on the request, so changing a rule later does not change in-flight requests.

### 6.2 Pass
```mermaid
stateDiagram-v2
  [*] --> Issued: request approved, server signs
  Issued --> Out: guard scan (out)
  Out --> Returned: guard scan (in)
  Issued --> Expired: valid_to passed, not used
  Out --> Overdue: valid_to passed, not returned
  Issued --> Revoked: request cancelled or hold applied
  Returned --> [*]
  Expired --> [*]
  Revoked --> [*]
  Overdue --> Returned: late scan (in)
```
"Not returning" passes skip Returned and end at Out.

### 6.3 Letter
`Draft → Submitted → (Approved | Returned | Rejected)`. Returned goes back to Draft as a new version. Editing after Approved or Rejected opens a new submission. All versions kept.

### 6.4 Exam
`Draft → Open → Published → Conducted → ResultsEntered → Moderation → Declared`. `Published → Revised` (with description) returns to Published. `Cancelled` allowed before Conducted, with reason. `Declared` is blocked while any MarkChange is undecided.

### 6.5 Hold
`None → Marked (derived from attendance) → OnHold → Lifted`. Marked is derived, never stored. OnHold and Lifted are stored with reason, actor and time.

### 6.6 Grievance
`Open → Answered → (Closed | Reopened once) → Answered → Closed`. A second reopen is refused.

### 6.7 Alert (anti-ragging)
`Open → OnTheWay (responder named) → Resolved (what was done)`. Student may mark "I'm safe now". Never deleted.

### 6.8 Campus news
`Draft → InReview → (Published | Returned → Draft | Declined)`.

### 6.9 Opening and application
Opening: `Draft → Open → Closed`. Application: `Submitted → (Accepted | Declined)`. Accept is final; seat count increments only on Accept.

### 6.10 Best Student
`Proposed (HOD) → Approved (Principal) → Published (Principal) → Notified (Admin, per outside body)`.

### 6.11 Clearance
Per unit `Pending → Cleared | Blocked(remark)`. Overall `Pending → AllCleared → FinalIssued (Exam Branch)`. Final cannot be issued while any unit is Pending or Blocked.

## 7. Key flows as sequences

### 7.1 Sign-in and session
```mermaid
sequenceDiagram
  participant P as Phone
  participant S as Server
  P->>S: roll_no/employee_id + password (or parent code)
  S->>S: verify, load RoleGrants + Capabilities
  S-->>P: session token, role set, settings snapshot, public key
  P->>P: cache role, settings, public key, today snapshot
  P->>S: register push token
```

### 7.2 Gate pass end to end (pilot critical)
```mermaid
sequenceDiagram
  participant St as Student phone
  participant S as Server
  participant M as Mentor phone
  participant G as Guard phone
  St->>S: create Request(pass, duration, reason, private note)
  S->>S: read ApprovalChain + MentorLink, freeze steps, check monthly limit + hold
  S-->>M: push "New request" (lock-safe)
  M->>S: fetch request + attendance context
  M->>S: approve (note)
  S->>S: last step approved → create Pass, sign (Ed25519)
  S-->>St: push "Approved"; Request.status = Approved
  St->>S: open Live Pass → fetch signed pass (cache for offline)
  St-->>G: QR shown (screen)
  G->>G: verify signature with public key, check validity window, check not already Out
  G->>G: write ScanEvent (scan_id UUID) to local queue
  G-->>G: verdict on screen
  G->>S: sync queue when online (idempotent on scan_id)
  S->>S: update Pass state, Request closure on in-scan, "out now" list
```
What the guard sees: name, roll, class, pass code, valid window, kind. Never the reason or the student's note.

### 7.3 Offline scan sync
```mermaid
sequenceDiagram
  participant G as Guard phone
  participant S as Server
  G->>G: scan offline → append ScanEvent{scan_id, pass_id, dir, device_time}
  Note over G: queue persisted on disk
  G->>S: batch upload on reconnect
  S->>S: upsert by scan_id (duplicate = ignored)
  S->>S: order by device_time, resolve out/in sequence per pass
  S-->>G: ack ids; show conflicts (e.g. pass revoked after scan)
```
Conflict policy: the guard's verdict at the time stands as a fact (it was real). The server flags the event "conflict" if the pass was revoked before the scan was synced, for human review.

### 7.4 Attendance marking and fan-out
```mermaid
sequenceDiagram
  participant F as Faculty phone
  participant S as Server
  participant R as Rules
  participant St as Student/Parent/HOD/Principal
  F->>S: submit period roster {period_id, exceptions[A,L,OD]} (all others P)
  S->>S: validate: period started, teacher matches, student not on hold for exam/lab context
  S->>S: write AttendanceMark rows (append), audit
  S->>R: recompute affected students (percent, can-miss, defaulter)
  R->>S: derived values, hold candidates
  S-->>St: realtime update to open screens; push only for threshold crossings
```
Correction: same path, but requires `reason`, writes `AttendanceCorrection`, keeps old mark.

### 7.5 Circular with read receipts
```mermaid
sequenceDiagram
  participant Sd as Sender
  participant S as Server
  participant Rc as Recipients
  Sd->>S: Circular(body, audience rules, requires_ack)
  S->>S: expand audience to person set, create Notification per person
  S-->>Rc: push "New circular" (title only, if lock-safe allowed)
  Rc->>S: open circular → write ReadReceipt
  Sd->>S: view receipts; "remind unread"
  S-->>Rc: push reminder to unread only
```

### 7.6 Exam to declared result
```mermaid
sequenceDiagram
  participant E as Exam Branch
  participant S as Server
  participant St as Student
  participant H as HOD/Principal
  E->>S: create Exam(draft) → open → seat (check capacity, overlaps) → publish
  S-->>St: hall ticket updates; push "Exam scheduled"
  E->>S: ExamAttendance (blocked for held students)
  E->>S: Results entered
  E->>S: propose MarkChange(rationale)
  H->>S: decide MarkChange
  E->>S: Declare (refused if undecided changes exist)
  S-->>St: push "Result declared"; My exams / Recap show values exactly as published
```

### 7.7 Anti-ragging alert
```mermaid
sequenceDiagram
  participant St as Student
  participant S as Server
  participant Sq as On-duty squad
  St->>S: Alert(open) [priority channel]
  S-->>Sq: high-priority push + realtime to all on-duty
  Sq->>S: "On my way" (name recorded)
  S-->>St: realtime "X is on the way"
  Sq->>S: Resolve(what was done)
  S->>S: history sealed, Principal view updated
```
If no squad member is on duty, the alert goes to the Principal's phone and the national helpline number is shown to the student.

### 7.8 Import (data in)
```mermaid
flowchart TD
  U[Upload Excel/CSV] --> P[Parse + detect file type]
  P --> F[Drop forbidden columns\ncaste religion aadhaar income category]
  F --> V[Validate rows\nkeys, formats, references, duplicates]
  V --> R{Errors?}
  R -- yes --> REP[Row-level report\nnothing saved]
  R -- no --> D[Dry-run diff vs current\nadds / changes / removes]
  D --> A[Admin approves]
  A --> C[Commit in one transaction]
  C --> AUD[Audit + import record]
  C --> N[Invalidate caches, notify affected if needed]
```
Rules: idempotent by natural key (roll_no, employee_id, section+weekday+start). A commit is all-or-nothing. Marks and fees imports never touch app-authored tables.

### 7.9 Payment
`Student/Parent: choose items → server creates payment intent with gateway → gateway page → gateway webhook updates Payment → server fetches receipt from accounts system → Receipt shown`. The app never marks a fee paid itself; only a verified gateway or accounts record does.

### 7.10 Notification pipeline
```mermaid
flowchart LR
  EVT[Domain event\ne.g. request approved] --> MAP[Template by type\nlock-safe text]
  MAP --> DB[(Notification row)]
  MAP --> Q[Push queue]
  Q --> Q1{Quiet hours?}
  Q1 -- yes, non-urgent --> HOLD[Deliver after quiet hours]
  Q1 -- no or urgent --> SEND[FCM / APNs]
  SEND --> PH[Phone]
  PH --> OPEN[Open → deep link by ref_type + ref_id]
```
Urgent (never delayed): anti-ragging alert, pass approval at the gate window. Everything else respects quiet hours.

## 8. Derived data and formulas

All computed by one shared rule module (the same code on server and client for display; the server is authoritative).

| Value | Formula | Inputs |
|---|---|---|
| Attendance % | attended ÷ held, where attended = P + L + OD; held excludes cancelled | AttendanceMark |
| Can miss N more | max N such that (attended) ÷ (held + N) ≥ threshold | threshold setting |
| Half-day count | by first period or by every period (setting) | setting |
| Defaulter (Marked) | attendance % < limit, or absences/lates in last 10 working days > limits | settings |
| On hold effect | exam roster refuses P; lab sheet refuses P | Hold |
| Eligibility | all rule fields satisfied; the first missing field named | Opportunity rules, Result/CGPA, backlogs, attendance |
| Out now | Pass state = Out | ScanEvent |
| Unread count | Notifications and Circulars without read_at | |
| Insights | averages of Rating/Evaluation by branch, year, rater, trend over 3 months; **groups below a minimum size are suppressed** to prevent identification | |
| Backlog notice (later) | counts per department, year, subject; never names | Result |

**Late-arrival caveat:** a faculty correction changes history; recomputation must run for the affected student and any holds that depended on it, and flag a hold whose basis disappeared (HOD decides whether to lift).

## 9. Access model (who sees what)

Predicates: `self`, `mentee` (via MentorLink), `ward` (via ParentLink), `section`, `dept`, `college`, `owner` (author), `party` (is a step approver or writer), `handler`. All checked server-side.

| Entity | Student | Parent | Faculty | HOD | Principal | Chairman | Admin | Exam | Library | T&P | Guard |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Own person, ID | R self | R ward | R self | R self | R self | R self | R self | R self | R self | R self | R self |
| Timetable | R section | R ward section | R own offerings | R dept | R college | | R | R | | | |
| Attendance | R self | R ward | W for own periods; R mentees | R dept | R college | | | R roster context | | | |
| Request (pass/leave/OD) | CR self | R ward | R/decide mentees | R/decide step | R | | | | | | R only the pass |
| Request note (private) | self | | mentor only | | | | | | | | **none** |
| Attachment (leave photo) | self | | approvers | approvers | approvers | | | | | | |
| Pass | R self | | | | | | | | | | verify only |
| ScanEvent | | | | | R | | | | | | CR own post |
| Circular | R audience | R audience | CR | CR dept | CR | R | CR | R | R | R | |
| ReadReceipt | W self | | R if sender | R if sender | R if sender | | R if sender | | | | |
| Exam, Seat | R own seat | | R duties | R dept | R college | | | CRUD | | | |
| Result | R self | R ward | | R dept | R college | R aggregate | | CRU | | | |
| Fee, Receipt | R self | R ward, pay | | | | | R | | | | |
| Hold | R self | R ward | R mentees (notice) | CRU dept | CRU college | | | | | | |
| Letter | | | | owner | decide | | owner | owner | owner | owner | |
| Grievance | owner | owner | owner | owner | handler | handler | owner | owner | owner | owner | owner |
| Alert | CR self | | squad only | squad only | R all | | | | | | |
| Rating | R self | | CR own raters | CR own students | R | R aggregate | | | | | |
| Feedback (answers) | W anonymous | | R aggregate own | R aggregate dept | R | R | | | | | |
| Reflection | CR self, share flag | | R shared only | | | | | | | | |
| Introduction | **device only** | | | | | | | | | | |
| Opportunity | R eligible+not | R ward's | | | R | | | | | CRUD | |
| Library records | R self | R ward (alerts) | R mentees alerts | R dept alerts | R | | | | CRUD | | |
| Setting | R | R | R | R | CRU some | R | CRU some | R | R | R | R |
| AuditLog | | | | R dept? | R | | R | | | | |

Suppression rules: rows with a `private` or `restricted` flag (Incident, Letter, Grievance, Reflection) are visible only to the listed parties; no role inherits access by seniority. A Chairman sees aggregates, not individual ratings.

## 10. Offline and sync

| Data | Offline read | Offline write | Sync rule |
|---|---|---|---|
| Today snapshot (timetable, attendance summary, next exam) | Yes, last fetch | No | Refresh on open and pull-to-refresh; show "as of" time |
| ID card, signed | Yes, valid for the day | No | Server re-signs daily; stale card shows expiry |
| Live Pass | Yes, once opened online | No | Cached with its validity window |
| Public verification key | Yes | n/a | Rotated with notice; app keeps current and next |
| Guard scanner | Yes | **Yes** (scan queue) | Idempotent upload by scan_id |
| Circulars list | Last 30 days cached | No | Delta sync by timestamp |
| Everything else | No (shows offline state) | No | |

Decision needed (D3 below): faculty attendance marking in poor signal. Recommendation: allow a **draft roster** to be saved on the phone and submitted when online, with the period's original timestamp, rejecting if another submission arrived first.

## 11. Realtime and notification catalogue

| Event | Realtime to open screens | Push | Lock-screen text (safe) | Urgent |
|---|---|---|---|---|
| Request created | Mentor Approvals | Yes | "New request waiting" | No |
| Request decided | Student Requests, Live Pass | Yes | "Your request has an update" | Pass approval: yes |
| Attendance saved | Student/parent/HOD views | Only on threshold crossing | "Attendance update" | No |
| Circular sent | Notices | Yes | "New circular" | No |
| Exam scheduled / seating out | Exams | Yes | "Exam update" | No |
| Result declared | My exams | Yes | "Results are out" (no marks) | No |
| Hold put on / lifted | Today banner | Yes (student, parent, mentor) | "Account notice" (no reasons) | No |
| Certificate ready | Requests | Yes | "Certificate ready" | No |
| Fee due / paid | Fees | Yes | "Fee update" (no amount) | No |
| Library alert | Mentor/HOD/parent | Yes | "Library notice" | No |
| Consent requested | Parent Today | Yes | "Action needed" | No |
| Opening decision | Club | Yes | "Club application update" | No |
| Anti-ragging alert | Squad, Principal | Yes, high priority | "Help needed" (no names on lock screen) | **Yes** |
| Grievance reply | Grievances | Yes | "You have a reply" | No |
| Letter decided | Letters | Yes | "Letter update" | No |
| Birthday | Today | Optional | none, shown on Today only | No |

## 12. Retention, privacy and deletion

| Data | Classification | Retention (proposed, MREM to confirm Q9) | Notes |
|---|---|---|---|
| Person master | Personal | While enrolled/employed + MREM policy | Forbidden fields never stored |
| Attendance | Personal | Academic record period | Corrections preserved |
| Requests, decisions | Personal | 3 academic years proposed | Attachments deleted earlier (e.g. 1 year) |
| Leave photos / medical | Sensitive | Shortest practicable; approvers only | Never in notifications |
| Scan events | Personal | 1 academic year proposed | Aggregated afterwards |
| Grievances, alerts, incidents | Sensitive | Per MREM committee rules; Alerts kept as record | Restricted access |
| Reflections | Sensitive | Student can delete own | Shared copies visible only for days shared |
| Feedback answers | Anonymous | Aggregated; raw rows have no student id | |
| Audit log | Operational | 5 years proposed | Append-only |
| Push tokens | Technical | Until sign-out or 90 days idle | |
| Introductions | Personal | **Never uploaded** | Phone only; lost if app is reinstalled unless the student exports |

Right to erasure and graduation clean-up processes are open (Q9).

## 13. Integrity and failure rules

- **Idempotency:** every client-originated write carries a client id (scan_id, request client_id, roster id). Replays are ignored.
- **Ordering:** server timestamps are authoritative except for scan device time, recorded separately.
- **Transactions:** a request step decision, the next step opening and the notification row commit together. Pass creation and request approval commit together.
- **Concurrency:** two approvers or two squad responders: first write wins; second sees the new state.
- **Clock skew:** pass validity is checked against the guard phone clock. The phone shows a warning if its clock differs from the last server time by more than a few minutes. Passes carry a grace margin.
- **Revocation:** a revoked pass cannot be recalled from an offline guard phone. Mitigation: short validity windows, and a small revocation list pushed to guard phones when online.
- **Import vs app edits:** an import never overwrites attendance, requests or decisions. If an import conflicts with app data (e.g. student removed with open requests), the conflict is listed and held for an admin.
- **Audit:** every write produces an audit row in the same transaction.
- **Backups:** daily, with a tested restore (PRD F-142).

## 14. Decisions and open data questions

Decisions proposed here (change if MREM disagrees):

| # | Proposal |
|---|---|
| D1 | One generic Request engine with typed payloads; letters and clearance reuse its step model |
| D2 | Approval steps are frozen on the request at submit time |
| D3 | Faculty attendance drafts may be saved offline and submitted later |
| D4 | Pass validity windows are short, with a revocation list sent to guard phones when online |
| D5 | Feedback answers store no student id; the system proves "once per student" by a separate uniqueness token that cannot be joined back |
| D6 | Insights suppress groups under a minimum size |
| D7 | Introductions are device-only; the app offers export |
| D8 | Roles are grants plus capabilities; a person with several roles gets a role switcher (resolves UF U2) |
| D9 | Mentor sees mentee profile, attendance summary and recent requests in the approval detail (resolves UF U3), nothing else |
| D10 | Notifications include type and id only; text is lock-safe |

Questions for MREM or the team:

| # | Question |
|---|---|
| Q-D1 | Where does attendance come from today for history (paper, ERP)? Is there a legacy period record to import? |
| Q-D2 | Is mentor assignment a stable list MREM can export? What happens when a mentor is on leave? |
| Q-D3 | Fee items: one-time import per term, or live from the accounts system? |
| Q-D4 | Which result source is authoritative: the Exam Cell file or entry by the Exam Branch in the app? (Audit shows both.) |
| Q-D5 | Minimum group size for insights |
| Q-D6 | Retention periods and erasure policy (PRD Q9) |
| Q-D7 | Who may see the audit log, and for which entities |
| Q-D8 | Pass validity length and grace margin; behaviour when guard phone clock is wrong |

## 15. Traceability: flow to feature to sprint

| Flow in this doc | UF flow | PRD features | Sprint |
|---|---|---|---|
| 7.1 Sign-in | 1.1 | F-01, F-02 | 1 |
| 7.8 Import | gap | F-10, F-11 | 2 |
| 6.1 Request + 7.2 Gate pass | 4.1, 4.2 | F-23, F-24, F-60 | 4 |
| 6.2 Pass + 7.3 Offline scan | 4.1 | F-25, F-103–F-105 | 5 |
| 7.4 Attendance | 4.3 | F-21, F-61 | 3, 9 |
| 7.5 Circular, 7.10 Notifications | 4.6 | F-29, F-120–F-122 | 6 |
| Certificate, clearance | 4.4, 4.5 | F-27, F-80, F-81 | 7 |
| 7.7 Anti-ragging | 4.14 | F-111 | 8 |
| 7.6 Exam | 4.7 | F-90–F-92 | 10 |
| 7.9 Payment | | F-31, F-130 | 11 |
| Letters, Best Student | 4.8, 4.9 | F-73, F-74 | 11 |
| Library, opportunities | 4.12, 4.15 | F-100–F-102 | 12 |
| Clubs, grievances, news | 4.10, 4.11, 4.13 | F-36, F-37, F-39, F-110 | 13 |
