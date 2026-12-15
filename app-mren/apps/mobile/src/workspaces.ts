import type { Role } from '@mren/core';
import type { IconName } from '@mren/ui';

/**
 * Every workspace in the original app, by role (audit parts 3 to 14).
 * `href` is set once the screen is built; otherwise the door opens a "planned for Sprint N" page.
 */
export interface Workspace { title: string; icon: IconName; sprint: number; href?: string; audit: string }

const w = (title: string, icon: IconName, sprint: number, audit: string, href?: string): Workspace => ({ title, icon, sprint, audit, href });

export const CAMPUS_LIFE: Workspace[] = [
  w('Clubs', 'flag', 13, '3.24'), w('Class tests', 'edit-3', 10, '3.21'), w('My exams', 'calendar', 10, '3.22', '/classes?view=exams'),
  w('Semester recap', 'bar-chart-2', 13, '3.23'), w('Opportunities', 'briefcase', 12, '3.26'), w('Campus news', 'file-text', 13, '3.27'),
  w('Talk of the day', 'message-circle', 13, '3.28'), w('Hall of Fame', 'award', 13, '3.17'), w('Teaching feedback', 'star', 13, '3.18'),
  w('My introduction', 'smile', 13, '3.20'), w('My ratings', 'thumbs-up', 13, '3.30'), w('Get help now', 'shield', 8, '14.4'),
  w('Grievances', 'message-square', 13, '14.1'),
];

export const WORKSPACES: Record<Role, Workspace[]> = {
  student: CAMPUS_LIFE,
  parent: [w("Child's day", 'sun', 11, '4.1', '/today'), w('Book a meeting', 'users', 11, '4.2'), w('Pay dues', 'file-text', 11, '4.3', '/fees'),
    w('Consent for a visit', 'check-circle', 11, '4.5'), w('Library alerts', 'book', 12, '4.6'), w('Registrations', 'clipboard', 12, '4.7'), w('Certificate requests', 'award', 7, '4.8')],
  faculty: [w('Approvals', 'check-square', 4, '5.2', '/approvals'), w('Mark attendance', 'user-check', 9, '5.4', '/today'), w('Class tests', 'edit-3', 10, '5.5'),
    w('Student ratings', 'thumbs-up', 13, '5.6'), w('Your evaluations', 'star', 13, '5.7'), w('Follow-ups', 'phone', 9, '5.8'), w('Shared reflections', 'feather', 13, '5.9'),
    w('Faculty notices', 'flag', 6, '5.10', '/notices'), w('Library alerts', 'book', 12, '5.11'), w('Your audits', 'clipboard', 13, '5.12')],
  hod: [w('Attendance today', 'user-check', 9, '6.2'), w('Absent today', 'user-x', 9, '6.3'), w('Class test results', 'edit-3', 10, '6.4'),
    w('Faculty notices', 'flag', 6, '6.5', '/notices'), w('FDPs, papers, audits', 'clipboard', 13, '6.6'), w('Examinations', 'calendar', 10, '6.7'),
    w('Best Student', 'award', 11, '6.8'), w('Letters', 'mail', 11, '6.9'), w('Clearance', 'check-circle', 7, '6.10'), w('Library alerts', 'book', 12, '6.11'),
    w('Ratings and concerns', 'thumbs-up', 13, '6.12'), w('Insights', 'bar-chart-2', 11, '6.13'), w('Your evaluations', 'star', 13, '6.14'), w('Incidents', 'alert-octagon', 8, '6.15')],
  principal: [w('Institute attendance', 'user-check', 9, '7.2'), w('Absent today', 'user-x', 9, '7.3'), w('Letters for decision', 'mail', 11, '7.4'),
    w('Best Student', 'award', 11, '7.5'), w('Insights', 'bar-chart-2', 11, '7.6'), w('Thought of the day', 'sun', 13, '7.7'), w('Club Presidents', 'flag', 13, '7.8'),
    w('Exams and tests', 'calendar', 10, '7.9'), w('Grievances', 'message-square', 13, '14.3'), w('Defaulters and holds', 'lock', 9, '14.6')],
  chairman: [w('Insights', 'bar-chart-2', 11, '8.2'), w('Grievances', 'message-square', 13, '14.3')],
  admin: [w('Campus news review', 'file-text', 13, '9.3'), w('Thought of the day', 'sun', 13, '9.4'), w('Faculty notices', 'flag', 6, '9.5', '/notices'),
    w('Best Student notices', 'award', 11, '9.6'), w('Accounts, hostel, transport', 'check-circle', 7, '9.7'), w('Letters', 'mail', 11, '9.8'),
    w('Club Presidents', 'flag', 13, '9.9'), w('Certificates queue', 'award', 7, '3.9')],
  exam: [w('Exam plan to result', 'calendar', 10, '10.3'), w('Final no-dues', 'check-circle', 12, '10.4'), w('Certificate fees and timing', 'file-text', 12, '10.5'),
    w('Letters', 'mail', 11, '10.6')],
  library: [w('Circulation', 'repeat', 12, '11.2', '/circulation'), w('Catalogue and shelves', 'search', 12, '11.3', '/catalogue'),
    w('Required visits', 'check-square', 12, '11.5'), w('New arrivals', 'book', 12, '14.8'), w('Outdated stock', 'archive', 12, '14.9'), w('Staff visits', 'users', 12, '14.10')],
  tnp: [w('Opportunities', 'briefcase', 12, '12'), w('Eligibility', 'filter', 12, '12'), w('Registrations', 'clipboard', 12, '12'), w('Placement no-dues', 'check-circle', 12, '12')],
  guard: [w('Scan', 'maximize', 5, '13.1', '/scan'), w('Log', 'list', 5, '13.2', '/log')],
};

export const soonHref = (x: Workspace) => x.href ?? `/soon?title=${encodeURIComponent(x.title)}&sprint=${x.sprint}&audit=${x.audit}`;
