import { useRef, useState, type CSSProperties } from 'react';
import data from './data/companies.json';

type Company = { id: string; w: number; h: number; name: string; group: string; sector: string; does: string; with: string[]; site?: string };
const companies = data as Company[];
const COLOURS = ['#009FE3', '#164194', '#F9B233', '#E84E1B', '#3AA35B'];
const groups = [...new Set(companies.map((c) => c.group))].map((name, i) => ({ name, colour: COLOURS[i], total: companies.filter((c) => c.group === name).length }));
const colour = (g: string) => ({ '--g': groups.find((x) => x.name === g)!.colour }) as CSSProperties;

// Companies sit on one ring in the order of the list, with a gap between groups.
const GAP = 0.55;
const STEP = 360 / (companies.length + groups.length * GAP);
const angle = (i: number) => (i + 0.5 + (groups.findIndex((g) => g.name === companies[i].group) + 0.5) * GAP) * STEP - 90;
const point = (deg: number, r = 45.5) => [50 + r * Math.cos((deg * Math.PI) / 180), 50 + r * Math.sin((deg * Math.PI) / 180)];
const arcs = groups.map((g) => {
  const first = companies.findIndex((c) => c.group === g.name);
  const [a, b] = [angle(first), angle(first + g.total - 1)];
  return { ...g, d: `M${point(a).join(' ')}A45.5 45.5 0 ${b - a > 180 ? 1 : 0} 1 ${point(b).join(' ')}` };
});

export function Companies() {
  const [group, setGroup] = useState('');
  const [active, setActive] = useState('playforwarding');
  const card = useRef<HTMLDivElement>(null);
  const open = companies.find((c) => c.id === active)!;
  // On phones the card sits above the icons, so bring it back into view.
  const show = () => { if (matchMedia('(max-width: 700px)').matches) card.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); };
  const pickGroup = (name: string) => {
    setGroup(group === name ? '' : name);
    if (group !== name) setActive(companies.find((c) => c.group === name)!.id);
  };
  const pick = (c: Company) => { setActive(c.id); if (group && c.group !== group) setGroup(''); show(); };

  return (
    <div className="crew">
      <div>
        <ul className="crew-groups">
          {groups.map((g) => <li key={g.name}><button type="button" style={colour(g.name)} aria-pressed={g.name === group} onClick={() => pickGroup(g.name)}><i aria-hidden="true" />{g.name}<em>{g.total}</em></button></li>)}
        </ul>
        <p className="crew-hint">Select a company to see what its team does. Yellow marks the companies it works with.</p>
      </div>
      <div className="crew-ring">
        <svg viewBox="0 0 100 100" aria-hidden="true">{arcs.map((a) => <path key={a.name} d={a.d} stroke={a.colour} vectorEffect="non-scaling-stroke" />)}</svg>
        {companies.map((c, i) => {
          const [x, y] = point(angle(i));
          const state = (open.with.includes(c.id) ? ' is-linked' : '') + (group && c.group !== group ? ' is-off' : '');
          return <button key={c.id} type="button" className={'crew-dot' + state} style={{ ...colour(c.group), left: `${x}%`, top: `${y}%` }} title={c.name} aria-label={c.name} aria-pressed={c === open} onClick={() => pick(c)}><img src={`assets/media/companies/icons/${c.id}.webp`} width="112" height="112" alt="" /></button>;
        })}
        <div className="crew-card" ref={card} aria-live="polite">
          <img src={`assets/media/companies/${open.id}.webp`} width={open.w} height={open.h} alt="" />
          <h3>{open.name}</h3>
          <p>{open.sector}</p>
          <p className="crew-does">{open.does}</p>
          <p className="crew-with"><b>Works with</b> {open.with.map((id) => companies.find((x) => x.id === id)!.name).join(', ')}</p>
          {open.site && <a className="text-link" href={open.site} target="_blank" rel="noopener">Visit its website</a>}
        </div>
      </div>
    </div>
  );
}
