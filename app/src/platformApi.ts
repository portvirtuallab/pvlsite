/** Access to the Live Platform. Permissions always come from the adapter, never
 *  from the interface, and every launch asks the adapter again. */
export type Role = 'student' | 'trainer';
export interface Space { id: string; label: string; text: string; icon: string; state: 'open' | 'external' | 'locked'; href?: string; note?: string }
export interface Session { institution: string; group: string; role: Role; until: string; spaces: Space[] }
export interface Resource { title: string; type: string; module: string; company: string; language: string; audience: Role }
export interface Api {
  kind: 'live' | 'preview' | 'closed';
  signIn(code: string): Promise<Session>;
  me(): Promise<Session | null>;
  launch(id: string): Promise<string>;
  resources(): Promise<Resource[]>;
  signOut(): Promise<void>;
}
export class AccessError extends Error {}

const ICON = {
  lab: 'M4 9h16M6 9v11M18 9v11M8 9V5h8v4M10 14h4', route: 'M5 20a2 2 0 1 0 0-.01M19 5a2 2 0 1 0 0-.01M7 19h8a4 4 0 0 0 0-8H9a3 3 0 0 1 0-6h8',
  bolt: 'M13 2 5 14h6l-1 8 9-13h-6z', book: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',
  game: 'M7 8h10a5 5 0 0 1 4 8c-1 2-3 2-4 0l-1-1H8l-1 1c-1 2-3 2-4 0a5 5 0 0 1 4-8zM8 10v4M6 12h4M15 11h.01M17 13h.01',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18', folder: 'M3 6h6l2 3h10v11H3z', tools: 'M4 20l9-9M14 4a5 5 0 0 0 6 6l-4 4-6-6zM5 5l4 4',
};
const S: Record<string, Space> = {
  lab: { id: 'open-lab', label: 'Open Lab', text: 'Cases, companies, ERP, documents and help.', icon: ICON.lab, state: 'open' },
  course: { id: 'cohort', label: 'PVL Immersion Course', text: 'Your group, its sessions and its materials.', icon: ICON.route, state: 'open' },
  flash: { id: 'flash', label: 'PVL Flash', text: 'The three-hour challenge for your event.', icon: ICON.bolt, state: 'external', href: 'https://portvirtuallab.github.io/flash/' },
  chiron: { id: 'chiron', label: 'CHIRON', text: 'The educators’ space. It checks its own membership.', icon: ICON.book, state: 'external', href: 'https://chiron.escolaeuropea.eu' },
  world: { id: 'world', label: 'Port Virtual World', text: 'Explore how port communities are built.', icon: ICON.globe, state: 'external', href: 'https://pvw.one/' },
  game: { id: 'game', label: 'Port Virtual Game', text: 'Trade across the Mediterranean. It has its own account.', icon: ICON.game, state: 'external', href: 'https://pvl-game.ctnaval.com/dashboard' },
  repo: { id: 'repository', label: 'Repository', text: 'Search the resources your group can use.', icon: ICON.folder, state: 'open' },
  commons: { id: 'commons', label: 'PVL Commons Studio', text: 'Classroom tools shared by teachers.', icon: ICON.tools, state: 'locked', note: 'In preparation.' },
};
const g = (institution: string, group: string, role: Role, spaces: Space[]): Session => ({ institution, group, role, until: '30 June 2027', spaces });
/** Fictional. These exist only for the preview and open nothing real. */
export const PREVIEW_CODES: Record<string, [string, Session | string]> = {
  'PVL-STUDENT': ['Student, several spaces', g('Example Institute', 'Group A', 'student', [S.lab, S.world, S.repo, S.flash, S.game])],
  'PVL-TRAINER': ['Trainer', g('Example Institute', 'Teaching team', 'trainer', [S.lab, S.course, S.chiron, S.world, S.repo, S.flash, S.game, S.commons])],
  'PVL-COURSE': ['Student, one space', g('Example College', 'Course group 2', 'student', [S.course])],
  'PVL-EXPIRED': ['Expired code', 'This code has expired. Ask your trainer for the new one.'],
  'PVL-REVOKED': ['Access removed after sign-in', g('Example College', 'Closed group', 'student', [S.lab, S.world])],
};
const RESOURCES: Resource[] = [
  { title: 'Reading a client request', type: 'Guide', module: 'Commercial', company: 'Playforwarding', language: 'English', audience: 'student' },
  { title: 'Shipping instructions template', type: 'Template', module: 'Maritime', company: 'SDG Lines', language: 'English', audience: 'student' },
  { title: 'Chargeable weight worksheet', type: 'Worksheet', module: 'Airfreight', company: 'SDG Airlines', language: 'English', audience: 'student' },
  { title: 'Orden de transporte', type: 'Template', module: 'Haulier', company: 'Play Haulier', language: 'Spanish', audience: 'student' },
  { title: 'Comparing cargo cover', type: 'Guide', module: 'Insurance', company: 'TT Circle', language: 'English', audience: 'student' },
  { title: 'Running the debrief', type: 'Teaching guide', module: 'Commercial', company: 'All', language: 'English', audience: 'trainer' },
];

