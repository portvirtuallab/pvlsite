import { useEffect, useRef, useState } from 'react';
import { LazyMotion, domAnimation, useInView, useReducedMotion } from 'motion/react';
import data from './data/flow.json';
import { Scene } from './Scene';

const STEPS = [
  { out: 'Shipping request', icon: 'M8 10h32v22H22l-8 7v-7H8zM15 18h18M15 25h11' },
  { out: 'Client offer', icon: 'M12 6h18l7 7v29H12zM30 6v7h7M18 21h13M18 28h13M18 35h7' },
  { out: 'Transport order', icon: 'M4 13h24v20H4zM28 20h9l7 8v5H28M12 33a4 4 0 1 0 0 .1M35 33a4 4 0 1 0 0 .1' },
  { out: 'Checked documents', icon: 'M10 8h20v30H10zM16 16h8M16 22h6M25 32l6 6 11-13' },
  { out: 'Pre-alert', icon: 'M5 29h38l-6 11H11zM13 29V19h10v10M23 29v-7h9v7M17 19v-8h9' },
  { out: 'Service invoice', icon: 'M12 5h24v37l-6-4-6 4-6-4-6 4zM18 14h12M18 21h12M24 27v7' },
];
const LAST = STEPS.length - 1;

/** The home version of the flow: the shipment travels once, by itself. */
export function Story() {
  const box = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const seen = useInView(box, { amount: 0.5 });
  const [stage, setStage] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (still || held || !seen || stage === LAST) return;
    const t = setTimeout(() => setStage(stage + 1), 2300);
    return () => clearTimeout(t);
  }, [stage, held, seen, still]);

  const now = still ? LAST : stage;
  const press = () => { if (stage === LAST) { setStage(0); setHeld(false); } else setHeld(!held); };
  return (
    <LazyMotion features={domAnimation} strict>
      <div className="voyage">
        <div ref={box} className="voyage-scene flow-scene" data-stage={now}><div className="flow-pan"><Scene mode="sea" stage={now} late={false} /></div>
          {!still && <button type="button" onClick={press}>{stage === LAST ? 'Replay' : held ? 'Play' : 'Pause'}</button>}
        </div>
        <ol>
          {data.stages.map((s, i) => (
            <li key={s.id} className={i < now ? 'is-done' : i === now ? 'is-now' : ''}>
              <svg viewBox="0 0 48 48" aria-hidden="true"><path d={STEPS[i].icon} /></svg>
              <h3>{s.title}</h3>
              <p>{STEPS[i].out}</p>
            </li>
          ))}
        </ol>
      </div>
    </LazyMotion>
  );
}
