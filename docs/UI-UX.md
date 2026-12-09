# MREM Campus App: UI/UX Design Spec

How each panel in `UI-FLOW-AUDIT.md` looks and behaves at wireframe level: layout, components, states, interaction rules, accessibility and copy. It decides **how** things are arranged on the screen. The structure (which panel lives where) is settled in `UI-FLOW-AUDIT.md`; the data behind them in `DATA-FLOW.md`; the build in `ARCHITECTURE.md`.

**Status.** Draft v0.1, 9 December 2026.
**Scope note.** Wireframes here are low-fidelity and theme-neutral on purpose. Colour, type and surface treatment belong to the theme system (section 3). Visual design of the Rays theme and the launch film are a separate design pass.
**Source.** The pitch build in the audit PDF is the behavioural reference. Where this spec changes or adds to it, it says so and marks it **[NEW]**.

---

## 1. Experience principles

These come from the audit's own principles (PDF §1) and are turned into design rules.

| Principle | Design rule | Test |
|---|---|---|
| **One glance** | Today answers "what do I need right now?" with the first screenful. Most urgent item first. | A first-time user finds the next class and attendance without scrolling or tapping |
| **It already knows** | Never ask for what the app knows: semester, section, mentor, roll number, "goes to" are prefilled and shown, not typed | Form field count per request stays at five or fewer |
| **Trust you can see** | Every record shows who, what, when. Every status shows who has it now. Every blank explains why. | No screen shows a bare "No data" |
| **Private by default** | Private content is marked with a lock and says who can see it, before the user writes | Private note field says "Only your mentor sees this" |
| **Works offline** | Offline is a normal state, not an error. Show "as of 10:42" and keep working. | Airplane-mode walkthrough of Today, ID, Live Pass, Scan |
| **The college decides** | Unset rules show "To be confirmed by MREM", never a guess | No hard-coded 75% in copy; read from settings |
| **Same words in every theme** | Themes change look only, never words, order or actions | Screenshot parity test across themes |
| **Calm, then urgent** | The interface is quiet by default; only a hold, an alert, or an expiring pass interrupts | Count of red or blocking elements on a normal Today is zero |

## 2. Navigation and layout patterns

### 2.1 App frame

```
┌──────────────────────────────┐
│ status bar                   │
│ ┌──────────────────────────┐ │
│ │ Screen title        🔔 3 │ │  header: title left, bell (Today only) right
│ └──────────────────────────┘ │
│                              │
│        content area          │  scrolls; pull to refresh on lists
│                              │
│ ┌──────────────────────────┐ │
│ │ Today Classes Req Not Me │ │  tab bar, 3 to 5 tabs, labels always shown
│ └──────────────────────────┘ │
│ home indicator               │
└──────────────────────────────┘
```

- Tab bar: icon + label, never icon alone. Active tab has a non-colour indicator as well (weight or underline).
- Badges on tabs show **counts of things waiting for the user** (Approvals, Requests, Notices), not totals.
- Back is always top-left on pushed screens; Android system back behaves the same.
- Tab state is preserved when switching tabs; a second tap on the active tab scrolls to top and pops to root.

### 2.2 Screen archetypes

Every panel is one of eight archetypes. Designing these once covers the whole app.

| # | Archetype | Used by | Layout |
|---|---|---|---|
| 1 | **Launchpad** | Today (all roles) | Stack of cards, priority first; workspace doors in a grid |
| 2 | **List with filters** | Requests, Notices, Approvals, Letters, Opportunities, Clubs, Grievances | Filter chips, grouped list, empty state, pull to refresh |
| 3 | **Detail with timeline** | A request, a circular, a grievance, a letter | Header summary, body, route/timeline, actions in a sticky footer |
| 4 | **Form flow** | New gate pass, leave, certificate, appointment, letter, grievance, news, opening | One screen when possible; labelled sections; review-and-send footer |
| 5 | **Roster / bulk entry** | Mark attendance, exam attendance, seating, ratings | Default state set for all rows; tap exceptions; live count; save bar |
| 6 | **Dashboard / summary** | HOD, Principal, Chairman Today; Insights; Attendance today | Key figures first, then breakdown list with drill-down |
| 7 | **Calendar** | Notices → Calendar, Meetings, Library windows | Month strip + day list; event chips by category |
| 8 | **Scanner / full-screen task** | Scan, Live Pass, ID card, Library circulation | Minimal chrome; large result area; strong feedback |

