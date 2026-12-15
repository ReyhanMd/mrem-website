import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { createDemoClient, createHttpClient, type CampusApi, type Me, type Role } from '@mren/api';
import { DEFAULT_PREFS, ThemeProvider, type Prefs } from '@mren/ui';
import { clearCache, readJson, secure, writeJson } from './store';

/** Demo build: the whole app on fake data, with View as. Never in a store build. */
export const DEMO = process.env.EXPO_PUBLIC_DEMO === '1';
const API = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:4000';
let token: string | null = null;
export const api: CampusApi = DEMO ? createDemoClient() : createHttpClient(API, () => token);

interface Session {
  ready: boolean;
  me: Me | null;
  signIn: (kind: string, login: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  switchRole: (role: Role) => Promise<void>;
  prefs: Prefs;
  setPrefs: (p: Prefs) => void;
}
const Ctx = createContext<Session | null>(null);
export const useSession = () => useContext(Ctx)!;

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [prefs, setPrefsState] = useState<Prefs>(DEFAULT_PREFS);
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const account = me?.roll_no ?? me?.employee_id ?? me?.name;

  const drop = useCallback(async () => {
    token = null;
    setMe(null);
    await secure.remove('token');
    await clearCache();
  }, []);

  const loadMe = useCallback(async () => {
    const fresh = await api.me();
    setMe(fresh);
    await writeJson('cache:me', fresh);
    if (DEMO) await secure.set('token', `demo-${fresh.role}`);
  }, []);

  useEffect(() => {
    (async () => {
      token = await secure.get('token');
      if (token) {
        try {
          // The demo keeps its state in memory; signing in again restores the role after a reload.
          if (DEMO) await api.login('demo', token.replace(/^demo-/, ''), '');
          await loadMe();
        } catch (e: any) {
          if (e.status === 401 || DEMO) await drop();
          else setMe(await readJson<Me>('cache:me')); // offline start
        }
      }
      setReady(true);
    })();
  }, [drop, loadMe]);

  // The theme is kept on the phone, per account.
  useEffect(() => {
    readJson<Prefs>(`prefs:${account ?? ''}`).then((p) => setPrefsState({ ...DEFAULT_PREFS, ...p }));
  }, [account]);

  const value = useMemo<Session>(() => ({
    ready, me, prefs,
    setPrefs: (p) => { setPrefsState(p); writeJson(`prefs:${account ?? ''}`, p); },
    signIn: async (kind, login, password) => {
      await clearCache();
      const s = await api.login(kind, login, password);
      token = s.token;
      await secure.set('token', s.token);
      await loadMe();
    },
    signOut: async () => { await api.logout().catch(() => {}); await drop(); },
    switchRole: async (role) => { await api.switchRole(role); await clearCache(); await loadMe(); },
  }), [ready, me, prefs, account, drop, loadMe]);

  return <Ctx.Provider value={value}><ThemeProvider prefs={prefs} system={system}>{children}</ThemeProvider></Ctx.Provider>;
}
