export const ROLES = ['student','parent','faculty','hod','principal','chairman','admin','exam','library','tnp','guard'] as const;
export type Role = (typeof ROLES)[number];

export type TabId = 'today'|'classes'|'requests'|'notices'|'me'|'approvals'|'meetings'|'fees'|'circulation'|'catalogue'|'scan'|'log';

export const TAB_LABEL: Record<TabId, string> = {
  today: 'Today', classes: 'Classes', requests: 'Requests', notices: 'Notices', me: 'Me', approvals: 'Approvals',
  meetings: 'Meetings', fees: 'Fees', circulation: 'Circulation', catalogue: 'Catalogue', scan: 'Scan', log: 'Log',
};

/** Tab bars per role, UI-FLOW-AUDIT section 1.4. */
export const TABS: Record<Role, readonly TabId[]> = {
  student: ['today','classes','requests','notices','me'],
  parent: ['today','meetings','fees','notices','me'],
  faculty: ['today','approvals','meetings','notices','me'],
  hod: ['today','meetings','notices','me'],
  principal: ['today','meetings','notices','me'],
  chairman: ['today','notices','me'],
  admin: ['today','notices','me'],
  exam: ['today','notices','me'],
  library: ['today','circulation','catalogue','notices','me'],
  tnp: ['today','notices','me'],
  guard: ['scan','log','me'],
};

export const ROLE_LABEL: Record<Role, string> = {
  student: 'Student', parent: 'Parent', faculty: 'Faculty', hod: 'Head of Department', principal: 'Principal',
  chairman: 'Chairman', admin: 'Administration', exam: 'Examination Branch', library: 'Library',
  tnp: 'Training and Placement', guard: 'Guard',
};

export const homeTab = (role: Role): TabId => TABS[role][0]!;