### 2.3 Launchpad rules (Today)

1. **Order:** hold or alert (if any) → what is happening now → what needs the user's action → status cards → doors to workspaces → quiet content (thought, events, birthday).
2. **Cards with nothing to show step aside** (PDF §3.1) instead of showing empty boxes. Exception: attendance and next exam say "None scheduled" so absence is explained.
3. **Doors are tiles** with label and a count badge when something waits. No door has a count of zero shown as "0"; the badge simply disappears.
4. **Student layout is user-editable** (order, on/off, four shortcuts). Staff layouts are fixed per role in v1. **[NEW decision]** Editable layouts for staff wait until there is evidence they are wanted.
5. **Pull to refresh** everywhere data is live. Show "Updated 10:42" under the header when data is older than a minute.

### 2.4 Role switcher [NEW]

For a person with more than one role grant (DATA-FLOW D8): in Me, a "Viewing as" row opens a sheet listing their roles. Switching rebuilds the tab bar and Today for that role. The active role is always visible in Me and in the header's overflow. The app remembers the last role per device. **Never** merge two roles' doors into one Today.

### 2.5 Deep links and notifications

Every push opens the exact panel through `ref_type` + `ref_id` (DATA-FLOW §11): a request opens its detail; a circular opens in full; an alert opens the alert. If the user is signed out, sign in first, then land there. If the item is gone or not permitted, show "This is no longer available" and the parent list, never a blank screen.

### 2.6 Search [NEW, deferred]

Not in v1. Placeholder in IA: a search affordance in Notices (circulars) and Library Catalogue only, since those are the lists that grow.

## 3. Theme system as it affects layout

The PDF defines nine themes (Rays default, Glass, Soft, Brutal, Obsidian, Dawn, Blueprint, Tonal, Swiss), light/dark/system mode, accent (Saffron, Laurel, Indigo), text size 90% to 130% on top of the phone setting, and two densities (Comfortable, Compact).

| Rule | Detail |
|---|---|
| Theme changes only look | Colours, surfaces, shadows, type. Never words, order, or action (PDF §15.2) |
| Contrast gate | Every theme × mode × accent combination must pass contrast; a failing combination is fixed or not offered (PDF §15.1) |
| Touch targets | Minimum 44 × 44 pt in both densities; Compact reduces spacing, not target size |
| Text size 130% | No truncation of actions or status; lists wrap; tab labels shrink to two lines before truncating |
| Layout must survive | Wireframes below are validated at 130% text, Compact density, and the smallest supported width (360 dp) |
| Semantic colours | Four roles used in every theme: **live** (accent), **success**, **attention**, **blocking**. Meaning is never carried by colour alone (icon or text too) |
| Theme not stored on server | Saved on the phone per account (PDF §15.1, §15.3) |

## 4. Component library (build once)

Derived from the shared screens in `UI-FLOW-AUDIT.md` §3. Each has states: default, loading, empty, error, offline, no permission.

