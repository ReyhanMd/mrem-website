import type { Role } from '@mren/core';
import type { IconName } from '@mren/ui';

/**
 * Every workspace in the original app, by role, with the line under its name (audit parts 3 to 14).
 * `href` is set once the screen is built; otherwise the door opens a "planned for Sprint N" page.
 */
export interface Workspace { title: string; hint: string; icon: IconName; sprint: number; audit: string; href?: string }

const w = (title: string, hint: string, icon: IconName, sprint: number, audit: string, href?: string): Workspace => ({ title, hint, icon, sprint, audit, href });

const LETTERS = w('Letters to the Principal', 'Confidential, with every version kept', 'mail', 11, '6.9');
const NO_DUES = (hint: string, audit: string) => w('No-dues clearance', hint, 'check-circle', 12, audit);
const FACULTY_NOTICES = w('Faculty notices', 'Send notices to faculty, see who read them', 'flag', 6, '6.5', '/notices');
const BEST = w('Best Student', 'Propose, approve, publish and notify', 'award', 11, '6.8');
const THOUGHT = w('Thought of the day', 'Schedule the thought students see on Today', 'sun', 13, '7.7');
const ATTENDANCE_TODAY = w('Attendance today', 'Before and after lunch, by section', 'user-check', 9, '6.2');
const ABSENT = w('Absent today and follow-ups', 'Start, assign and track follow-ups', 'user-x', 9, '6.3');
const CLASS_TESTS = w('Class test results', 'Assigned, submitted, graded and the spread', 'edit-3', 10, '6.4');
const FDP = w('FDPs, papers and audits', 'Faculty development and audit progress', 'clipboard', 13, '6.6');
const INSIGHTS = w('Insights', 'Ratings by branch, year and rater', 'bar-chart-2', 11, '7.6');

export const CAMPUS_LIFE: Workspace[] = [
  w('Clubs', 'Join a student club', 'flag', 13, '3.24'), w('Class tests', 'Practice tests from your teachers', 'edit-3', 10, '3.21'),
  w('My exams', 'Hall ticket, seat and room', 'calendar', 10, '3.22', '/classes?view=exams'), w('Semester recap', 'Your term in one page', 'bar-chart-2', 13, '3.23'),
  w('Opportunities', 'Placements and internships you can apply for', 'briefcase', 12, '3.26'), w('Campus news', 'Stories from around MREM', 'file-text', 13, '3.27'),
  w('Talk of the day', 'One question, the whole campus answers', 'message-circle', 13, '3.28'), w('Hall of Fame', "The term's awards", 'award', 13, '3.17'),
  w('Teaching feedback', 'Rate this term’s teaching, anonymously', 'star', 13, '3.18'), w('My introduction', 'A short note your mentor reads', 'smile', 13, '3.20'),
  w('My ratings', 'How faculty rated your discipline and behaviour', 'thumbs-up', 13, '3.30'), w('Get help now', 'Reach the counsellor or campus security', 'shield', 8, '14.4'),
  w('Grievances', 'Raise a concern in confidence', 'message-square', 13, '14.1'),
];

export const WORKSPACES: Record<Role, Workspace[]> = {
  student: CAMPUS_LIFE,
  parent: [w("Child's day", 'Classes, attendance and passes today', 'sun', 11, '4.1', '/today'), w('Book a meeting', 'With the mentor or HOD', 'users', 11, '4.2', '/meetings'),
    w('Pay dues', 'Fees due and paid', 'file-text', 11, '4.3', '/fees'), w('Consent for a visit', 'Answer industry visit requests', 'check-circle', 11, '4.5'),
    w('Library alerts', 'Books due and overdue', 'book', 12, '4.6'), w('Registrations', 'Placement drives your child joined', 'clipboard', 12, '4.7'),
    w('Certificate requests', 'Bonafide and other certificates', 'award', 7, '4.8')],
  faculty: [w('Approvals', 'Gate passes, leave and on duty from your mentees', 'check-square', 4, '5.2', '/approvals'),
    w('Class tests', 'Set, collect and grade', 'edit-3', 10, '5.5'), w('Student ratings', 'Discipline and behaviour, once a month', 'thumbs-up', 13, '5.6'),
    w('Your evaluations', 'How your own work was evaluated, month by month', 'star', 13, '5.7'), w('Follow-ups', 'Absences your HOD asked you to follow up', 'phone', 9, '5.8'),
    w('Shared reflections', 'Notes students chose to share with you', 'feather', 13, '5.9'), FACULTY_NOTICES,
    w('Library alerts', 'Students who missed a library window', 'book', 12, '5.11'), w('Your audits', 'Audits assigned to you', 'clipboard', 13, '5.12')],
  hod: [ATTENDANCE_TODAY, ABSENT, CLASS_TESTS, FACULTY_NOTICES, FDP, w('Examinations', 'Exams in your department, moderation to decide', 'calendar', 10, '6.7'),
    BEST, LETTERS, NO_DUES('Department labs: clear or block', '6.10'), w('Library alerts', 'Students who missed a library window', 'book', 12, '6.11'),
    w('Rating concerns', 'Concerns students raised in your department', 'thumbs-up', 13, '6.12'), w('Insights', 'Ratings in your department by year and rater', 'bar-chart-2', 11, '6.13'),
    w('Your evaluations', 'How your own work was evaluated, month by month', 'star', 13, '6.14'), w('Faculty incidents', 'Confidential reports and reviews', 'alert-octagon', 8, '6.15')],
  principal: [ATTENDANCE_TODAY, ABSENT, w('Letters', 'Confidential letters for your decision', 'mail', 11, '7.4'), BEST, INSIGHTS, CLASS_TESTS, FDP,
    w('Examinations', 'Every exam, moderation to decide', 'calendar', 10, '7.9'), FACULTY_NOTICES, THOUGHT,
    w('Training and Placement', 'Opportunities and registrations', 'briefcase', 12, '12'), NO_DUES('Every final-clearance request', '14.6')],
  chairman: [INSIGHTS],
  admin: [w('Campus news to review', 'Publish, return or decline student stories', 'file-text', 13, '9.3'), THOUGHT, FACULTY_NOTICES, BEST,
    NO_DUES('Accounts, hostel and transport', '9.7'), LETTERS, w('Club Presidents', 'Appoint a President for each club', 'flag', 13, '9.9')],
  exam: [w('Examinations', 'Plan, seat, staff, conduct and declare', 'calendar', 10, '10.3'), NO_DUES('Issue the final clearance', '10.4'),
    w('Certificate fees and timing', 'What students pay and when to expect it', 'file-text', 12, '10.5'), LETTERS],
  library: [w('Library windows', 'Set a window, check it, alert once', 'clock', 12, '11.5'), NO_DUES('Library: clear or block', '14.7'), LETTERS],
  tnp: [w('Training and Placement', 'Draft, publish, follow registrations', 'briefcase', 12, '12'), NO_DUES('Training and Placement: clear or block', '12'), LETTERS],
  guard: [w('Scan', 'Check a pass at the gate', 'maximize', 5, '13.1', '/scan'), w('Log', 'Who is out of campus now', 'list', 5, '13.2', '/log')],
};

export const soonHref = (x: Workspace) => x.href ?? `/soon?title=${encodeURIComponent(x.title)}&sprint=${x.sprint}&audit=${x.audit}`;
