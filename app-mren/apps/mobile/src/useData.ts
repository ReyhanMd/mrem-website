import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { useSession } from './session';
import { readJson, writeJson } from './store';

interface Cached<D> { data: D; asOf: string }

/**
 * Read from the server each time the screen comes into view; keep a copy; fall back to the
 * copy when there is no signal. `notBuilt` is true when the server does not have this route yet.
 */
export function useData<D>(key: string, load: () => Promise<D>) {
  const { signOut } = useSession();
  const loader = useRef(load);
  loader.current = load;
  const [state, setState] = useState<{ data: D | null; asOf: string | null; offline: boolean; error: string | null; notBuilt: boolean; loading: boolean }>(
    { data: null, asOf: null, offline: false, error: null, notBuilt: false, loading: true });

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await loader.current();
      const asOf = new Date().toISOString();
      setState({ data, asOf, offline: false, error: null, notBuilt: false, loading: false });
      await writeJson(`cache:${key}`, { data, asOf });
    } catch (e: any) {
      if (e.status === 401) return void signOut();
      const saved = e.status === 0 ? await readJson<Cached<D>>(`cache:${key}`) : null;
      setState({ data: saved?.data ?? null, asOf: saved?.asOf ?? null, offline: !!saved, error: saved ? null : e.message, notBuilt: e.status === 404, loading: false });
    }
  }, [key, signOut]);

  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));
  return { ...state, refresh };
}
