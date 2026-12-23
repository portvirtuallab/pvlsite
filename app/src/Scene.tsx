import { m, useReducedMotion } from 'motion/react';

export type Mode = 'sea' | 'air' | 'rail' | 'inland';

const HUB: Record<Mode, number> = { sea: 575, air: 385, rail: 330, inland: 575 };
const ROUTE: Record<Mode, string> = {
  sea: 'M110 388H585V300H690V372H955V388H1110',
  air: 'M110 388H385V290C520 60 860 60 985 290V388H1110',
  rail: 'M110 388H330V326H1010V388H1110',
  inland: 'M110 388H585V350H690V392H955V388H1110',
};

/** The landscape. `stage` runs from 0 to 5; `late` shows the missed collection. */
export function Scene({ mode, stage, late }: { mode: Mode; stage: number; late: boolean }) {
  const still = useReducedMotion();
  const move = { duration: still ? 0 : 1.1, ease: [0.22, 0.61, 0.36, 1] as const };
  const hub = HUB[mode];
  const truckX = stage < 2 ? 0 : stage === 2 && late ? (hub - 130) * 0.5 : hub - 130;
  const onTruck = stage < 4;
  const progress = [0, 0, late ? 0.16 : 0.34, 0.36, 0.82, 1][stage];
  const across = stage === 4 ? 1 : stage === 5 ? 2 : 0;
  const box = (x: number, y: number) => <rect x={x} y={y} width="46" height="24" fill="#F9B233" stroke="#0B2D63" strokeWidth="2" />;
  const dim = (on: boolean) => ({ opacity: on ? 1 : 0.28 });

  return (
    <svg className="flow-svg" viewBox="0 50 1200 392" role="img" aria-label={`Illustrated logistics landscape. The highlighted route goes by ${mode === 'inland' ? 'inland waterway' : mode}.`}>
      <rect width="1200" height="470" fill="#EAF5FC" />
      <circle cx="1070" cy="116" r="38" fill="#FCE0A6" />
      <path d="M0 262 120 176l90 58 128-104 150 118 96-62 120 86H0z" fill="#CFE3F1" />
      <path d="M930 262 1040 186l70 44 90-54v106H930z" fill="#CFE3F1" />
      {/* land and water */}
      <path d="M0 256h650v214H0z" fill="#DDE8F0" />
      <path d="M960 256h240v214H960z" fill="#DDE8F0" />
      <path d="M640 330h330v140H640z" fill="#1B8FCB" />
      <path d="M640 330h330v12H640z" fill="#7CC8EB" />
      <path d="M670 420h70M790 442h90M860 414h60" stroke="#7CC8EB" strokeWidth="3" strokeLinecap="round" />
      <path d="M632 330h16v140h-16zM960 330h14v140h-14z" fill="#8FA3B8" />
      {/* airport */}
      <g style={dim(mode === 'air')}>
        <path d="M310 296h170M925 296h150" stroke="#65758A" strokeWidth="9" /><path d="M320 296h150M935 296h130" stroke="#fff" strokeWidth="2" strokeDasharray="12 9" />
        <path d="M458 292v-76h16v76z" fill="#fff" stroke="#164194" strokeWidth="3" /><path d="M448 198h36l-6 20h-24z" fill="#164194" />
      </g>
      {/* railway and bridge */}
      <g style={dim(mode === 'rail')}>
        <path d="M640 334h330" stroke="#0B2D63" strokeWidth="7" /><path d="M700 336v70M805 336v90M910 336v70" stroke="#44639B" strokeWidth="9" />
        <path d="M0 326h1200" stroke="#44566B" strokeWidth="3" /><path d="M0 332h1200" stroke="#44566B" strokeWidth="5" strokeDasharray="3 11" />
      </g>
      {/* forwarder's office, customs post */}
      <path d="M196 196h84v126h-84z" fill="#fff" stroke="#164194" strokeWidth="3" /><path d="M196 196h84v14h-84z" fill="#164194" />
      <path d="M210 226h56M210 246h56M210 266h56M210 286h56" stroke="#009FE3" strokeWidth="9" strokeDasharray="13 8" />
      <path d="M490 288h62v36h-62z" fill="#fff" stroke="#164194" strokeWidth="3" /><path d="M482 280h78v11h-78z" fill="#0B2D63" /><path d="M552 312h64" stroke="#E84E1B" strokeWidth="5" strokeDasharray="12 7" />
      {/* cranes */}
      <g style={dim(mode === 'sea' || mode === 'inland')} fill="none" stroke="#E84E1B" strokeWidth="7" strokeLinejoin="round">
        <path d="M566 330V140M612 330V140M566 228h46M530 140h246M590 140V92M590 92 530 140M590 92l170 48" />
        <path d="M984 330V166M1020 330V166M984 240h36M1040 166H850M1002 166v-40M1002 126l-136 40M1002 126l38 40" strokeWidth="5" />
        <path d="M716 143v92" stroke="#0B2D63" strokeWidth="3" />
      </g>
      {/* warehouses and road */}
      <path d="M22 322v-68l72-34 72 34v68z" fill="#fff" /><path d="m14 258 80-38 80 38" fill="none" stroke="#164194" strokeWidth="8" strokeLinejoin="round" /><path d="M58 276h72v46H58z" fill="#0B2D63" /><path d="M58 288h72M58 300h72M58 312h72" stroke="#44639B" strokeWidth="2" />
      <path d="M1064 322v-68l62-32 62 32v68z" fill="#fff" /><path d="m1056 258 70-36 70 36" fill="none" stroke="#009FE3" strokeWidth="8" strokeLinejoin="round" /><path d="M1096 278h60v44h-60z" fill="#0B2D63" /><path d="M1096 290h60M1096 302h60" stroke="#44639B" strokeWidth="2" />
      <path d="M0 372h632v36H0zM974 372h226v36H974z" fill="#56677B" /><path d="M8 390h616M982 390h210" stroke="#fff" strokeWidth="2" strokeDasharray="16 13" />
      {/* the three flows */}
      <path d="M94 214C130 130 190 120 236 186M252 188C330 60 520 40 590 84M604 84C760 20 1010 60 1120 212" fill="none" stroke="#007EB6" strokeWidth="3" strokeDasharray="9 7" />
      <path d="M80 214C100 90 200 70 226 186" fill="none" stroke="#A8330F" strokeWidth="4" strokeDasharray="1 9" strokeLinecap="round" />
      <path d={ROUTE[mode]} fill="none" stroke="#0B2D63" strokeOpacity=".28" strokeWidth="6" strokeLinejoin="round" />
      <m.path d={ROUTE[mode]} fill="none" stroke="#F9B233" strokeWidth="6" strokeLinejoin="round" initial={false} animate={{ pathLength: progress, opacity: progress ? 1 : 0 }} transition={move} />
      {/* main transport: only the chosen one carries the cargo */}
      {mode === 'sea' && <m.g initial={false} animate={{ x: across ? 24 : 0 }} transition={move}><path d="M672 366h262l-24 48H700z" fill="#0B2D63" /><path d="M676 376h252" stroke="#E84E1B" strokeWidth="5" /><path d="M876 304h36v62h-36z" fill="#fff" /><path d="M882 312h24v9h-24z" fill="#164194" /><path d="M756 340h46v24h-46zM806 314h46v24h-46z" fill="#009FE3" /><path d="M806 340h46v24h-46zM756 314h46v24h-46z" fill="#E84E1B" />{across > 0 && box(704, 340)}</m.g>}
      {mode === 'inland' && <m.g initial={false} animate={{ x: across ? 34 : 0 }} transition={move}><path d="M672 392h248l-12 26H684z" fill="#0B2D63" /><path d="M872 360h34v32h-34z" fill="#fff" stroke="#0B2D63" strokeWidth="2" /><path d="M770 368h46v24h-46z" fill="#009FE3" />{across > 0 && box(716, 368)}</m.g>}
      {mode === 'rail' && <m.g initial={false} animate={{ x: [0, 420, 690][across] }} transition={move}><path d="M236 298h52v26h-52z" fill="#009FE3" /><path d="M350 292h50l12 14v18h-62z" fill="#164194" /><path d="M384 297h12l7 9h-19z" fill="#CBE9F9" /><path d="M232 324h182" stroke="#0B2D63" strokeWidth="5" />{across > 0 && box(296, 299)}</m.g>}
      {mode === 'air' && <m.g initial={false} animate={{ x: [0, 330, 620][across], y: [0, -170, 0][across] }} transition={move}><path d="M340 276h92c14 0 24 6 28 13H350l-22-34h12z" fill="#fff" stroke="#0B2D63" strokeWidth="3" strokeLinejoin="round" /><path d="M378 284h34l-30 20h-14z" fill="#164194" />{across > 0 && <rect x="372" y="277" width="22" height="9" fill="#F9B233" />}</m.g>}
      <m.g initial={false} animate={{ x: truckX }} transition={move}>
        <path d="M94 392h104v7H94z" fill="#0B2D63" /><path d="M164 368h22l14 14v14h-36z" fill="#164194" /><path d="M178 373h7l8 9h-15z" fill="#CBE9F9" />
        {onTruck && box(108, 367)}
        <g fill="#10233D"><circle cx="112" cy="402" r="7" /><circle cx="132" cy="402" r="7" /><circle cx="182" cy="402" r="7" /></g>
      </m.g>
      {stage === 5 && box(1103, 296)}
      {late && stage >= 2 && <g><circle cx={truckX + 200} cy="352" r="15" fill="#E84E1B" /><path d={`M${truckX + 200} 344v9M${truckX + 200} 359v.5`} stroke="#fff" strokeWidth="4" strokeLinecap="round" /></g>}
    </svg>
  );
}