| Component | Purpose | Key behaviours |
|---|---|---|
| **StatusChip** | Request and item state | Text + icon + colour: Waiting, Approved, Declined, Ready, Closed, Blocked, Cleared, Proposed, Published |
| **RouteLine** | Who has it now | Steps with name/role, state, time; current step highlighted; used by every request type |
| **RequestCard** | Row in Requests and Approvals | Title, who, when, StatusChip, RouteLine mini |
| **Card** | Today building block | Header with "All ›" door, body, optional footer action |
| **StatTile** | Key figure | Number, label, optional trend and "as of" |
| **FilterChips** | List filters | Single-select row; scrolls horizontally; current count |
| **GroupedList** | Today / This week / Earlier; by month | Sticky group headers |
| **ActionBar** | Sticky footer on detail screens | Max two actions: primary right, secondary left; destructive uses its own style and confirmation |
| **ConfirmSheet** | Irreversible actions | Says what happens and to whom; default focus on cancel; used for accept club application, declare results, cancel exam, put on hold |
| **ReasonField** | Required reason | For corrections, lifts, declines (where required), cancellations; shows "Kept with the record" |
| **PrivateNote** | Private input | Lock icon + "Only [who] sees this" |
| **Roster** | Bulk marking | Row per person; default state preset; segmented A/L/OD; count footer; Save bar |
| **Stepper (Form flow)** | Multi-section forms | Sections on one scroll, summary before send |
| **EmptyState** | Explains absence | Icon, one-line reason, next action if any ("No requests yet. Ask for a gate pass.") |
| **OfflineBanner** | Non-blocking | "Offline · showing data from 10:42"; disappears on reconnect |
| **UnsetValue** | Unconfirmed rule | "To be confirmed by MREM" in place of a number |
| **Timeline** | History | Who, what, when; used for letters, holds, corrections, alerts |
| **Calendar** | Month + day list | Event categories as chips; today marker |
| **ScanFrame** | Camera viewfinder | Large target, torch toggle, result overlay |
| **VerdictPanel** | Scan result | Full-screen colour + icon + words: Valid, Not valid, Expired, Already out |
| **PersonRow** | People in lists | Avatar, name, roll or role, secondary info |
| **AttachmentPicker** | Photo for leave/OD | Camera or gallery; shows "Visible only to approvers" |
| **ReadReceiptList** | Sender view of a circular | Read / Not read tabs; "Remind unread" |
| **BadgeCount** | Waiting counts | Disappears at zero |
| **Toast / Undo** | Light confirmations | Used where an action is reversible (mark read, cancel request before decision) |

## 5. Interaction rules

| Situation | Rule |
|---|---|
| Irreversible actions | ConfirmSheet that states the effect. Only for: accept club application, decline club application (final), declare results, cancel exam, put on hold, lift hold, send circular to a large audience, publish award, resolve alert, send letter |
| Reversible actions | No confirmation; show Undo toast: cancel own request before decision, mark circular read, remove shortcut |
| Required reasons | Corrections, lifting a hold, cancelling an exam, declining a request where MREM's rule requires one. Reason field is part of the same screen, not a second dialog |
| Destructive style | Distinct style and position (left of primary); never the default focus |
| Forms | Prefill everything known; show "Goes to Prof. N. Kavitha" before sending; validate inline on blur; keep entered data on error; never clear on failed submit |
| Submit feedback | Optimistic "Sent" confirmation with the RouteLine showing the first step; then a "View request" action |
| Errors | Say what happened, what is safe, and what to do: "Couldn't send. Your request is saved on this phone. We'll send it when you're online." (only where the outbox applies) otherwise "Couldn't send. Try again." Never a code-only message |
| Loading | Skeletons for lists and cards; spinner only for button-level work. Content from cache shows immediately with "Updating…" |
| Empty states | Always explain (see components). Different copy for "nothing yet" and "nothing matches filter" |
| Offline | Writes that need the server are disabled with a reason, not hidden: "Needs a connection" |
| Permission | If a role cannot do something, the door is absent; a deep link to something not permitted shows "You don't have access to this" with the list |
| Back and cancel | Leaving a half-filled form asks to keep a draft where the form has drafts (news, opening, letter); otherwise discards silently for short forms |
| Haptics and sound | Light haptic on scan result and on submit; distinct stronger pattern for anti-ragging alert received; no sounds by default |
| Timeouts | Live Pass stays on until closed; screen stays awake while it is open (production) |
| Lists | Pull to refresh; paginate at 30 rows; sort stated ("Newest first", "Weakest first") |
| Notifications opt-in | Ask for notification permission after sign-in with a one-line reason; never on first launch before sign-in |

## 6. Key wireframes

Wireframes show structure at 360 dp. `[ ]` = button, `( )` = chip, `▸` = door.

### 6.1 Student Today

