import { useCallback, useEffect, useState } from 'react';
import type { ApiError } from '@mren/api';
import { useSession } from './session';
import { readJson, writeJson } from './store';

interface Cached<D> { data: D; asOf: string }

/** Read from the server; keep a copy; fall back to the copy when there is no signal. */
export function useData<D>(key: string, load: () => Promise<D>) {
  const { signOut } = useSession();
  const [state, setState] = useState<{ data: D | null; asOf: string | null; offline: boolean; error: string | null; loading: boolean }>(
    { data: null, asOf: null, offline: false, error: null, loading: true });

  const refresh = useCallback(async () => {
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await load();
      const asOf = new Date().toISOString();
      setState({ data, asOf, offline: false, error: null, loading: false });
      await writeJson(`cache:${key}`, { data, asOf });
    } catch (e) {
      const { status, message } = e as ApiError;
      if (status === 401) return void signOut();
      const saved = status === 0 ? await readJson<Cached<D>>(`cache:${key}`) : null;
      setState({ data: saved?.data ?? null, asOf: saved?.asOf ?? null, offline: !!saved, error: saved ? null : message, loading: false });
    }
  }, [key]);

  useEffect(() => { refresh(); }, [refresh]);
  return { ...state, refresh };
}
