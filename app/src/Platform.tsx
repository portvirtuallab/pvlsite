import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AccessError, PREVIEW_CODES, createApi, type Resource, type Session, type Space } from './platformApi';

const api = createApi();
const view = () => location.hash.replace(/^#\/?/, '') || 'home';
const message = (e: unknown) => (e instanceof AccessError ? e.message : 'Something went wrong. Try again.');
const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;

const LAB = {
  student: [['My cases', 'hub.html'], ['Simulated companies', 'hub-community.html'], ['ERP and tools', 'hub-tools.html'], ['Documents', 'hub-modules.html'], ['Help', 'hub-help.html']],
  trainer: [['Case library', 'hub-modules.html'], ['Simulated companies', 'hub-community.html'], ['ERP and tools', 'hub-tools.html'], ['Technical support', 'hub-help.html']],
} as const;

export function Platform() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState(view);
  const [error, setError] = useState('');
  const [granted, setGranted] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    api.me().then(setSession).catch((e) => setError(message(e))).finally(() => setReady(true));
    const sync = () => { setPage(view()); setError(''); };
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => { if (session) heading.current?.focus(); }, [session, page]);

  // Opening a space by its address is checked again, like any other launch.
  useEffect(() => {
    if (!session || !session.spaces.some((s) => s.id === page && s.state === 'open')) return;
    let current = true;
    setGranted('');
    api.launch(page).then(() => { if (current) setGranted(page); }).catch((e) => {
      if (!current) return;
      history.replaceState(null, '', location.pathname);
      setPage('home');
      setError(message(e));
    });
    return () => { current = false; };
  }, [session, page]);

  async function launch(space: Space) {
    setError('');
    try {
      const url = await api.launch(space.id);
      if (url.startsWith('#')) location.hash = url.slice(1);
      else if (new URL(url).protocol === 'https:') location.assign(url);
    } catch (e) { setError(message(e)); }
  }
  async function leave() {
    try { await api.signOut(); } catch (e) { setError(message(e)); return; }
    setSession(null); setError('');
    history.replaceState(null, '', location.pathname); setPage('home');
  }
  if (!ready) return <p>Loading…</p>;
  if (!session) return <Entry error={error} onEnter={(s) => { setSession(s); setError(''); if (s.spaces.length === 1 && s.spaces[0].state === 'open') location.hash = '/' + s.spaces[0].id; }} />;

  const active = session.spaces.find((s) => s.state !== 'locked');
  const here = session.spaces.find((s) => s.id === page && s.id === granted && s.state === 'open');
  return (
    <div className="lp">
      <div className="lp-bar">
        <div><b>{session.institution}</b><span>{session.group} · {session.role === 'trainer' ? 'Trainer' : 'Student'} · Access until {session.until}</span></div>
        <button type="button" className="btn btn-secondary" onClick={leave}>Sign out</button>
      </div>
      {api.kind === 'preview' && <p className="lp-preview">Preview with fictional data. Nothing here belongs to a real institution.</p>}
      {error && <p className="lp-error" role="alert">{error}</p>}
      {here ? (
        <>
          {session.spaces.length > 1 && <a className="lp-back" href="#/home">Back to all spaces</a>}
          <h1 ref={heading} tabIndex={-1}>{here.label}</h1>
          {here.id === 'repository' ? <Repository /> : <Workspace session={session} />}
        </>
      ) : (
        <>
          <h1 ref={heading} tabIndex={-1}>Your spaces</h1>
          {active && <button type="button" className="btn btn-primary lp-continue" onClick={() => launch(active)}>Continue to {active.label}</button>}
          <ul className="lp-tiles">
            {session.spaces.map((s) => (
              <li key={s.id} className={s.state === 'locked' ? 'is-locked' : ''}>
                <Icon d={s.icon} />
                <h2>{s.state === 'locked' ? s.label : <button type="button" onClick={() => launch(s)}>{s.label}</button>}</h2>
                <p>{s.text}</p>
                <span className="lp-state">{s.state === 'open' ? 'Active' : s.state === 'external' ? 'Active, opens another site' : 'Not open. ' + (s.note ?? '')}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Entry({ error: initial, onEnter }: { error: string; onEnter(s: Session): void }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(initial);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!code.trim()) { setError('Enter the PVL code your trainer gave you.'); input.current?.focus(); return; }
    setBusy(true);
    try { onEnter(await api.signIn(code)); }
    catch (err) { setError(message(err)); setBusy(false); input.current?.focus(); }
  }
  return (
    <div className="lp-entry">
      <div>
        <h1>Open the Live Platform</h1>
        <p className="lead">Enter the PVL code for your group. You will see only the spaces your institution has activated.</p>
        <form onSubmit={submit} noValidate>
          <label htmlFor="pvl-code">PVL code</label>
          <div className="lp-code">
            <input id="pvl-code" ref={input} value={code} onChange={(e) => { setCode(e.target.value); setError(''); }} autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!!error} aria-describedby={error ? 'pvl-code-error' : 'pvl-code-hint'} />
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Checking…' : 'Continue'}</button>
          </div>
          {error ? <p id="pvl-code-error" className="lp-error" role="alert">{error}</p> : <p id="pvl-code-hint" className="lp-hint">Your trainer gives it to you at the start of the course. It identifies your group, not you.</p>}
        </form>
        <p><a href="hub-help.html">I cannot get in</a></p>
      </div>
      {api.kind === 'preview' && (
        <div className="lp-demo">
          <h2>Preview codes</h2>
          <p>This preview uses fictional groups. Choose one to see what each person finds.</p>
          <ul>{Object.entries(PREVIEW_CODES).map(([k, [label]]) => <li key={k}><button type="button" onClick={() => { setCode(k); setError(''); input.current?.focus(); }}>{k}</button><span>{label}</span></li>)}</ul>
        </div>
      )}
    </div>
  );
}

function Workspace({ session }: { session: Session }) {
  const [asStudent, setAsStudent] = useState(false);
  const trainer = session.role === 'trainer' && !asStudent;
  return (
    <>
      {session.role === 'trainer' && <button type="button" className="btn btn-secondary" aria-pressed={asStudent} onClick={() => setAsStudent(!asStudent)}>{asStudent ? 'Return to the trainer view' : 'See what students see'}</button>}
      <ul className="lp-links">{LAB[trainer ? 'trainer' : 'student'].map(([label, href]) => <li key={label}><a href={href}>{label}</a></li>)}</ul>
      {trainer && <div className="lp-verify"><h2>Teaching guides and solutions</h2><p>These need your own institutional sign-in. A group code cannot show who you are, so it does not open them.</p></div>}
    </>
  );
}

function Repository() {
  const [all, setAll] = useState<Resource[]>([]);
  const [term, setTerm] = useState('');
  const [f, setF] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  useEffect(() => { api.resources().then(setAll).catch((e) => setError(message(e))); }, []);
  const keys = ['module', 'type', 'company', 'language'] as const;
  const shown = all.filter((r) => keys.every((k) => !f[k] || r[k] === f[k]) && Object.values(r).join(' ').toLowerCase().includes(term.trim().toLowerCase()));
  return (
    <>
      <div className="lp-filters">
        <label>Search<input type="search" value={term} onChange={(e) => setTerm(e.target.value)} /></label>
        {keys.map((k) => <label key={k}>{k[0].toUpperCase() + k.slice(1)}<select value={f[k] ?? ''} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">All</option>{[...new Set(all.map((r) => r[k]))].map((v) => <option key={v}>{v}</option>)}</select></label>)}
      </div>
      {error && <p className="lp-error" role="alert">{error}</p>}
      <p role="status">{shown.length} {shown.length === 1 ? 'resource' : 'resources'}</p>
      <ul className="lp-res">{shown.map((r) => <li key={r.title}><b>{r.title}</b><span>{r.type} · {r.module} · {r.company} · {r.language}</span></li>)}</ul>
      {!shown.length && !error && <p>No resource matches. Clear a filter or try another word.</p>}
    </>
  );
}
