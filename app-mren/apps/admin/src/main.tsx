import { StrictMode, useCallback, useEffect, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import readXlsx from 'read-excel-file';
import { createClient } from '@mren/api';
import { COLUMNS, IMPORT_KINDS, UNSET, parseCsv, type ImportKind, type Setting } from '@mren/core';
import './style.css';

let token = sessionStorage.getItem('token');
const api = createClient(import.meta.env.VITE_API_URL ?? 'http://localhost:4000', () => token);
const message = (e: unknown) => (e instanceof Error ? e.message : String(e));

function SignIn({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState('');
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    try {
      const s = await api.login('staff', String(f.get('id')), String(f.get('password')));
      token = s.token;
      if (!s.roles.some((r) => r === 'admin')) { await api.logout(); token = null; return setError('This console is for Administration accounts.'); }
      if (s.role !== 'admin') await api.switchRole('admin');
      sessionStorage.setItem('token', token);
      onDone();
    } catch (err) { setError(message(err)); }
  };
  return (
    <form onSubmit={submit}>
      <h1>MREM Admin Console</h1>
      <label>Employee ID <input name="id" required autoComplete="username" /></label>
      <label>Password <input name="password" type="password" required autoComplete="current-password" /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary">Sign in</button>
    </form>
  );
}

interface Preview { batchId: string | null; diff: { add: number; change: number; same: number; remove: number }; errors: { row: number; column: string; message: string }[]; errorCount: number; droppedColumns: string[] }
interface Saved { credentials: { login: string; password: string }[] }

async function readTable(file: File): Promise<string[][]> {
  if (/\.csv$/i.test(file.name)) return parseCsv(await file.text());
  if (!/\.xlsx$/i.test(file.name)) throw new Error('Choose a .csv or .xlsx file');
  const rows = await readXlsx(file);
  // Excel stores times as fractions of a day; show them as HH:MM before validating.
  return rows.map((r) => r.map((c) => c instanceof Date ? c.toISOString().slice(11, 16)
    : typeof c === 'number' && c > 0 && c < 1 ? new Date(Math.round(c * 1440) * 60_000).toISOString().slice(11, 16) : String(c ?? '')));
}

function Import() {
  const [kind, setKind] = useState<ImportKind>('students');
  const [preview, setPreview] = useState<Preview | null>(null);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setError(''); try { await fn(); } catch (e) { setError(message(e)); } setBusy(false); };

  return (
    <section>
      <h2>Import</h2>
      <div className="row">
        <label>What is in the file <select value={kind} onChange={(e) => { setKind(e.target.value as ImportKind); setPreview(null); setSaved(null); }}>
          {IMPORT_KINDS.map((k) => <option key={k}>{k}</option>)}
        </select></label>
        <input type="file" accept=".csv,.xlsx" aria-label="File to import" disabled={busy} onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) run(async () => { setSaved(null); setPreview(null); setPreview(await api.request<Preview>('/admin/import/preview', { kind, table: await readTable(file) })); });
        }} />
      </div>
      <p>Columns: <code>{COLUMNS[kind].required.join(', ')}</code>{COLUMNS[kind].optional.length > 0 && <> · optional <code>{COLUMNS[kind].optional.join(', ')}</code></>}</p>
      {error && <p className="error" role="alert">{error}</p>}
      {preview && (
        <>
          {preview.droppedColumns.length > 0 && <p>Removed and not stored: {preview.droppedColumns.join(', ')}</p>}
          {preview.errorCount > 0 ? (
            <>
              <p className="error" role="alert">{preview.errorCount} problem(s). Nothing was saved. Fix the file and upload it again.</p>
              <div className="scroll"><table><thead><tr><th>Row</th><th>Column</th><th>Problem</th></tr></thead>
                <tbody>{preview.errors.map((e, i) => <tr key={i}><td>{e.row}</td><td>{e.column}</td><td>{e.message}</td></tr>)}</tbody></table></div>
            </>
          ) : (
            <div className="row">
              <span>{preview.diff.add} new · {preview.diff.change} changed · {preview.diff.same} unchanged · {preview.diff.remove} removed</span>
              <button className="primary" disabled={busy} onClick={() => run(async () => {
                setSaved(await api.request<Saved>('/admin/import/commit', { batchId: preview.batchId }));
                setPreview(null);
              })}>Save these changes</button>
            </div>
          )}
        </>
      )}
      {saved && (
        <>
          <p role="status">Saved.</p>
          {saved.credentials.length > 0 && (
            <>
              <p>First passwords, shown once. Copy them now and hand them out privately.</p>
              <div className="scroll"><table><thead><tr><th>ID</th><th>Password</th></tr></thead>
                <tbody>{saved.credentials.map((c) => <tr key={c.login}><td>{c.login}</td><td><code>{c.password}</code></td></tr>)}</tbody></table></div>
            </>
          )}
        </>
      )}
    </section>
  );
}