```
┌──────────────────────────────┐
│ Good morning, Sai       🔔 2 │
│ Wed, 9 Dec                   │
├──────────────────────────────┤
│ ⚠ Hold: Exams (See why ›)    │  only when a hold exists
├──────────────────────────────┤
│ NOW  Data Structures   12 min│  class now + minutes left
│ NEXT Lab  Room 204   11:50   │
│ [Timetable ›]                │
├──────────────────────────────┤
│ Attendance  82%              │
│ You can miss 4 more classes  │
│ Marked 11:19 by Prof. Kavitha│
│ [Subjects ›]                 │
├──────────────────────────────┤
│ Next exam: Mid-I in 9 days   │
│ [Exam desk ›]                │
├──────────────────────────────┤
│ Shortcuts (4)  [Edit]        │
│ [Gate pass][Leave/OD]        │
│ [Certificate][Appointment]   │
├──────────────────────────────┤
│ Requests in motion (1)       │
│  Gate pass · with mentor     │
├──────────────────────────────┤
│ Campus life ▸                │
│ Notices · this week          │
│ Thought of the day           │
└──────────────────────────────┘
│ Today Classes Req Notices Me │
```
States: no exam → "No exam scheduled"; no requests → card absent; offline → banner + "as of"; no class now → "Next: …" first.

### 6.2 Classes → Attendance

```
┌──────────────────────────────┐
│ ‹ Attendance                 │
│ 82%   ▓▓▓▓▓▓▓▓░░             │
│ Threshold 75% (UnsetValue if │
│ not set)                     │
│ You can miss 4 more classes  │
├──────────────────────────────┤
│ Weakest first                │
│ Maths III        68%  17/25  │
│ Prof. R. Kumar               │
│ ●●○●●●○●●○ ... strip         │
│ Data Structures  81%  ...    │
└──────────────────────────────┘
```
Strip legend always visible: present, absent, on duty, cancelled (shapes differ, not only colour).

### 6.3 Requests hub

```
┌──────────────────────────────┐
│ Requests                     │
│ Waiting 1 · Ready 0 · Closed 8│
│ Ask for                      │
│ [Gate pass][Leave/OD]        │
│ [Certificate][Appointment]   │
│ (All)(Passes)(Leave & OD)(Cert)│
│ Moving                       │
│ ┌──────────────────────────┐ │
│ │Gate pass · Family   ●─○─○│ │
│ │Goes to Prof. Kavitha     │ │
│ └──────────────────────────┘ │
│ Earlier · November           │
│ …                            │
└──────────────────────────────┘
```

### 6.4 Gate pass form (Form flow)

```
┌──────────────────────────────┐
│ ‹ Gate pass                  │
│ Goes to: Prof. N. Kavitha    │  prefilled, read-only
│ Back on campus               │
│ (30 min)(1 h)(2 h)(3 h)(Not returning)│
│ Back by 4:30 pm              │  computed, shown
│ Reason                       │
│ (Family)(Medical)(Official)(Other)│
│ 🔒 Note for your mentor      │
│ [text]  Only your mentor sees│
│ this. It never shows on the  │
│ pass or at the gate.         │
│                              │
│            [Send request]    │
└──────────────────────────────┘
```
Blocked states: monthly limit reached ("You've used 4 of 4 passes this month" if configured), hold active ("A hold is on your account. See why"), outside college hours, mentor not assigned ("No mentor is set yet. Visit the office.").

### 6.5 Live Pass (full screen)

```
┌──────────────────────────────┐
│ Sai Charan · DM25EC0412      │
│ II B.Tech · ECE · A          │
│ ┌──────────────┐             │
│ │              │  QR, large  │
│ │      ▓▓▓     │  moving     │
│ │              │  light      │
│ └──────────────┘             │
│ Pass code  K7QM              │
│ Valid 11:30 – 4:30 pm        │
│ ◷ 11:31:08 (ticking)         │
│ Works without signal         │
│ [Close]                      │
└──────────────────────────────┘
```
Brightness raised; screen stays on; no private reason shown. Expired state: whole panel dims, "Expired at 4:30 pm", QR removed. Revoked: "This pass was cancelled".

### 6.6 Mentor Approvals

