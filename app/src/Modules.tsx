import { useEffect, useState } from 'react';
import modules from './data/modules.json';

const PREFIX = '#module-';
const fromHash = () => modules.find((m) => PREFIX + m.id === location.hash)?.id;

export function Modules() {
  const [active, setActive] = useState(() => fromHash() ?? modules[0].id);
  useEffect(() => {
    const sync = () => {
      const id = fromHash();
      if (!id) return;
      setActive(id);
      document.getElementById('modules')?.scrollIntoView();
    };
    addEventListener('hashchange', sync);
    return () => removeEventListener('hashchange', sync);
  }, []);
  const m = modules.find((x) => x.id === active)!;
  const choose = (id: string) => { setActive(id); history.replaceState(null, '', PREFIX + id); };
  return (
    <div className="mods">
      <div className="mods-list">
        {['Transport', 'Trade and risk'].map((group) => (
          <div key={group} role="group" aria-label={group}>
            <h3>{group}</h3>
            {modules.filter((x) => x.group === group).map((x) => (
              <button key={x.id} type="button" aria-pressed={x.id === active} aria-controls="mod-detail" onClick={() => choose(x.id)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d={x.icon} /></svg>{x.name}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="mods-detail" id="mod-detail" role="region" aria-live="polite" aria-label={`${m.name} module`}>
        <div className="mods-top">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={m.icon} /></svg>
          {m.logo && <img src={`assets/media/companies/${m.logo}.webp`} alt={`${m.company}, simulated company`} />}
        </div>
        <h3>{m.name}</h3>
        <p>{m.about}</p>
        <dl>
          <div><dt>Students practise</dt><dd>{m.practise}</dd></div>
          <div><dt>Why it matters</dt><dd>{m.benefit}</dd></div>
          <div><dt>Educators can assess</dt><dd>{m.assess}</dd></div>
          <div className="mods-output"><dt>Example output</dt><dd>{m.output}</dd></div>
        </dl>
      </div>
    </div>
  );
}
