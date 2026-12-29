import { useEffect, useRef, useState, type ReactNode } from 'react';
import data from './data/journey.json';
import type { FlowId, Place, World } from './World';

const LAST = data.stages.length; // the close comes after the six stages
const ROLE_NAMES = data.roles.map((r) => ({ id: r.id, name: r.name }));
const MODE_NAMES = data.modes.map((m) => ({ id: m.id, name: m.name }));
/** Names shown over the scene at each stage. */
const LABELS: Record<number, { id: string; name: string }[]> = {
  0: ROLE_NAMES,
  1: MODE_NAMES,
  3: [...ROLE_NAMES, { id: 'airfreight', name: 'Air cargo' }, { id: 'railway', name: 'Rail terminal' }, { id: 'inland', name: 'Inland terminal' }],
};
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

type Firm = { company: string; logo?: string; lw?: number; lh?: number; shot?: string; image?: string; site?: string };
/** Company card: its mark, a real screen and its website. */
const Card = ({ c, children }: { c: Firm; children: ReactNode }) => {
  const src = c.shot ? `assets/media/screens/${c.shot}.webp` : c.image;
  return (
    <div className="jn-float jn-firm" aria-live="polite">
      {src && <img className="jn-shot" src={src} width="1000" height="625" loading="lazy" alt={c.shot ? `Website of ${c.company}, a simulated company` : 'Product sheet from a PVL case study'} />}
      <div className="jn-id">{c.logo && <img src={`assets/media/companies/${c.logo}.webp`} width={c.lw} height={c.lh} alt="" />}<h4>{c.company}</h4></div>
      {children}
      {c.site && <a className="text-link" href={c.site} target="_blank" rel="noopener">Visit its website</a>}
      <small>Simulated company, for training only.</small>
    </div>
  );
};

const Choice = ({ on, children, onClick }: { on: boolean; children: ReactNode; onClick: () => void }) => (
  <button type="button" aria-pressed={on} onClick={onClick}>{children}</button>
);