```
┌──────────────────────────────┐
│ Approvals           (3)      │
│ (All)(Passes)(Leave & OD)    │
│ ┌──────────────────────────┐ │
│ │ Sai Charan · II ECE A    │ │
│ │ Gate pass · Medical      │ │
│ │ Today 11:30 – 4:30 pm    │ │
│ │ Attendance 82% · 1 pass  │ │  context [NEW per D9]
│ └──────────────────────────┘ │
└──────────────────────────────┘
Detail:
│ Student card (name, roll, att.) │
│ Request details + 🔒 note       │
│ Photo (leave/OD) 📎             │
│ Route: Student ● Mentor ○ HOD ○ │
│ [Decline]            [Approve]  │
│ Note to student (optional)      │
```
Rules: approve is one tap with no confirmation, because the student can still cancel the request afterwards. The exception is a "Not returning" pass, which shows a short confirmation since the student leaves for the day. Decline asks for a note if MREM requires one.

### 6.7 Mark attendance (Roster)

```
┌──────────────────────────────┐
│ ‹ Maths III · II ECE A · P3  │
│ 62 students · Everyone present│
│ ┌──────────────────────────┐ │
│ │ 01 Aditya R.   [P][A][L][OD]│
│ │ 02 Bhavana K.  [P][A][L][OD]│
│ │ ...                         │
│ └──────────────────────────┘ │
│ Present 59 · Absent 2 · Late 1│
│ [Save attendance]            │
└──────────────────────────────┘
```
Default: all P; only exceptions need taps. Search/jump by roll number; sticky count; on-hold students show a badge and cannot be set to P in exam/lab context. After save: Undo for 30 seconds, then correction requires a reason (ReasonField).

### 6.8 Guard Scan and Log

```
SCAN                              VERDICT (full screen)
┌──────────────────────────┐      ┌──────────────────────────┐
│ Scan a student's pass    │      │       ✓ VALID            │
│ ┌──────────────────────┐ │      │ Sai Charan  DM25EC0412   │
│ │   camera frame       │ │      │ II B.Tech ECE A          │
│ └──────────────────────┘ │      │ Pass K7QM · back by 4:30 │
│ Passes are checked on    │      │ Recorded: OUT 11:31      │
│ this phone, even offline │      │ [Scan next]              │
│ [Torch]   ⚡ Offline OK  │      └──────────────────────────┘
└──────────────────────────┘      Not valid / Expired / Already out use the same panel,
LOG: Out now (1) · Today's scans  with different icon, word and colour.
```
Verdict is readable at arm's length: large words, one-glance. Pending sync badge: "3 scans waiting to sync".

### 6.9 Notices and a circular

```
Notices   (Circulars) (Calendar)
Today
 ● Mid-I timetable — Exam Branch  10:12
This week
 …
Detail:
 Mid-I examinations: timetable
 From: Exam Branch · To: II B.Tech, all branches
 Body…  Attachments 📎
 [I've read this]     (only when required)
Sender view:
 Read 212 · Not read 58   [Remind unread]
```

### 6.10 Anti-ragging: Get help now

```
Student:                         Squad:
┌────────────────────────┐       ┌────────────────────────┐
│ Get help now           │       │ Open now (1)           │
│ Tell the anti-ragging  │       │ Student alert 11:42    │
│ squad on duty.         │       │ Location: Block B      │
│ [ Send alert ]         │       │ [I'm on my way]        │
│ National helpline: …   │       │ [Resolve…]             │
└────────────────────────┘       └────────────────────────┘
After send: "Alert sent 11:42. Prof. X is on the way." [I'm safe now]
```
Send needs one deliberate action: press and hold for a short time or a single confirm, to prevent accidental sends. **[NEW]** Both screens remain readable with no scrolling.

### 6.11 HOD Today (dashboard)

```
┌──────────────────────────────┐
│ CSE · Attendance 84%         │
│ Below 75%: 23 students ›     │
│ Sections: A 86 · B 83 · C 81 │
│ Waiting for you (5)          │
│  Letters returned (1)        │
│  Clearance (2) · Best Student│
│ Workspaces ▸ grid            │
│ [Attendance today][Absent today]│
│ [Defaulters][Examinations]   │
│ [Letters][Clearance][Insights]│
└──────────────────────────────┘
```

### 6.12 Principal Today

