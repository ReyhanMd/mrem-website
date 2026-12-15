import type { Period, Role, Setting } from '@mren/core';

export class ApiError extends Error {
  status: number; // 0 means the server could not be reached
  constructor(status: number, message: string) { super(message); this.status = status; }
}

export interface Me { name: string; role: Role; roles: Role[]; roll_no: string | null; employee_id: string | null; department: string | null; section: string | null }
export interface IdCard { id: string; name: string; roll_no: string; department: string; section: string | null; validOn: string; token: string; publicKey: string }

export function createClient(baseUrl: string, getToken: () => string | null) {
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
    if (!res.ok) throw new ApiError(res.status, data.error ?? 'Something went wrong');
    return data as T;
  }
  return {
    request,
    login: (kind: string, login: string, password: string) =>
      request<{ token: string; role: Role; roles: Role[]; name: string }>('/auth/login', { kind, login, password }),
    logout: () => request('/auth/logout', {}),
    switchRole: (role: Role) => request('/auth/role', { role }),
    me: () => request<Me>('/me'),
    timetable: (date: string) => request<{ date: string; periods: Period[] }>(`/timetable?date=${date}`),
    idCard: () => request<IdCard>('/id-card'),
    settings: () => request<Setting[]>('/settings'),
  };
}