export function Journey() {
  const [flat] = useState(() => !webgl() || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stage, setStage] = useState(0);
  const [paused, setPaused] = useState(false);
  const [role, setRole] = useState('');
  const [mode, setMode] = useState('');
  const [tool, setTool] = useState('erp');
  const [flows, setFlows] = useState<Record<string, boolean>>({ physical: true, information: true, financial: true });
  const [doc, setDoc] = useState('bl');
  const [field, setField] = useState(0);
  const [kpi, setKpi] = useState(0);

  const root = useRef<HTMLDivElement>(null);
  const view = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const measure = useRef<() => void>(() => undefined);
  const still = quiet();
  const simple = flat || failed;

  /* The scene: loaded when the visitor gets close, stopped when it is out of sight. */
  useEffect(() => {
    if (simple) return;
    const el = root.current!, box = view.current!, small = matchMedia('(max-width: 1000px)');
    let live = true;
    const steps = [...el.querySelectorAll<HTMLElement>('[data-step]')];
    const close = el.querySelector<HTMLElement>('.jn-close')!;

    const read = () => {
      const h = innerHeight, line = small.matches ? h * 0.72 : h * 0.42;
      let p = 0;
      steps.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top <= line) p = i + Math.min(0.9999, Math.max(0, (line - r.top) / r.height)); });
      setStage(Math.min(LAST, Math.floor(p)));
      const k = small.matches ? 1 : Math.min(1, Math.max(0, (p - LAST - 0.24) / 0.3));
      close.style.setProperty('--k', String(k));
      box.style.setProperty('--k', small.matches ? '0' : String(k));
      const w = world.current;
      if (!w) return;
      w.setProgress(quiet() ? Math.floor(p) + (p >= 3 && p < 4 ? 0.95 : 0.6) : p);
      if (small.matches) { w.setRoom(0, 0); return; }
      const card = steps[Math.min(LAST - 1, Math.floor(p))], a = card.querySelector('.jn-card')!.getBoundingClientRect(), b = card.querySelector('.jn-float')?.getBoundingClientRect();
      if (p >= LAST) w.setRoom(0, 0); else w.setRoom(a.right, b ? innerWidth - b.left : 0);
    };

    const start = async () => {
      try {
        const { World } = await import('./World');
        if (!live || !canvas.current) return;
        const w = new World(canvas.current, { small: small.matches, still: quiet() });
        world.current = w;
        w.onFrame = (project, p) => {
          const riding = p >= 3 && p < 3.72 && !w.looking;
          labels.current.forEach((node, key) => {
            const q = project(key.split(':')[1] as Place);
            node.style.transform = `translate(${q.x}px, ${q.y}px) translate(-50%, -100%)`;
            node.style.visibility = q.ok && !riding ? 'visible' : 'hidden';
          });
        };
        w.resize(box.clientWidth, box.clientHeight);
        read(); w.show(true); setReady(true);
      } catch (error) { console.error('PVL scene not available:', error); if (live) setFailed(true); }
    };
    // Tall cards stick by their lower edge, so nothing is cut off on short screens.
    const fit = () => el.querySelectorAll<HTMLElement>('.jn-card, .jn-float').forEach((c) => { c.style.top = small.matches ? '' : Math.min(116, innerHeight - c.offsetHeight - 82) + 'px'; });
    const tall = new ResizeObserver(() => { fit(); read(); });
    el.querySelectorAll('.jn-step').forEach((s) => tall.observe(s)); el.querySelectorAll('.jn-card, .jn-float').forEach((c) => tall.observe(c));
    measure.current = () => { el.querySelectorAll('.jn-firm').forEach((c) => tall.observe(c)); fit(); read(); };
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); void start(); } }, { rootMargin: '900px' });
    near.observe(el);
    const sight = new IntersectionObserver(([e]) => world.current?.show(e.isIntersecting && !document.hidden));
    sight.observe(el);
    const onHide = () => { const r = el.getBoundingClientRect(); world.current?.show(!document.hidden && r.bottom > 0 && r.top < innerHeight); };
    const size = new ResizeObserver(() => { world.current?.resize(box.clientWidth, box.clientHeight); fit(); read(); });
    size.observe(box);
    addEventListener('scroll', read, { passive: true });
    document.addEventListener('visibilitychange', onHide);
    read();
    return () => {
      live = false; near.disconnect(); sight.disconnect(); size.disconnect(); tall.disconnect();
      removeEventListener('scroll', read); document.removeEventListener('visibilitychange', onHide);
      world.current?.dispose(); world.current = null;
    };
  }, [simple]);

  useEffect(() => { measure.current(); }, [role, mode]); // the company card takes room from the scene
  // A choice moves the camera; moving on gives it back to the scroll.
  useEffect(() => { world.current?.focus(null); }, [stage]);
  useEffect(() => { world.current?.setPaused(paused); }, [paused, ready]);
  useEffect(() => { (Object.keys(flows) as FlowId[]).forEach((id) => world.current?.setFlow(id, flows[id])); }, [flows, ready]);

  const see = (id: string) => world.current?.focus(id);
  const pickRole = (id: string) => { setRole(id); see(id); };
  const pickMode = (id: string) => { setMode(id); see(id); };
  const onLabel = (id: string) => { if (stage === 1) pickMode(id); else if (stage === 0) pickRole(id); else see(id); };
  const go = (i: number) => {
    const el = root.current!.querySelectorAll<HTMLElement>('[data-step]')[i];
    const small = matchMedia('(max-width: 1000px)').matches;
    const top = el.getBoundingClientRect().top + scrollY - (small ? innerHeight * 0.5 : i === LAST ? -innerHeight * 0.45 : -innerHeight * 0.04);
    scrollTo({ top, behavior: still ? 'instant' : 'smooth' });
    el.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
  };

  const who = data.roles.find((r) => r.id === role);
  const by = data.modes.find((m) => m.id === mode);
  const app = data.tools.find((t) => t.id === tool)!;
  const paper = data.documents.find((d) => d.id === doc)!;
  const [fName, fAsk, fWhy] = paper.fields[field];

  const inside: Record<string, ReactNode> = {
    role: (
      <div className="jn-try">
        <h4>Choose a role</h4>
        <div className="jn-choices" role="group" aria-label="Choose a role">{data.roles.map((r) => <Choice key={r.id} on={r.id === role} onClick={() => pickRole(r.id)}>{r.name}</Choice>)}</div>
        {!who && <p className="jn-answer">Select one to visit the company.</p>}
      </div>
    ),
    plan: (
      <div className="jn-try">
        <h4>Choose a mode of transport</h4>
        <div className="jn-choices" role="group" aria-label="Choose a mode of transport">{data.modes.map((m) => <Choice key={m.id} on={m.id === mode} onClick={() => pickMode(m.id)}>{m.name}</Choice>)}</div>
        {!by && <p className="jn-answer">Five modes, each with its own simulated company. Select one to visit it.</p>}
      </div>
    ),
    connect: (
      <div className="jn-try">
        <h4>Turn each flow on or off</h4>
        <div className="jn-flows" role="group" aria-label="Flows shown on the map">
          {data.flows.map((f) => (
            <button key={f.id} type="button" className={'is-' + f.id} aria-pressed={flows[f.id]} onClick={() => { setFlows({ ...flows, [f.id]: !flows[f.id] }); see('all'); }}>
              <i aria-hidden="true" /><span><b>{f.name}</b>{f.text}</span><em>{flows[f.id] ? 'On' : 'Off'}</em>
            </button>
          ))}
        </div>
      </div>
    ),
    improve: <p className="jn-debrief">{data.debrief}</p>,
  };

  const beside: Record<string, ReactNode> = {
    role: who && <Card key={who.id} c={who}><p>{who.does}</p><p>{who.affects}</p></Card>,
    plan: by && <Card key={by.id} c={by}><p>{by.text}</p></Card>,
    software: (
      <div className="jn-float jn-tools">
        <div className="jn-choices" role="group" aria-label="Professional tools">{data.tools.map((t) => <Choice key={t.id} on={t.id === tool} onClick={() => setTool(t.id)}>{t.name}</Choice>)}</div>
        <div className="jn-screen" aria-live="polite">
          {app.image && <a href={app.full}><img src={app.image} width={app.w} height={app.h} alt={app.alt} loading="lazy" /></a>}
          <h4>{app.name}</h4>
          <p className="jn-short">{app.short}</p>
          <p>{app.text}</p>
          {app.note && <small>{app.note}</small>}
        </div>
        <small>The tools available depend on the module and the format.</small>
      </div>
    ),
    documents: (
      <div className="jn-float jn-docs">
        <label>Document
          <select value={doc} onChange={(e) => { setDoc(e.target.value); setField(0); }}>{data.documents.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        </label>
        <div className="jn-paper">
          <h4>{paper.name}</h4>
          <div role="group" aria-label={`Fields in the ${paper.name}`}>
            {paper.fields.map(([n], i) => <button key={n} type="button" aria-pressed={i === field} onClick={() => setField(i)}><span>{n}</span><i aria-hidden="true" /></button>)}
          </div>
          <p className="jn-lines" aria-hidden="true"><i /><i /><i /></p>
        </div>
        <div className="jn-answer" aria-live="polite"><b>{fName}</b><p className="jn-ask">{fAsk}</p><p>{fWhy}</p></div>
        <small>Simplified drawing for teaching. It is not a real document.</small>
      </div>
    ),
    improve: (
      <div className="jn-float jn-kpis">
        <h4>What the results reveal</h4>
        <div role="group" aria-label="Indicators">
          {data.indicators.map((k, i) => (
            <button key={k.name} type="button" aria-pressed={i === kpi} onClick={() => setKpi(i)}>
              <svg viewBox="0 0 96 30" aria-hidden="true">{[0, 1, 2, 3, 4, 5].map((n) => { const h = 7 + ((n * 7 + i * 11) % 19); return <rect key={n} x={n * 16 + 1} y={30 - h} width="10" height={h} rx="2" style={{ transitionDelay: n * 60 + 'ms' }} />; })}</svg>
              {k.name}
            </button>
          ))}
        </div>
        <div className="jn-answer" aria-live="polite"><b>{data.indicators[kpi].name}</b><p>{data.indicators[kpi].skill}.</p></div>
        <small>The bars are illustrative. EcoTransIT, the PVL Dashboard and the ERP provide the data, depending on the configuration.</small>
      </div>
    ),
  };

  return (
    <div className={'jn' + (simple ? ' is-simple' : '')} ref={root} data-stage={stage} data-shown={ready || simple}>
      <div className="jn-view" ref={view}>
        {(simple || !ready) && <img className="jn-poster" src="assets/media/platform-scene.webp" width="1400" height="626" alt="Illustration of a logistics community: factory, warehouse, port, railway, river terminal and airport, connected by road" />}
        {!simple && <canvas ref={canvas} role="img" aria-label="Three-dimensional model of a logistics community. It follows a white Port Virtual Lab container from the warehouse, by lorry, to the ship. The text of each stage describes it." />}
        {!simple && ready && (
          <div className="jn-labels" key={stage}>
            {(LABELS[stage] ?? []).map((l) => (
              <button key={l.id} type="button" tabIndex={-1} aria-hidden="true" className={(stage === 0 && l.id === role) || (stage === 1 && l.id === mode) ? 'is-on' : ''} ref={(n) => { const key = `${stage}:${l.id}`; if (n) labels.current.set(key, n); else labels.current.delete(key); }} onClick={() => onLabel(l.id)}>{l.name}</button>
            ))}
          </div>
        )}
        {!simple && (
          <nav className="jn-bar" aria-label="Stages of the simulation">
            <ol>{data.stages.map((s, i) => <li key={s.id}><button type="button" aria-label={`Stage ${i + 1}: ${s.title}`} aria-current={i === stage ? 'step' : undefined} onClick={() => go(i)}>{i + 1}</button></li>)}</ol>
            <button type="button" className="jn-pause" aria-pressed={paused} onClick={() => setPaused(!paused)}>{paused ? 'Play motion' : 'Pause motion'}</button>
            <a href="#beyond-copy-and-paste">Skip the tour</a>
          </nav>
        )}
      </div>

      <div className="jn-track">
        {data.stages.map((s, i) => (
          <section key={s.id} className={'jn-step is-' + s.id} data-step aria-labelledby={'jn-' + s.id}>
            <div className="jn-card">
              <p className="jn-num" aria-hidden="true">{i + 1}</p>
              <h3 id={'jn-' + s.id} tabIndex={-1}>{s.title}</h3>
              <p>{s.text}</p>
              {inside[s.id]}
              <p className="jn-skills"><b>Learners practise</b>{s.skills.join(', ')}</p>
            </div>
            {beside[s.id]}
          </section>
        ))}
        <section className="jn-step jn-end" data-step aria-labelledby="jn-end">
          <div className="jn-close">
            <div className="jn-close-copy">
              <div><h3 id="jn-end" tabIndex={-1}>You’ve seen how it works. <span>Now experience it.</span></h3>
                <p>Discover how Port Virtual Lab can transform the way your students learn international trade, logistics and transport.</p></div>
              <div className="jn-close-links"><a className="btn btn-primary" href="demo.html?from=platform-tour">Request a live demo</a><a className="text-link" href="solutions.html">Explore our training formats</a></div>
            </div>
            <picture>
              <source media="(max-width: 1000px)" type="image/avif" srcSet="assets/media/classroom-port-crop.avif" />
              <source media="(max-width: 1000px)" srcSet="assets/media/classroom-port-crop.webp" />
              <source type="image/avif" srcSet="assets/media/classroom-port-2000.avif" />
              <img src="assets/media/classroom-port-2000.webp" width="2000" height="688" loading="lazy" alt="Illustration: a teacher and two students plan a route on a laptop. A pen holder shaped like the Port Virtual Lab container stands on their table." />
            </picture>
          </div>
        </section>
      </div>
    </div>
  );
}