Same archetype as HOD but college-wide: attendance by department (list with bars), "Decisions waiting" (letters, awards), then the same workspace grid. Scope switcher is not needed; the Principal sees the college. Drill-down goes department → year → section.

### 6.13 Library Circulation

```
┌──────────────────────────────┐
│ Circulation                  │
│ (Visit)(Issue)(Return)       │
│ [Scan ID]  or  roll no [____]│
│ Student card after scan      │
│ → Visit recorded ✓           │
│ Issue: scan copy label → Due │
└──────────────────────────────┘
```
Desk speed matters: after each action, return to the scan state automatically; running count at the top.

### 6.14 Exam Branch: plan an exam (Form flow with stages)

Stages shown as a progress strip: Draft → Seated → Published → Conducted → Results → Declared. Each stage is one screen with its own primary action. Declare requires ConfirmSheet and is disabled with an explanation while mark changes are undecided: "2 mark changes need a decision."

### 6.15 Letters (writer and Principal)

Writer: list with state chips, detail with Timeline (versions, decisions, notes), "Edit and resend" on Returned. Principal: inbox sorted oldest first, detail with Approve / Return with note / Reject; Return and Reject require a note.

### 6.16 Clubs

Student: list of clubs → club page (what, when, who) → openings → apply (answers). President: Manage club with Openings, Applicants (oldest first), Accept/Decline (ConfirmSheet, final), Edit page, Preview as student.

### 6.17 Parent Today

Child switcher at top when there is more than one ward ("Sai ▾"). Switching changes Today, Fees and Meetings content, and all show the child's name in the header. Hold banner uses the child's name.

### 6.18 Settings and Customise

Settings → Customise (theme grid with live preview thumbnails, mode, accent, effects, text size, density, "Reset to Rays"); Motion (Phone/Always on/Reduced); Today sections (reorder arrows plus switches, shortcuts with 4-max rule, "Reset Today layout"). A preview of Today updates as the user changes options.

## 7. State catalogue

Every panel must define these. Reviewers use this as a checklist.

| State | Pattern | Example copy |
|---|---|---|
| Loading first time | Skeleton of the real layout | none |
| Loading with cache | Show cached; "Updating…" | none |
| Empty, nothing yet | EmptyState with next action | "No requests yet. Ask for a gate pass." |
| Empty, filtered | EmptyState with "Clear filter" | "No leave requests. Clear filter." |
| Offline, cached | OfflineBanner + "as of" | "Offline · showing data from 10:42" |
| Offline, no cache | Full-panel message + retry | "Connect once to load this." |
| Error, retryable | Inline message + Try again | "Couldn't load. Try again." |
| Error, blocking | Plain reason and who to contact | "Your account is locked. Visit the admin office." |
| No permission | Reason + list | "You don't have access to this." |
| Unset rule | UnsetValue | "To be confirmed by MREM" |
| Pending sync | Chip on the item | "Waiting to send" |
| Stale pass | Dim + reason | "Expired at 4:30 pm" |
| Partial data | Name the missing piece | "Your CGPA hasn't been imported yet" |
| Hold | Banner + reasons | "Exams on hold: attendance 68%" |
| Conflict | Plain description + options | "This was already decided by Prof. K." |

## 8. Accessibility

| Area | Requirement |
|---|---|
| Screen readers | Every control labelled; lists announce group and position; StatusChip and RouteLine read as sentences ("Gate pass, waiting for mentor Prof. Kavitha, step 2 of 3") |
| Focus order | Visual order; after a modal or ConfirmSheet closes, focus returns to the trigger |
| Text size | Up to 130% of the phone setting; no clipping; test at 130% and Compact |
| Contrast | Every theme meets the contrast gate; focus rings visible in all themes |
| Colour independence | Status and attendance use icon or text as well as colour |
| Touch targets | 44 × 44 pt minimum |
| Motion | Motion setting honours "Reduced"; Live Pass moving light is a decorative proof-of-liveness and has a text clock as well; no flashing above 3 per second |
| Forms | Visible labels, not only placeholders; errors linked to fields and announced |
| Timing | No action depends on speed except the anti-ragging "send"; Live Pass never auto-closes |
| Language | Plain English at about grade 8; no unexplained abbreviations except those students use daily (OD, HOD, IQAC explained in help) |
| Testing | Screen-reader pass (TalkBack and VoiceOver) on Today, Requests, Gate pass, Approvals, Roster, Scan before pilot |