function Settings() {
  const [list, setList] = useState<Setting[]>([]);
  const [note, setNote] = useState('');
  const load = useCallback(() => api.settings().then(setList).catch((e) => setNote(message(e))), []);
  useEffect(() => { load(); }, [load]);
  const save = async (e: FormEvent<HTMLFormElement>, s: Setting) => {
    e.preventDefault();
    const raw = String(new FormData(e.currentTarget).get('value')).trim();
    try {
      await api.request(`/settings/${s.key}`, { value: raw === '' ? null : s.kind === 'number' ? Number(raw) : raw }, 'PUT');
      setNote(`Saved: ${s.label}`);
      await load();
    } catch (err) { setNote(message(err)); }
  };
  return (
    <section>
      <h2>Settings</h2>
      <p>Leave a value empty until MREM confirms it. The app then shows “{UNSET}”.</p>
      {list.map((s) => (
        <form key={s.key} className="row" onSubmit={(e) => save(e, s)}>
          <label>{s.label} <input name="value" type={s.kind === 'number' ? 'number' : 'text'} defaultValue={s.value ?? ''} placeholder="Not confirmed" /></label>
          <button>Save</button>
        </form>
      ))}
      <p role="status">{note}</p>
    </section>
  );
}

function Accounts() {
  const [result, setResult] = useState('');
  const submit = (path: string, field: string, say: (r: any) => string) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    try { setResult(say(await api.request(path, { [field]: new FormData(form).get(field) }))); form.reset(); }
    catch (err) { setResult(message(err)); }
  };
  return (
    <section>
      <h2>Accounts</h2>
      <form className="row" onSubmit={submit('/admin/parent-code', 'rollNo', (r) => `Parent code for ${r.rollNo}: ${r.password}`)}>
        <label>Ward’s roll number <input name="rollNo" required /></label><button>Issue parent code</button>
      </form>
      <form className="row" onSubmit={submit('/admin/reset-password', 'login', (r) => `New password for ${r.login}: ${r.password}`)}>
        <label>Roll number or employee ID <input name="login" required /></label><button>Reset password</button>
      </form>
      <p role="status">{result}</p>
    </section>
  );
}

interface Entry { at: string; action: string; entity: string; actor: string | null; detail: unknown }
function Audit() {
  const [list, setList] = useState<Entry[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => { api.request<Entry[]>('/admin/audit').then(setList).catch((e) => setError(message(e))); }, []);
  return (
    <section>
      <h2>Audit log</h2>
      {error && <p className="error" role="alert">{error}</p>}
      {list?.length === 0 && <p>Nothing recorded yet.</p>}
      {!!list?.length && <div className="scroll"><table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead>
        <tbody>{list.map((a, i) => <tr key={i}><td>{new Date(a.at).toLocaleString()}</td><td>{a.actor}</td><td>{a.action}</td><td><code>{JSON.stringify(a.detail)}</code></td></tr>)}</tbody></table></div>}
    </section>
  );
}

const PAGES = { Import, Settings, Accounts, Audit };

function App() {
  const [signedIn, setSignedIn] = useState(!!token);
  const [page, setPage] = useState<keyof typeof PAGES>('Import');
  if (!signedIn) return <SignIn onDone={() => setSignedIn(true)} />;
  const Page = PAGES[page];
  const signOut = async () => { await api.logout().catch(() => {}); token = null; sessionStorage.removeItem('token'); setSignedIn(false); };
  return (
    <>
      <nav>
        {(Object.keys(PAGES) as (keyof typeof PAGES)[]).map((p) => <button key={p} aria-current={p === page ? 'page' : undefined} onClick={() => setPage(p)}>{p}</button>)}
        <button onClick={signOut}>Sign out</button>
      </nav>
      <Page />
    </>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