const KEY = 'pvl-preview';
function previewApi(): Api {
  const read = () => { const c = sessionStorage.getItem(KEY); const s = c ? PREVIEW_CODES[c]?.[1] : null; return typeof s === 'object' && s ? { code: c!, s } : null; };
  return {
    kind: 'preview',
    async signIn(raw) {
      const code = raw.trim().toUpperCase();
      const hit = Object.hasOwn(PREVIEW_CODES, code) ? PREVIEW_CODES[code][1] : undefined;
      if (!hit) throw new AccessError('We do not recognise that code. Check it with your trainer and try again.');
      if (typeof hit === 'string') throw new AccessError(hit);
      sessionStorage.setItem(KEY, code);
      return hit;
    },
    async me() { return read()?.s ?? null; },
    async launch(id) {
      const now = read();
      if (!now || now.code === 'PVL-REVOKED') throw new AccessError('Your group no longer has access to this space. Ask your trainer.');
      const space = now.s.spaces.find((x) => x.id === id && x.state !== 'locked');
      if (!space) throw new AccessError('This space is not available for your group.');
      return space.href ?? '#/' + id;
    },
    async resources() { const now = read(); return now ? RESOURCES.filter((r) => r.audience === 'student' || now.s.role === 'trainer') : []; },
    async signOut() { sessionStorage.removeItem(KEY); },
  };
}

function liveApi(base: string): Api {
  const call = async (path: string, method = 'GET', body?: unknown) => {
    let r: Response;
    try { r = await fetch(base + path, { method, credentials: 'include', headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined }); }
    catch { throw new AccessError('We cannot reach the platform. Check your connection and try again.'); }
    if (r.status === 401 && path === '/me') return null;
    if (!r.ok) throw new AccessError(r.status === 429 ? 'Too many attempts. Wait a few minutes and try again.' : r.status < 500 ? 'That code or permission is not valid. Ask your trainer.' : 'The platform is not responding. Try again in a few minutes.');
    return r.status === 204 ? null : r.json();
  };
  return {
    kind: 'live',
    signIn: (code) => call('/session', 'POST', { code: code.trim() }), me: () => call('/me'),
    launch: async (id) => (await call('/launch/' + encodeURIComponent(id))).url, resources: () => call('/catalog'), signOut: async () => { await call('/session', 'DELETE'); },
  };
}
const shut = async (): Promise<never> => { throw new AccessError('Sign-in with a PVL code is not open yet. Use the access your trainer gave you.'); };
const closedApi: Api = { kind: 'closed', signIn: shut, me: async () => null, launch: shut, resources: async () => [], signOut: async () => {} };

/** Fails closed: fixtures run only on the GitHub preview and on this computer. */
export function createApi(host = location.hostname, base = document.querySelector<HTMLMetaElement>('meta[name="pvl-api"]')?.content): Api {
  if (base) return liveApi(base.replace(/\/$/, ''));
  return host === 'localhost' || host === '127.0.0.1' || host === 'portvirtuallab.github.io' ? previewApi() : closedApi;
}