## 9. Content and copy rules

1. **Say it like a person at the college would.** "Goes to Prof. N. Kavitha", not "Assigned approver".
2. **Name the actor and the time** in every status: "Approved by Prof. Kavitha at 11:20 am".
3. **Buttons are verbs that say what happens:** "Send request", "Mark as read", "Put on hold", "Declare results". Never "Submit" or "OK".
4. **Explain every blank** (see state catalogue).
5. **No blame in errors.** Say what happened and what is safe.
6. **Sensitive words stay off lock screens and cards that may be glanced at** (reasons, marks, medical).
7. **Unset values:** the fixed phrase "To be confirmed by MREM".
8. **Dates and times:** day-first, 12-hour with am/pm, IST implied; "Today", "Tomorrow", then the date.
9. **One word per concept:** *Request* (not "application" for passes), *Notice* for circulars and calendar, *Mentor* for faculty who approves, *Pass* for gate pass.
10. **Telugu and Hindi** later: strings are externalised from day one, no text baked into images.
11. **No stuttering copy:** the same word is not repeated in adjacent elements (title and button, label and value).

## 10. Notification UX

| Aspect | Rule |
|---|---|
| Lock-screen text | From the notification catalogue (DATA-FLOW §11); no names, reasons, marks, amounts |
| Grouping | Group by type; Android channels per type so users can mute categories (Approvals, Notices, Exams, Fees, Safety) |
| Safety channel | Cannot be muted; highest priority |
| Quiet hours | User-set; non-urgent held until after; urgent bypasses |
| Actions | No inline approve/decline from the notification in v1 (security); tap opens the exact panel [decision U4] |
| In-app centre | Bell lists everything with unread dot; mark all read; each item deep links |
| Permission prompt | After sign-in with explanation; if denied, a quiet reminder in Me → Settings, never a nag |

## 11. Onboarding and first run

1. Install → launch film (skippable after first play) → seal scene.
2. Sign in (one screen, three tabs). Helper under each field: "Roll number looks like DM25EC0412".
3. First time only: a three-card orientation ("This is Today", "Ask for things in Requests", "Everything you're waiting for shows a number") with Skip.
4. Ask for notification permission with a clear reason.
5. Students: "Introduce yourself" prompt on Today at semester start (three short questions, optional, private).
6. Staff: a role-specific one-card tip pointing at the door they will use most (Approvals for mentors, Scan for guards, Circulation for library).
7. Parents: confirm the linked child(ren), then land on Today.
8. Failure paths: wrong password (rate-limited message, "Reset" link), locked, no network on first sign-in ("Connect once to sign in"), account not found ("Visit the admin office").

## 12. Admin console UX [NEW]

Because heavy entry does not belong on a phone (ARCHITECTURE §7). Web, desktop-first, keyboard friendly.

| Area | Key UX |
|---|---|
| Import centre | Step bar: Upload → Check → Review changes → Commit. Errors table with row, column, plain-language fix, and a "download errors" file. Dry run is mandatory before Commit. Shows what will be added, changed, removed with counts |
| Settings | One page per rule family; each setting shows current value, who set it, when, and an "Unset" state; changes show an impact preview ("Changing threshold from 75% to 70% affects 41 students") and require a reason |
| People | Search by roll or employee ID; roles and capabilities as chips; issue parent code with print/share |
| Squad and duty | Roster editor; today's on-duty list highlighted |
| Audit viewer | Filter by actor, entity, date; exports |
| Safety nets | Every destructive action shows count and asks to type the count or the word to confirm |

## 13. Wireframe and prototype inventory

Each row is a design deliverable. Archetype numbers refer to section 2.2.

