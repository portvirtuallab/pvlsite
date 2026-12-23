import { useEffect, useMemo, useState } from 'react';
import { LazyMotion, domAnimation } from 'motion/react';
import data from './data/flow.json';
import { Scene, type Mode } from './Scene';

type RoleId = keyof typeof data.roles;
const MODES = Object.keys(data.modes) as Mode[];
const ROLES = Object.keys(data.roles) as RoleId[];
const LAST = data.stages.length - 1;

/** Label positions over the scene, in % of its width and height. */
const SPOT: Record<RoleId, [number, number]> = {
  shipper: [8, 35], forwarder: [20, 28], finance: [20, 78], insurance: [36, 8], road: [8, 76],
  customs: [43.5, 54], terminal: [50, 17], carrier: [67, 92], agent: [92, 33],
};
const euro = (n: number) => '€' + n.toLocaleString('en-GB');

/** `brief` keeps the scene and its controls, without the job file and role card. */
export function Flow({ brief = false }: { brief?: boolean }) {
  const [mode, setMode] = useState<Mode>('sea');
  const [stage, setStage] = useState(0);
  const [role, setRole] = useState<RoleId>('shipper');
  const [late, setLate] = useState(false);
  const [picked, setPicked] = useState(false);
  const [playing, setPlaying] = useState(false);

  const info = data.modes[mode];
  const fill = useMemo(() => (s: string) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(info[k as keyof typeof info])), [info]);
  const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
  const current = data.stages[stage];
  const who = data.roles[role];

  const go = (n: number) => { setPicked(false); setStage(n); setRole(data.stages[n].roles[0] as RoleId); };
  const pickRole = (r: RoleId) => {
    setPlaying(false);
    setPicked(true);
    setRole(r);
    if (!current.roles.includes(r)) setStage(data.stages.findIndex((s) => s.roles.includes(r)));
  };
  const reset = () => { setPlaying(false); setLate(false); setMode('sea'); go(0); };

  useEffect(() => {
    if (!playing) return;
    if (stage === LAST) { setPlaying(false); return; }
    const t = setTimeout(() => go(stage + 1), 4200);
    return () => clearTimeout(t);
  }, [playing, stage]);

  const change = fill(current.change).replace(info.doc + ' is', lower(info.doc) + ' is');
  const cost = info.cost + (late ? data.incident.cost : 0);
  const effect = late ? data.incident.effects[stage] : '';
  const file: [string, string][] = [
    ['Cargo', info.cargo], ['Route', info.route], ['Deadline', info.deadline],
    ...(stage >= 1 ? [['Offer to client', euro(info.offer)] as [string, string]] : []),
    ...(stage >= 2 ? [['Booking', late ? `Next ${info.departure}, 2 days later` : `Confirmed, ${info.carrier}`] as [string, string]] : []),
    ...(stage >= 3 ? [['Document', info.doc] as [string, string]] : []),
    ...(stage >= 4 ? [['Pre-alert', 'Sent'] as [string, string]] : []),
    ...(stage === 5 ? [['Actual costs', euro(cost)], ['Margin', euro(info.offer - cost)]] as [string, string][] : []),
  ];

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="flow">
        <div className="flow-bar">
          <div className="flow-modes" role="group" aria-label="Transport mode">
            {MODES.map((k) => <button key={k} type="button" aria-pressed={k === mode} onClick={() => setMode(k)}>{data.modes[k].label}</button>)}
          </div>
          <p>Four alternative examples. One shipment does not use every mode.</p>
        </div>

        <ol className="flow-stages">
          {data.stages.map((s, i) => (
            <li key={s.id}><button type="button" aria-current={i === stage ? 'step' : undefined} onClick={() => { setPlaying(false); go(i); }}><span>{i + 1}</span>{s.title}</button></li>
          ))}
        </ol>

        <div className="flow-scene" data-stage={stage}>
          <div className="flow-pan"><Scene mode={mode} stage={stage} late={late} />
            {ROLES.map((r) => (
              <button key={r} type="button" className={'flow-spot' + (current.roles.includes(r) ? ' is-active' : '')} style={{ left: SPOT[r][0] + '%', top: SPOT[r][1] + '%' }} aria-pressed={r === role} onClick={() => pickRole(r)}>{fill(data.roles[r].name)}</button>
            ))}
          </div>
        </div>
        <ul className="flow-key">
          <li><svg viewBox="0 0 44 8" aria-hidden="true"><path d="M0 4h44" stroke="#F9B233" strokeWidth="5" /></svg>Cargo</li>
          <li><svg viewBox="0 0 44 8" aria-hidden="true"><path d="M0 4h44" stroke="#007EB6" strokeWidth="3" strokeDasharray="9 7" /></svg>Documents</li>
          <li><svg viewBox="0 0 44 8" aria-hidden="true"><path d="M2 4h42" stroke="#A8330F" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" /></svg>Payment</li>
        </ul>

        {brief ? (
          <p className="flow-say" aria-live={playing ? 'off' : 'polite'}>
            {effect && !picked ? <><b>{data.incident.name}.</b> {fill(effect)}</> : picked ? <><b>{fill(who.name)}.</b> {fill(who.task)}</> : <><b>{current.title}.</b> {change}</>}
          </p>
        ) : <div className="flow-body">
          <div className="flow-stage" aria-live={playing ? 'off' : 'polite'}>
            <p className="flow-count">Stage {stage + 1} of {data.stages.length}</p>
            <h3>{current.title}</h3>
            <p>{change}</p>
            <p className="flow-learn"><b>What students learn</b>{current.learn}</p>
            {effect && <p className="flow-effect"><b>{data.incident.name}</b>{fill(effect)}</p>}
            <div className="flow-file"><p className="flow-file-title">Job file MQ-01</p><dl>
              {file.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl></div>
          </div>

          <div className="flow-role">
            <div className="flow-roles" role="group" aria-label="Choose a role">
              {ROLES.map((r) => <button key={r} type="button" className={current.roles.includes(r) ? 'is-active' : ''} aria-pressed={r === role} onClick={() => pickRole(r)}>{fill(data.roles[r].name)}</button>)}
            </div>
            <div className="flow-card" aria-live={playing ? 'off' : 'polite'}>
              <h4>{fill(who.name)}<small>{fill(who.company)}</small></h4>
              <dl>
                <div><dt>Your task</dt><dd>{fill(who.task)}</dd></div>
                <div className="is-decision"><dt>Your decision</dt><dd>{fill(who.decision)}</dd></div>
                <div><dt>Who depends on you?</dt><dd>{fill(who.depends)}</dd></div>
                <div><dt>Output</dt><dd>{who.output}</dd></div>
              </dl>
            </div>
          </div>
        </div>}

        <div className="flow-controls">
          <button type="button" className="btn btn-secondary" disabled={stage === 0} onClick={() => { setPlaying(false); go(stage - 1); }}>Previous</button>
          <button type="button" className="btn btn-primary" disabled={stage === LAST} onClick={() => { setPlaying(false); go(stage + 1); }}>Next</button>
          <button type="button" className="flow-link" onClick={() => { if (!playing && stage === LAST) go(0); setPlaying(!playing); }}>{playing ? 'Pause' : stage === LAST ? 'Replay' : 'Play the whole flow'}</button>
          <button type="button" className="flow-link" onClick={reset}>Reset</button>
          <label className="flow-incident"><input type="checkbox" checked={late} onChange={(e) => { setPlaying(false); setLate(e.target.checked); if (e.target.checked && stage < 2) { go(2); } }} />Delay the truck</label>
        </div>
      </div>
    </LazyMotion>
  );
}
