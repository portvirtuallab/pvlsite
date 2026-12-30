import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LazyMotion, animate, domAnimation, m, useInView, useMotionValue, useMotionValueEvent, useReducedMotion } from 'motion/react';

const FAMILY = [
  { href: 'solutions.html#openlab', logo: 'open-lab', w: 880, h: 260, name: 'Port Virtual Open Lab', text: 'An exclusive space for your centre in our virtual campus.' },
  { href: 'solutions.html#flash', logo: 'flash', w: 566, h: 260, name: 'Port Virtual Flash', text: 'One operation against the clock, in three and a half hours.' },
  { href: 'port-virtual-world.html', logo: 'world', w: 525, h: 260, name: 'Port Virtual World', text: 'Explore how port communities are built.' },
  { href: 'https://pvl-game.ctnaval.com/dashboard', logo: 'game', w: 505, h: 260, name: 'Port Virtual Game', text: 'Trade across the Mediterranean and beat your rivals.' },
  { href: 'chiron.html', logo: 'chiron', w: 330, h: 300, name: 'CHIRON', text: 'Training of Trainers for PVL teachers.' },
];

type Point = [number, number];
type Route = { w: number; h: number; d: string; stops: number[] };

/** A polyline with rounded corners. */
function rounded(points: Point[], radius: number) {
  let d = `M${points[0]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const toward = (p: Point): Point => {
      const len = Math.hypot(p[0] - b[0], p[1] - b[1]) || 1;
      const r = Math.min(radius, len / 2) / len;
      return [b[0] + (p[0] - b[0]) * r, b[1] + (p[1] - b[1]) * r];
    };
    d += `L${toward(a)}Q${b} ${toward(c)}`;
  }
  return d + `L${points[points.length - 1]}`;
}

/** The route weaves over one card and under the next, or runs row by row on narrow screens. */
function plan(box: HTMLElement): Route {
  const cards = [...box.querySelectorAll<HTMLElement>('li')].map((el) => ({ l: el.offsetLeft, r: el.offsetLeft + el.offsetWidth, t: el.offsetTop, b: el.offsetTop + el.offsetHeight }));
  const w = box.offsetWidth, h = box.offsetHeight;
  const rows: (typeof cards)[] = [];
  for (const card of cards) {
    if (rows.length && rows[rows.length - 1][0].t === card.t) rows[rows.length - 1].push(card);
    else rows.push([card]);
  }
  const half = (rows[0][1].l - rows[0][0].r) / 2, bleed = box.getBoundingClientRect().left + 30, out = w + bleed;
  const mid = (k: (typeof cards)[0]) => (k.l + k.r) / 2;
  const points: Point[] = [[-bleed, rows[0][0].t - half]], marks: Point[] = [];
  if (rows.length === 1) {
    // One row: over a card, down the gap, under the next.
    cards.forEach((k, i) => {
      const y = i % 2 ? k.b + half : k.t - half;
      marks.push([mid(k), y]);
      if (i === cards.length - 1) { points.push([out, y]); return; }
      points.push([k.r + half, y], [k.r + half, i % 2 ? k.t - half : k.b + half]);
    });
  } else {
    // Several rows: along the top of each one, turning at the edges.
    rows.forEach((row, i) => {
      const y = row[0].t - half, side = i % 2 ? -half : w + half;
      const next = i === rows.length - 1 ? row[0].b + half : rows[i + 1][0].t - half;
      row.forEach((k) => marks.push([mid(k), y]));
      points.push([side, y], [side, next]);
      if (i === rows.length - 1) points.push([i % 2 ? out : -bleed, next]);
    });
  }
  const d = rounded(points, Math.min(half, 26));
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  const total = path.getTotalLength();
  const best = marks.map(() => [Infinity, 0]);
  for (let i = 0; i <= 400; i++) {
    const p = path.getPointAtLength((total * i) / 400);
    marks.forEach((k, n) => {
      const dist = Math.hypot(p.x - k[0], p.y - k[1]);
      if (dist < best[n][0]) best[n] = [dist, i / 400];
    });
  }
  return { w, h, d, stops: best.map((x) => x[1]) };
}

export function Family() {
  const box = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const unit = useRef<SVGGElement>(null);
  const [route, setRoute] = useState<Route>();
  const [near, setNear] = useState(-1);
  const still = useReducedMotion();
  const seen = useInView(box, { amount: 0.6 });
  const at = useMotionValue(0);

  useLayoutEffect(() => {
    const el = box.current!;
    const watch = new ResizeObserver(() => setRoute(plan(el)));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const place = (v: number) => {
    if (!route || !line.current || !unit.current) return;
    const total = line.current.getTotalLength();
    const p = line.current.getPointAtLength(total * v);
    const q = line.current.getPointAtLength(Math.min(total, total * v + 1));
    const back = line.current.getPointAtLength(Math.max(0, total * v - 1));
    unit.current.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${(Math.atan2(q.y - back.y, q.x - back.x) * 180) / Math.PI})`);
    setNear(route.stops.findIndex((s) => Math.abs(s - v) < 0.06));
  };
  useMotionValueEvent(at, 'change', place);
  useEffect(() => { if (!still) place(at.get()); }, [route, still]);

  // One pass each time the family comes into view. It never loops.
  useEffect(() => {
    if (still || !seen) return;
    at.set(0);
    const run = animate(at, 1, { duration: 4.8, ease: [0.4, 0, 0.4, 1], delay: 0.3 });
    return () => run.stop();
  }, [seen, still]);

  const visit = (i: number) => { if (route && !still) animate(at, route.stops[i], { type: 'spring', stiffness: 60, damping: 16 }); };

  return (
    <LazyMotion features={domAnimation} strict>
      <div className="fam" ref={box}>
        {route && (
          <svg className="fam-line" width={route.w} height={route.h} aria-hidden="true">
            <path ref={line} d={route.d} className="fam-base" />
            <m.path d={route.d} className="fam-done" style={{ pathLength: still ? 1 : at }} />
            {!still && <g ref={unit}><rect x="-19" y="-9" width="38" height="18" rx="2" /><path d="M-11 -5v10M-4 -5v10M4 -5v10M11 -5v10" /></g>}
          </svg>
        )}
        <ul className="family">
          {FAMILY.map((f, i) => (
            <li key={f.logo} className={i === near ? 'is-near' : ''} onPointerEnter={() => visit(i)} onFocus={() => visit(i)}>
              <a href={f.href}><img src={`assets/media/family/${f.logo}.webp`} alt={f.name} width={f.w} height={f.h} /><span>{f.text}</span></a>
            </li>
          ))}
        </ul>
      </div>
    </LazyMotion>
  );
}