| Priority | Panels | Archetype | Sprint needed |
|---|---|---|---|
| P0 | Sign-in, seal scene, onboarding | Form | 1 |
| P0 | Student Today, Timetable, Attendance | 1, 2, 6 | 2–3 |
| P0 | Requests hub, Gate pass, Leave/OD, Certificate, Appointment, Request detail | 2, 3, 4 | 4, 7 |
| P0 | Live Pass, ID card | 8 | 5 |
| P0 | Mentor Approvals + detail | 2, 3 | 4 |
| P0 | Guard Scan, Verdict, Log | 8, 2 | 5 |
| P0 | Notices (list, circular, calendar), Notification centre | 2, 3, 7 | 6 |
| P0 | Get help now, Squad alerts | 8, 2 | 8 |
| P0 | Me, Settings, Customise | Form / 2 | 1–2 |
| P0 | Admin console: import, settings, people | web | 2 |
| P1 | Mark attendance (Roster), HOD Today, Absent today, Defaulters, holds | 5, 6 | 9 |
| P1 | Exam Branch flow, hall ticket, results | 4, 5 | 10 |
| P1 | Parent Today, Fees, Meetings | 1, 2, 4 | 11 |
| P1 | Principal Today, Letters, Best Student, Insights | 6, 3 | 11 |
| P1 | Library, T&P, Clearance | 2, 4, 8 | 12 |
| P1 | Clubs, President tools, Campus news, Grievances | 2, 4 | 13 |
| P2 | Quiz, bus pass, etc. | various | 16+ |

Process: low-fi in grayscale first → review with 5 students, 3 mentors, the guard and the Administration staff → fix → apply Rays theme → test at 130% text and Compact → hand off with the component states.

## 14. Usability testing plan

| Test | Who | Task | Pass |
|---|---|---|---|
| T1 First-time orientation | 5 students | Find tomorrow's first class and how many classes you can miss | Under 20 s, no help |
| T2 Gate pass | 5 students + 3 mentors | Student requests, mentor approves, student shows pass | All complete without help; mentor decision under 20 s |
| T3 Offline pass | Guard + 3 students | Airplane mode scan | 100% verdicts under 1 s; tampered code refused |
| T4 Attendance marking | 3 faculty | Mark a 60-student period | Under 45 s; zero accidental absences |
| T5 Circular | 3 faculty, 5 students | Send, read, check receipts | Sender finds unread list in under 10 s |
| T6 Anti-ragging | 5 students, 3 squad | Send and respond | Send in under 5 s; no accidental sends in 20 trials |
| T7 130% text | All | Repeat T1–T2 at 130% | No clipped actions |
| T8 Screen reader | 2 users | T1, T2 with TalkBack | Completed |
| T9 Parent | 3 parents | Find child's attendance; pay a due | Completed |
| T10 Admin import | 2 office staff | Import a timetable with 5 planted errors | All errors found and fixed |

Metrics to record: task time, errors, taps, comprehension quotes. Findings update this document and the sprint backlog.

## 15. Open UX questions

| # | Question | Impact |
|---|---|---|
| X1 | Staff Today layout: fixed, or let staff reorder doors? | Settings scope |
| X2 | Should the mentor see more student context (recent absences, previous passes) before approving? Proposed minimal set in 6.6 | Approvals |
| X3 | How is "press and hold to send" best protected against accidental alerts yet fast in distress? Test T6 decides | Safety UX |
| X4 | Does MREM want a dark theme as default at night (Dawn theme follows the day)? | Theme defaults |
| X5 | Native Telugu and Hindi strings: when, and for which roles first? | Content, font choice |
| X6 | Tablet layout for staff (Principal, Exam Branch)? | Responsive scope |
| X7 | Guard device: dedicated phone or personal? Needs larger text and a lock-to-app option | Guard UX |
| X8 | Should parents be able to message staff, or only book meetings? PDF shows booking only | Parent scope |
| X9 | Help and support: in-app FAQ per role, or office contact only? | Onboarding |

## 16. How this connects to the build

| This document | Feeds |
|---|---|
| §2.2 archetypes, §4 components | `packages/ui` and `apps/mobile/src/shared` (ARCHITECTURE §4, §5.1) |
| §6 wireframes, §13 inventory | Design tickets per sprint (SPRINT-PLAN) |
| §7 state catalogue | Component test cases (ARCHITECTURE §12) |
| §8 accessibility, §14 tests | Definition of done per sprint |
| §12 admin console | `apps/admin` |
