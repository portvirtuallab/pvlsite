import { useEffect, useRef, useState } from 'react';
import data from './data/companies.json';

type Company = { id: string; logo?: string; w?: number; h?: number; name: string; group: string; sector: string; does: string; with: string[]; module?: string; site?: string };
const companies = data as Company[];
const GROUPS = ['All', 'Transport', 'Forwarding', 'Trade and services'];

const Logo = ({ c }: { c: Company }) => (
  <span className="co-logo">{c.logo ? <img src={`assets/media/companies/${c.logo}.webp`} alt="" width={c.w} height={c.h} /> : <b>{c.name}</b>}</span>
);

export function Companies() {
  const [group, setGroup] = useState('All');
  const [term, setTerm] = useState('');
  const [active, setActive] = useState('playforwarding');

  const board = useRef<HTMLDivElement>(null);
  const moved = useRef<'tile' | 'link' | null>(null);

  // On narrow screens the card opens under its tile, so keep both in view.
  useEffect(() => {
    if (!moved.current) return;
    const tile = board.current?.querySelector<HTMLElement>('[aria-pressed=true]');
    if (moved.current === 'link') tile?.focus({ preventScroll: true });
    if (matchMedia('(max-width: 1100px)').matches) tile?.scrollIntoView({ block: 'start', behavior: 'instant' });
    moved.current = null;
  }, [active]);

  const word = term.trim().toLowerCase();
  const list = companies.filter((c) => (group === 'All' || c.group === group) && `${c.name} ${c.sector} ${c.does}`.toLowerCase().includes(word));
  const open = list.find((c) => c.id === active) ?? list[0];
  const choose = (id: string) => { moved.current = 'link'; setGroup('All'); setTerm(''); setActive(id); };

  return (
    <div>
      <div className="co-tools">
        <div className="co-groups" role="group" aria-label="Type of company">
          {GROUPS.map((g) => <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}
        </div>
        <input type="search" aria-label="Search by company, sector or role" placeholder="Search, for example rail" value={term} onChange={(e) => setTerm(e.target.value)} />
        <p role="status">{list.length} {list.length === 1 ? 'company' : 'companies'}</p>
      </div>
      {open ? (
        <div className="co-board" ref={board}>
          {list.flatMap((c) => {
            const tile = (
              <button key={c.id} type="button" className={'co-tile' + (open.with.includes(c.id) ? ' is-linked' : '')} aria-pressed={c === open} onClick={() => { if (c !== open) moved.current = 'tile'; setActive(c.id); }}>
                <Logo c={c} />
                <span className="co-name">{c.name}</span>
                <span className="co-sector">{c.sector}</span>
              </button>
            );
            if (c !== open) return [tile];
            return [tile, (
              <div key="detail" className="co-detail" aria-live="polite">
                <Logo c={c} />
                <h3>{c.name}</h3>
                <p>{c.sector}</p>
                <h4>What the team handles</h4>
                <p>{c.does}</p>
                <h4>Works with</h4>
                <ul>{c.with.map((id) => <li key={id}><button type="button" onClick={() => choose(id)}>{companies.find((x) => x.id === id)!.name}</button></li>)}</ul>
                <p className="co-links">{c.site && <a href={c.site} target="_blank" rel="noopener">Visit its website</a>}{c.module && <a href={`index.html#module-${c.module}`}>See its module</a>}</p>
              </div>
            )];
          })}
        </div>
      ) : <p>No company matches. Try another word, such as “road”.</p>}
    </div>
  );
}
