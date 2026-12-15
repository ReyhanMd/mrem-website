import type { CampusApi } from './contract.ts';

export class ApiError extends Error {
  /** 0: server unreachable. 404: route not built yet on the server. */
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

const q = (params: Record<string, string | undefined>) => {
  const s = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => e[1] !== undefined)).toString();
  return s ? `?${s}` : '';
};

export function createHttpClient(baseUrl: string, getToken: () => string | null): CampusApi & { raw: <T>(path: string, body?: unknown, method?: string) => Promise<T> } {
  async function request<T>(path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
    const token = getToken();
    let res: Response;
    try {
      res = await fetch(baseUrl + path, {
        method,
        headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new ApiError(0, 'Cannot reach the server');
    }
    const data = await res.json().catch(() => ({}));
    if (res.status === 404 && data.error === 'Not found') throw new ApiError(404, 'This part is not on the server yet');
    if (!res.ok) throw new ApiError(res.status, data.error ?? 'Something went wrong');
    return data as T;
  }
  const get = <T>(path: string) => request<T>(path);
  const post = <T>(path: string, body: unknown = {}) => request<T>(path, body);
  const id = encodeURIComponent;

  return {
    raw: request,
    login: (kind, login, password) => post('/auth/login', { kind, login, password }),
    logout: () => post('/auth/logout'),
    switchRole: (role) => post('/auth/role', { role }),
    me: () => get('/me'),
    timetable: (date) => get(`/timetable${q({ date })}`),
    idCard: () => get('/id-card'),
    settings: () => get('/settings'),

    attendance: (student) => get(`/attendance${q({ student })}`),
    roster: (period, date) => get(`/roster${q({ period, date })}`),
    saveAttendance: (input) => post('/attendance/marks', input),
    departmentAttendance: (date) => get(`/attendance/department${q({ date })}`),

    askRules: () => get('/requests/rules'),
    requests: () => get('/requests'),
    request: (r) => get(`/requests/${id(r)}`),
    askGatePass: (input) => post('/requests/gate-pass', input),
    askLeave: (input) => post('/requests/leave', input),
    askCertificate: (input) => post('/requests/certificate', input),
    cancelRequest: (r) => post(`/requests/${id(r)}/cancel`),
    approvals: () => get('/approvals'),
    decide: (r, decision, note) => post(`/approvals/${id(r)}`, { decision, note }),

    pass: (p) => get(`/passes/${id(p)}`),
    gateKeys: () => get('/gate/keys'),
    syncScans: (events) => post('/gate/scans', { events }),
    gateLog: () => get('/gate/log'),

    circulars: () => get('/notices'),
    circular: (c) => get(`/notices/${id(c)}`),
    acknowledge: (c) => post(`/notices/${id(c)}/read`),
    calendar: (month) => get(`/calendar${q({ month })}`),
    notifications: () => get('/notifications'),
    markNotificationsRead: () => post('/notifications/read'),

    exams: () => get('/exams/mine'),
    fees: (student) => get(`/fees${q({ student })}`),
    thought: () => get('/thought'),
    hold: (student) => get(`/holds/mine${q({ student })}`),
    wards: () => get('/wards'),
    pulse: () => get('/dashboard/pulse'),
    examsAhead: () => get('/exams/ahead'),
    certificateQueue: () => get('/certificates/queue'),
    libraryDesk: () => get('/library/desk'),
  };
}
