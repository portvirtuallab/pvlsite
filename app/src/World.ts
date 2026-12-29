import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* The logistics community: one scene, built in code, that the scroll drives.
   Progress runs from 0 to 7: one unit for each of the six stages, plus the close. */

export type FlowId = 'physical' | 'information' | 'financial';
export type Place = keyof typeof PLACES;
type V3 = [number, number, number];

const C = {
  navy: 0x0b2d63, blue: 0x164194, cyan: 0x009fe3, yellow: 0xf9b233, coral: 0xe84e1b, white: 0xffffff,
  land: 0xdde2e6, edge: 0xb4bfca, yard: 0xc9d0d7, road: 0x66717f, wall: 0xf2f3f3, roof: 0xaab4be, glass: 0x4b7f9f,
  grass: 0xafc4a8, tree: 0x4c7a57, dark: 0x22344f, steel: 0x8d9aa8, crane: 0x2b5c97, slate: 0x46566a, brick: 0xa9543a,
};
/** Container colours seen in a real yard. */
const TONES = [0x1f4368, 0x7d8894, 0x9f4231, 0x2f6d84, 0xe3e6e8, 0x34629a, 0x1f4368, 0xb98a3a];
/** Company signs: cell in platform-signs.webp, centre, width. Cells without a logo are lettered. */
const SIGNS: [number, V3, number][] = [
  [0, [-18.4, 4, -10.7], 2.9], [1, [-23.2, 3.35, 6.8], 2.6], [2, [-18.8, 3.35, 6.8], 2.6], [3, [-13.5, 4.9, 6.2], 3.5], [4, [-10.4, 4.85, -11.1], 2.5], [5, [-13.6, 6.35, -12.6], 2.6],
  [6, [1.6, 2.85, -2.5], 2.5], [7, [11, 3.05, -11.2], 3.3], [8, [7.5, 4.4, -4.55], 3], [9, [1, 2.2, -17.6], 2.3], [10, [-23.4, 1.75, 9.9], 2],
  [11, [27.4, 3.4, -2.6], 2.9], [12, [15.6, 3.05, -2.7], 2.6], [13, [21.6, 3.5, -2.5], 2.6],
];
const LETTERED: Record<number, string> = { 6: 'Play Customs', 9: 'SDG Inland' };
const FLOW_COLOURS: Record<FlowId, number> = { physical: 0x0a6fd1, information: 0xf08a1c, financial: 0x1f9d62 };

/** Where each label sits. */
export const PLACES = {
  exporter: [-20.6, 5.3, -12], warehouse: [-21, 4.4, 4.5], forwarder: [-13.5, 6.3, 4.5], finance: [-11.6, 7.6, -13.4],
  customs: [1.6, 4, -3.4], terminal: [20.5, 9.4, 3.6], maritime: [21, 5.4, 8.2], airfreight: [11, 4.5, -12],
  railway: [7.5, 5.7, -5], inland: [-3.4, 3.2, -16], haulier: [-19, 2.4, 8.6],
} satisfies Record<string, V3>;

/** Camera positions a visitor can ask for by choosing something. */
const LOOK: Record<string, { t: V3; az: number; el: number; span: number }> = {
  exporter: { t: [-20, 2, -12], az: 14, el: 18, span: 19 }, warehouse: { t: [-20, 1, 5], az: 24, el: 22, span: 26 },
  forwarder: { t: [-13.5, 2.9, 4.5], az: 12, el: 13, span: 13 }, finance: { t: [-12, 3.6, -13], az: 12, el: 16, span: 16 },
  customs: { t: [2.6, 1.5, -2.6], az: 14, el: 18, span: 15 }, terminal: { t: [17, 2, 4], az: 26, el: 22, span: 34 },
  maritime: { t: [12.2, 2.7, 8], az: 8, el: 12, span: 17 }, airfreight: { t: [11.5, 1.6, -14], az: 6, el: 34, span: 17 },
  railway: { t: [7.5, 2, -6], az: 12, el: 16, span: 17 }, inland: { t: [-2.4, 0.8, -16], az: 14, el: 22, span: 16 },
  haulier: { t: [-20.6, 1.1, 8.6], az: 12, el: 12, span: 11 }, all: { t: [1, 0, -3], az: 18, el: 40, span: 70 },
};

const KEYS: { p: number; t: V3; az: number; el: number; span: number }[] = [
  { p: 0, t: [1, 0, -3], az: 34, el: 30, span: 68 },
  { p: 0.85, t: [1, 0, -3], az: 22, el: 35, span: 64 },
  { p: 1.22, t: [-18.6, 0.9, 7], az: 30, el: 18, span: 20 },
  { p: 1.8, t: [-18.4, 0.9, 7], az: 18, el: 16, span: 17 },
  { p: 2.2, t: [-13.5, 1.7, 5], az: -16, el: 15, span: 17 },
  { p: 2.85, t: [-13.5, 1.7, 5], az: 2, el: 13, span: 15 },
  { p: 3.06, t: [-14, 0.6, 7], az: 14, el: 26, span: 24 },
  { p: 3.18, t: [-5, 0.6, 2], az: 12, el: 36, span: 26 },
  { p: 3.31, t: [9, 1, 2.5], az: 10, el: 32, span: 26 },
  { p: 3.42, t: [13.7, 3, 6], az: 4, el: 9, span: 25 },
  { p: 3.66, t: [13.7, 3, 6.5], az: 10, el: 12, span: 25 },
  { p: 3.82, t: [1, 0, -3], az: 16, el: 38, span: 70 },
  { p: 4.0, t: [1, 0, -3], az: 14, el: 40, span: 70 },
  { p: 4.25, t: [13.7, 3.4, 9], az: 22, el: 20, span: 11 },
  { p: 4.85, t: [13.7, 3.4, 9], az: 8, el: 14, span: 10 },
  { p: 5.25, t: [0, 1, -4], az: 24, el: 34, span: 58 },
  { p: 5.85, t: [0, 1, -4], az: 4, el: 46, span: 58 },
  { p: 6.3, t: [13.7, 2.75, 9.4], az: 0, el: 5, span: 5.4 },
  { p: 7, t: [13.7, 2.75, 9.4], az: 0, el: 5, span: 5.4 },
];

const FOV = 20;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * 2;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const part = (p: number, a: number, b: number) => ease((p - a) / (b - a));
const lerp = THREE.MathUtils.lerp;

/** Collects simple shapes and merges them into one mesh, so a whole district is one draw call. */
class Kit {
  private parts: THREE.BufferGeometry[] = [];
  add(g: THREE.BufferGeometry, colour: number, x = 0, y = 0, z = 0, ry = 0) {
    const geo = g.index ? g.toNonIndexed() : g;
    geo.rotateY(ry); geo.translate(x, y, z);
    const c = new THREE.Color(colour), n = geo.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
    geo.deleteAttribute('uv');
    this.parts.push(geo);
    return this;
  }
  /** Box standing on y. */
  box(w: number, h: number, d: number, x: number, y: number, z: number, colour: number, ry = 0) {
    return this.add(new THREE.BoxGeometry(w, h, d), colour, x, y + h / 2, z, ry);
  }
  tube(r: number, len: number, x: number, y: number, z: number, colour: number, axis: 'x' | 'y' | 'z' = 'y', r2 = r) {
    const g = new THREE.CylinderGeometry(r2, r, len, 14);
    if (axis === 'x') g.rotateZ(-Math.PI / 2);
    if (axis === 'z') g.rotateX(Math.PI / 2);
    return this.add(g, colour, x, y, z);
  }
  mesh(material: THREE.Material) {
    const m = new THREE.Mesh(mergeGeometries(this.parts), material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

const curve = (pts: V3[], tension = 0.12) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', tension);
const arc = (a: V3, b: V3, h: number) => new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, h * 2, (a[2] + b[2]) / 2), new THREE.Vector3(...b));

const ROUTE = curve([[-19, 0, 8.6], [-15, 0, 8.6], [-10.6, 0, 8.6], [-9.4, 0, 7.4], [-9.4, 0, 3], [-9.4, 0, 0.6], [-8, 0, -0.5], [-3, 0, -0.5], [4, 0, -0.5], [7.4, 0, -0.5], [8.6, 0, 0.6], [8.6, 0, 2.2], [9.8, 0, 3.4], [11.4, 0, 3.4], [13.7, 0, 3.4]]);
const ON_TRUCK = 0.42;
const DECK: V3 = [13.7, 2.42, 9.44];

export class World {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(FOV, 1, 1, 900);
  private sun = new THREE.DirectionalLight(0xfff2de, 2.9);
  private solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  private water!: THREE.ShaderMaterial; private signs!: THREE.CanvasTexture; private signMat!: THREE.MeshBasicMaterial;
  private truck!: THREE.Object3D; private box!: THREE.Object3D; private ship!: THREE.Object3D; private barge!: THREE.Object3D;
  private plane!: THREE.Object3D; private trolley!: THREE.Object3D; private spreader!: THREE.Object3D; private cables!: THREE.Mesh;
  private train: THREE.Object3D[] = []; private traffic: THREE.Object3D[] = [];
  private flows = {} as Record<FlowId, { group: THREE.Group; tube: THREE.MeshBasicMaterial; dots: THREE.InstancedMesh; curves: THREE.Curve<THREE.Vector3>[]; on: boolean; level: number }>;
  private rings!: THREE.InstancedMesh; private ringMat!: THREE.MeshBasicMaterial;
  private sheets: THREE.Mesh[] = []; private bars: THREE.Mesh[] = []; private barMat!: THREE.MeshStandardMaterial;
  private target = 0; private p = 0; private time = 0; private last = 0; private frame = 0;
  private look: string | null = null; private lookLevel = 0; private lookKey = LOOK.all;
  private at = { t: new THREE.Vector3(1, 0, -2), az: 34, el: 27, span: 78 };
  private w = 1; private h = 1; private left = 0; private right = 0; private slow = 0; private count = 0;
  private visible = false; private gone = false; private tmp = new THREE.Vector3(); private m4 = new THREE.Matrix4();
  paused = false;
  onFrame: ((project: (place: Place) => { x: number; y: number; ok: boolean }, p: number) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, private opts: { small: boolean; still: boolean }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, opts.small ? 1.35 : 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.scene.add(new THREE.HemisphereLight(0xf4f8ff, 0xa3adb8, 1.5));
    this.sun.position.set(-34, 60, 38);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(opts.small ? 1024 : 2048);
    Object.assign(this.sun.shadow.camera, { left: -44, right: 44, top: 34, bottom: -34, near: 10, far: 140 });
    this.sun.shadow.normalBias = 0.06;
    this.sun.shadow.radius = 3;
    this.scene.add(this.sun);
    this.signage(); this.ground(); this.districts(); this.port(); this.vehicles(); this.container(); this.links(); this.insight();
    this.p = this.target;
  }

  /* ---------- building ---------- */
  private ground() {
    this.water = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){
          float a = n(v*vec2(.5,.9) + vec2(t*.22, t*.1)), b = n(v*vec2(1.3,2.4) - vec2(t*.3, -t*.16));
          float w = a*.62 + b*.38;
          vec3 c = mix(vec3(.09,.30,.45), vec3(.15,.40,.54), smoothstep(.15,.85,w));
          c += vec3(.5,.6,.62) * smoothstep(.0,.045, .045 - abs(w-.56)) * .13;
          gl_FragColor = vec4(c, 1.);
        }`,
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(62, 38), this.water);
    sea.rotation.x = -Math.PI / 2; sea.position.set(1, -0.7, -3);
    this.scene.add(sea);

    const k = new Kit();
    k.box(62, 1.4, 38, 1, -2.12, -3, 0x143f5c);
    k.box(22, 1.3, 33, -19, -1.3, -5.5, C.land).box(35, 1.3, 28, 14.5, -1.3, -8, C.land);
    k.box(62.6, 0.9, 38.6, 1, -3, -3, C.edge);
    // green areas
    for (const [x, z, w, d] of [[-26.5, -6.8, 5, 8], [-14, -5.5, 8, 4.6], [27.5, -10.8, 7, 5.4], [-27.6, 8, 3.4, 5], [3, -12, 6, 5]]) k.box(w, 0.05, d, x, 0, z, C.grass);
    // roads
    const road = (x: number, z: number, w: number, d: number) => k.box(w, 0.06, d, x, 0, z, C.road);
    road(1, -1, 62, 2.1); road(-15.2, 8.6, 13.6, 1.5); road(-9.4, 3.9, 1.5, 10.6); road(8.6, 1.4, 1.5, 4.8); road(17.6, 3.4, 19.5, 1.3); road(-16.4, -6, 1.4, 10);
    for (let x = -29; x < 32; x += 2) k.box(0.9, 0.07, 0.09, x, 0, -1, C.white);
    // bridges over the river
    k.box(5.6, 0.34, 2.5, -5.5, -0.32, -1, C.steel).box(5.6, 0.34, 2.6, -5.5, -0.32, -7, C.steel);
    for (const z of [0.12, -2.12]) k.box(5.6, 0.34, 0.1, -5.5, 0, z, C.wall);
    // railway: two tracks
    for (const z of [-6.4, -7.6]) {
      k.box(62, 0.05, 1, 1, 0, z, 0xbfccd9);
      for (const s of [-0.24, 0.24]) k.box(62, 0.12, 0.06, 1, 0, z + s, 0x5d7089);
    }
    // runway
    k.box(28.6, 0.06, 2.9, 16.7, 0, -18.4, 0x7e90a7).box(9, 0.06, 3.6, 12, 0, -15.4, 0xa9b8c9);
    for (let x = 4; x < 31; x += 2.2) k.box(1.1, 0.08, 0.12, x, 0, -18.4, C.white);
    // trees
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const tree = (x: number, z: number) => { const s = 0.55 + r() * 0.5; k.tube(0.05, 0.4, x, 0.2, z, 0x8a7a68); k.add(new THREE.IcosahedronGeometry(0.42 * s + 0.12, 1), r() > 0.4 ? C.tree : 0x6b9468, x, 0.3 + 0.42 * s + 0.12, z); };
    for (let i = 0; i < 15; i++) tree(-28.6 + r() * 4.2, -10.4 + r() * 7.4);
    for (let i = 0; i < 13; i++) tree(-17.4 + r() * 7.2 + (i % 2 ? 0 : 0.2), -7.5 + r() * 4);
    for (let i = 0; i < 14; i++) tree(24.4 + r() * 6.4, -13.2 + r() * 4.8);
    for (let i = 0; i < 7; i++) tree(-29 + r() * 2.8, 5.8 + r() * 4.4);
    for (let i = 0; i < 9; i++) tree(0.4 + r() * 5.2, -14.2 + r() * 4.4);
    for (let i = 0; i < 4; i++) tree(-14.4 + i * 1.1, 10.4);
    // street lamps, quay edge and parked cars give the scene its scale
    for (let x = -27; x < 31; x += 4.4) k.box(0.05, 1.05, 0.05, x, 0, 0.24, C.slate).box(0.05, 0.04, 0.5, x, 1.05, 0.02, C.slate);
    k.box(34.8, 0.1, 0.22, 14.5, 0, 5.86, C.brick).box(22, 0.1, 0.18, -19, 0, 10.88, C.steel);
    for (let x = -2; x < 31; x += 1.7) k.box(0.12, 0.18, 0.12, x, 0.08, 5.8, C.dark);
    const cars = [0xf4f5f6, 0x2b3440, 0x8a95a1, 0x7a2f2a, 0x2f4f78];
    const park = (x0: number, z: number, n: number) => { for (let i = 0; i < n; i++) if (r() > 0.22) { const c = cars[Math.floor(r() * 5)], x = x0 + i * 0.42; k.box(0.24, 0.13, 0.54, x, 0.07, z, c).box(0.21, 0.11, 0.3, x, 0.19, z - 0.03, C.dark); } };
    park(-27, 1.2, 14); park(-17.6, 1.2, 14); park(-24.6, -9.6, 14); park(24.8, -5.2, 13); park(7.2, -10.4, 16);
    this.scene.add(k.mesh(this.solid));
  }

  /** Company logos, one shared picture for every sign. */
  private signage() {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 800;
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, 1280, 800);
    this.signs = new THREE.CanvasTexture(c); this.signs.colorSpace = THREE.SRGBColorSpace; this.signs.anisotropy = 8;
    this.signMat = new THREE.MeshBasicMaterial({ map: this.signs });
    const img = new Image();
    img.onload = () => {
      if (this.gone) return;
      g.drawImage(img, 0, 0); g.fillStyle = '#0B2D63'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 43px Sora, Arial, sans-serif';
      for (const [cell, name] of Object.entries(LETTERED)) g.fillText(name, (+cell % 4) * 320 + 160, Math.floor(+cell / 4) * 200 + 100, 292);
      this.signs.needsUpdate = true; this.wake();
    };
    img.src = 'assets/media/platform-signs.webp';
    const boards = new Kit(), faces: THREE.BufferGeometry[] = [];
    for (const [cell, at, w] of SIGNS) {
      const h = w * 0.625;
      boards.box(w + 0.14, h + 0.14, 0.1, at[0], at[1] - h / 2 - 0.07, at[2] - 0.07, C.slate);
      for (const x of [-0.36, 0.36]) boards.box(0.09, 0.6, 0.09, at[0] + x * w, at[1] - h / 2 - 0.6, at[2] - 0.1, C.slate);
      faces.push(this.face(cell, w).translate(...at));
    }
    this.scene.add(boards.mesh(this.solid), new THREE.Mesh(mergeGeometries(faces), this.signMat));
  }
  private face(cell: number, w: number) {
    const g = new THREE.PlaneGeometry(w, w * 0.625), uv = g.attributes.uv, x = cell % 4, y = Math.floor(cell / 4);
    for (let i = 0; i < 4; i++) uv.setXY(i, (x + uv.getX(i)) / 4, 1 - (y + 1 - uv.getY(i)) / 4);
    return g;
  }

  private districts() {
    const k = new Kit();
    const windows = (x: number, z: number, w: number, d: number, floors: number, y0 = 0.35, colour = C.glass) => {
      for (let f = 0; f < floors; f++) {
        const y = y0 + f * 0.85;
        k.box(w + 0.06, 0.52, d - 0.4, x, y, z, colour).box(w - 0.4, 0.52, d + 0.06, x, y, z, colour);
        for (let m = -w / 2 + 0.5; m < w / 2 - 0.3; m += 0.42) k.box(0.05, 0.52, d + 0.1, x + m, y, z, C.wall);
        for (let m = -d / 2 + 0.5; m < d / 2 - 0.3; m += 0.42) k.box(w + 0.1, 0.52, 0.05, x, y, z + m, C.wall);
      }
    };
    /** Cooling units and skylights on a flat roof. */
    const plant = (x: number, y: number, z: number, n: number, step = 1.3) => { for (let i = 0; i < n; i++) k.box(0.62, 0.26, 0.5, x + i * step, y, z, C.steel).box(0.4, 0.08, 0.34, x + i * step, y + 0.26, z, C.slate); };
    // exporter: a factory with a saw-tooth roof
    k.box(9, 2, 5.4, -21, 0, -13.5, C.wall).box(9.2, 0.18, 5.6, -21, 2, -13.5, C.roof);
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Shape([new THREE.Vector2(-1, 0), new THREE.Vector2(1, 0), new THREE.Vector2(1, 0.9)]);
      k.add(new THREE.ExtrudeGeometry(s, { depth: 5.2, bevelEnabled: false }), i % 2 ? C.roof : C.steel, -24.1 + i * 2.1, 2.16, -16.1);
    }
    k.tube(0.32, 4.6, -26.6, 2.3, -14.6, C.wall).tube(0.34, 0.5, -26.6, 4.3, -14.6, C.coral);
    for (let i = 0; i < 4; i++) k.box(1.1, 1.1, 0.1, -24 + i * 2, 0, -10.78, C.navy);
    // warehouse and distribution centre
    k.box(8.6, 2.1, 4.8, -21, 0, 4.5, C.wall).box(8.9, 0.22, 5.1, -21, 2.1, 4.5, C.roof).box(8.62, 0.3, 4.82, -21, 1.6, 4.5, C.blue); plant(-24, 2.32, 3.2, 5, 1.5);
    for (let i = 0; i < 4; i++) k.box(1.2, 1.15, 0.12, -24 + i * 2, 0, 6.92, C.navy).box(1.35, 0.12, 0.5, -24 + i * 2, 1.2, 7.05, C.slate);
    k.box(9.4, 0.04, 2.6, -21, 0, 8.4, C.yard);
    // freight forwarder
    k.box(4.4, 3.5, 3.4, -13.5, 0, 4.5, C.wall); windows(-13.5, 4.5, 4.4, 3.4, 4); k.box(4.7, 0.2, 3.7, -13.5, 3.5, 4.5, C.navy).box(1.4, 0.5, 1, -13.9, 3.7, 4.2, C.roof); plant(-12.6, 3.7, 3.7, 2, 0.8);
    k.box(1.2, 0.8, 0.1, -13.5, 0, 6.22, C.yellow).box(5.6, 0.04, 5, -13.5, 0, 4.7, C.yard);
    // finance and insurance
    k.box(2.8, 5.2, 2.8, -13.6, 0, -14, C.wall); windows(-13.6, -14, 2.8, 2.8, 6); k.box(3, 0.2, 3, -13.6, 5.2, -14, C.slate);
    k.box(2.6, 3.6, 3, -10.4, 0, -12.6, C.slate); windows(-10.4, -12.6, 2.6, 3, 4, 0.35, 0xbfe3f5); k.box(2.8, 0.18, 3.2, -10.4, 3.6, -12.6, C.navy);
    // customs, with its gate over the road
    k.box(3.6, 1.7, 2.4, 1.6, 0, -3.7, C.wall); windows(1.6, -3.7, 3.6, 2.4, 2, 0.3); k.box(3.9, 0.2, 2.7, 1.6, 1.7, -3.7, C.slate);
    k.box(0.2, 1.8, 0.2, 5, 0, 0.3, C.navy).box(0.2, 1.8, 0.2, 5, 0, -2.3, C.navy).box(0.5, 0.24, 3, 5, 1.7, -1, C.navy);
    // air cargo terminal and tower
    k.box(8, 1.7, 2.6, 11, 0, -12.6, C.wall).box(8.3, 0.2, 2.9, 11, 1.7, -12.6, C.roof).box(8.04, 0.22, 2.64, 11, 1.3, -12.6, C.cyan); plant(8, 1.9, -13.2, 5, 1.5);
    for (let i = 0; i < 4; i++) k.box(1.3, 1, 0.1, 8 + i * 2, 0, -13.92, C.navy).box(1.3, 1, 0.1, 8 + i * 2, 0, -11.28, C.navy);
    k.tube(0.4, 3.6, 17.4, 1.8, -12.6, C.wall, 'y', 0.3).tube(0.55, 0.7, 17.4, 3.9, -12.6, C.glass, 'y', 0.8).tube(0.8, 0.14, 17.4, 4.3, -12.6, C.navy);
    for (let i = 0; i < 4; i++) k.box(0.7, 0.6, 0.7, 13.6 + i * 0.95, 0.06, -14.6, i % 2 ? C.steel : C.white);
    // rail terminal: gantry and stacks
    for (const x of [5.6, 9.4]) for (const z of [-4.7, -9]) k.box(0.2, 3, 0.2, x, 0, z, C.crane);
    for (const x of [5.6, 9.4]) k.box(0.26, 0.3, 5, x, 3, -6.85, C.crane);
    k.box(4, 0.24, 0.3, 7.5, 3, -4.7, C.crane).box(4, 0.24, 0.3, 7.5, 3, -9, C.crane).box(4, 0.2, 0.6, 7.5, 3.1, -6.8, C.navy);
    // inland terminal on the river
    k.box(4.2, 0.05, 6, -0.6, 0, -16.6, C.yard).box(0.3, 2.6, 0.3, -2.2, 0, -14.4, C.crane).box(4.6, 0.24, 0.3, -3.6, 2.6, -14.4, C.crane).box(0.9, 0.7, 0.7, -2.2, 2.1, -14.4, C.navy);
    k.box(2.4, 1.2, 1.8, 1, 0, -18.6, C.wall).box(2.6, 0.16, 2, 1, 1.2, -18.6, C.slate);
    // shipping line office, consolidator and bulk silos beside the port
    k.box(4.2, 2.3, 2.4, 27.4, 0, -4, C.wall); windows(27.4, -4, 4.2, 2.4, 2, 0.45); k.box(4.4, 0.18, 2.6, 27.4, 2.3, -4, C.navy);
    k.box(4.4, 1.9, 2.4, 15.6, 0, -4, C.wall).box(4.6, 0.18, 2.6, 15.6, 1.9, -4, C.slate); for (let i = 0; i < 3; i++) k.box(0.95, 1.1, 0.1, 14.3 + i * 1.3, 0, -2.78, C.slate);
    for (let i = 0; i < 3; i++) k.tube(0.78, 2.5, 20 + i * 1.6, 1.25, -4.2, C.wall).tube(0.78, 0.4, 20 + i * 1.6, 2.7, -4.2, C.steel, 'y', 0.2);
    this.scene.add(k.mesh(this.solid));

    // stacked containers across the terminals
    const spots: [number, number, number, number][] = [];
    let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let bx = 0; bx < 6; bx++) for (let bz = 0; bz < 3; bz++) { const top = 1 + Math.floor(r() * 3); for (let y = 0; y < top; y++) spots.push([12.2 + bx * 2.75, y * 0.66, -0 + 0.1 + bz * 0.72 + 0.2, r()]); }
    for (let bx = 0; bx < 3; bx++) for (let y = 0; y < 1 + (bx % 2); y++) spots.push([11.6 + bx * 2.7, y * 0.66, -9.4, r()]);
    for (let i = 0; i < 4; i++) spots.push([-0.6, (i % 2) * 0.66, -15.6 + Math.floor(i / 2) * 0.8, r()]);
    this.scene.add(this.stack(spots.map(([x, y, z, c]) => [x, y, z, TONES[Math.floor(c * TONES.length)]])));
  }

  /** Plain containers, one instance each. */
  private stack(items: [number, number, number, number][]) {
    const k = new Kit().box(2.4, 0.62, 0.6, 0, 0, 0, C.white);
    for (let i = 0; i < 12; i++) k.box(0.06, 0.5, 0.64, -1.1 + i * 0.2, 0.06, 0, 0xe3e3e3);
    const base = k.mesh(this.solid);
    const mesh = new THREE.InstancedMesh(base.geometry, this.solid, items.length);
    items.forEach(([x, y, z, c], i) => { mesh.setMatrixAt(i, this.m4.makeTranslation(x, y, z)); mesh.setColorAt(i, new THREE.Color(c)); });
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }

  private port() {
    const crane = (x: number) => {
      const k = new Kit(), y = C.crane;
      for (const dx of [-1.5, 1.5]) for (const z of [2.3, 5.2]) k.box(0.24, 6.2, 0.24, x + dx, 0, z, y);
      for (const dx of [-1.5, 1.5]) k.box(0.2, 0.22, 3, x + dx, 2.4, 3.75, y).box(0.22, 0.26, 3.1, x + dx, 6, 3.75, y);
      for (const z of [2.3, 5.2]) k.box(3.2, 0.24, 0.24, x, 6, z, y).box(3.2, 0.2, 0.2, x, 0.1, z, C.navy);
      for (const dx of [-0.45, 0.45]) k.box(0.18, 0.3, 14, x + dx, 7.1, 6, y);
      k.box(0.24, 3, 0.24, x - 0.45, 6.2, 5.2, y).box(0.24, 3, 0.24, x + 0.45, 6.2, 5.2, y).box(1.2, 0.2, 0.24, x, 9.1, 5.2, y).box(1.5, 0.8, 1.7, x, 7.4, 0.4, C.navy);
      for (const [z, len, a] of [[8.9, 7.7, 0.28], [2.2, 6.2, -0.33]]) { const g = new THREE.BoxGeometry(0.07, 0.07, len); g.rotateX(a); k.add(g, y, x, 8.25, z); }
      this.scene.add(k.mesh(this.solid));
    };
    crane(13.7); crane(21.35);
    this.trolley = new Kit().box(1.1, 0.26, 0.9, 0, 0, 0, C.navy).box(0.5, 0.5, 0.5, 0.75, -0.45, 0, C.cyan).mesh(this.solid);
    this.trolley.position.set(13.7, 6.85, 3.4);
    this.spreader = new Kit().box(2.3, 0.12, 0.5, 0, 0, 0, C.coral).box(0.6, 0.2, 0.4, 0, 0.1, 0, C.navy).mesh(this.solid);
    const c = new Kit(); for (const x of [-0.4, 0.4]) for (const z of [-0.18, 0.18]) c.box(0.03, 1, 0.03, x, 0, z, C.dark);
    this.cables = c.mesh(this.solid);
    this.scene.add(this.trolley, this.spreader, this.cables);

    // ship
    const outline = (s: number) => { const p = new THREE.Shape(); p.moveTo(-10 * s, -1.75); p.lineTo(7.4, -1.75); p.quadraticCurveTo(10 * s, -1.3, 11.3 * s, 0); p.quadraticCurveTo(10 * s, 1.3, 7.4, 1.75); p.lineTo(-10 * s, 1.75); return p; };
    const slab = (s: number, h: number, y: number, colour: number, k: Kit) => { const g = new THREE.ExtrudeGeometry(outline(s), { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI / 2); k.add(g, colour, 0, y, 0); };
    const k = new Kit(); slab(0.97, 0.5, -0.8, C.brick, k); slab(1, 1.5, -0.32, 0x173a63, k); slab(1.004, 0.1, 1.12, C.white, k);
    k.box(1.7, 3.7, 2.9, -8.2, 1.1, 0, C.wall).box(1.9, 0.5, 3.5, -8.2, 4.3, 0, C.wall).box(1.94, 0.24, 3.3, -8.2, 4.42, 0, C.navy).box(0.8, 1.4, 0.9, -9.4, 1.1, 0, C.navy).box(0.1, 1.1, 0.1, -8.2, 4.8, 0, C.navy);
    for (let f = 0; f < 3; f++) k.box(1.74, 0.24, 2.5, -8.2, 1.7 + f * 0.8, 0, C.glass);
    k.box(0.12, 1.2, 0.12, 9.4, 1.1, 0, C.wall);
    this.ship = new THREE.Group();
    const hull = k.mesh(this.solid); this.ship.add(hull);
    const items: [number, number, number, number][] = [];
    let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6; i++) for (let row = 0; row < 5; row++) for (let t = 0; t < 2 + (i > 0 && i < 5 ? 1 : 0); t++) {
      if (i === 2 && t === 2) continue; // the row kept for the PVL container
      items.push([-5.95 + i * 2.55 - 0, 1.1 + t * 0.66, (row - 2) * 0.62, TONES[Math.floor(r() * TONES.length)]]);
    }
    this.ship.add(this.stack(items));
    const name = this.text('SDG LINES', 1024, 160, '#ffffff');
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.9), name); m.position.set(0.4, 0.42, s * 1.765); if (s < 0) m.rotation.y = Math.PI; this.ship.add(m); }
    const mark = new THREE.Mesh(this.face(11, 1.5), this.signMat); mark.position.set(-8.2, 3.9, 1.8); this.ship.add(mark);
    this.ship.position.set(14.55, 0, 8.2);
    this.scene.add(this.ship);
  }

  private text(value: string, w: number, h: number, colour: string) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d')!; g.fillStyle = colour; g.font = `800 ${h * 0.7}px Sora, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(value, w / 2, h / 2);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    return new THREE.MeshBasicMaterial({ map, transparent: true });
  }

  private lorry(colour: number) {
    const k = new Kit();
    k.box(0.75, 0.86, 0.62, 1.62, 0.16, 0, colour).box(0.3, 0.3, 0.64, 1.86, 0.6, 0, C.glass).box(3.1, 0.12, 0.5, 0.1, 0.28, 0, C.dark);
    for (const x of [1.6, 0.9, -0.7, -1.05]) for (const z of [-0.27, 0.27]) k.tube(0.16, 0.12, x, 0.2, z, 0x1b2a40, 'z');
    return k.mesh(this.solid);
  }

  private vehicles() {
    this.truck = this.lorry(C.yellow); this.scene.add(this.truck);
    for (const [c, load] of [[0x2f4f78, 0x7d8894], [C.white, 0x9f4231]]) {
      const g = new THREE.Group(); g.add(this.lorry(c)); g.add(this.stack([[0, ON_TRUCK, 0, load]])); this.traffic.push(g); this.scene.add(g);
    }
    // train: one engine and six wagons
    const engine = new Kit().box(2.7, 0.95, 0.68, 0, 0.2, 0, 0x2f8a4c).box(0.4, 0.34, 0.6, 1.2, 0.8, 0, C.glass).box(2.5, 0.12, 0.5, 0, 0.1, 0, C.dark).mesh(this.solid);
    const line = this.text('SDG Railway', 1024, 160, '#ffffff');
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.36), line); m.position.set(-0.12, 0.66, s * 0.352); if (s < 0) m.rotation.y = Math.PI; engine.add(m); }
    this.train.push(engine);
    for (let i = 0; i < 6; i++) { const g = new THREE.Group(); g.add(new Kit().box(2.6, 0.14, 0.56, 0, 0.24, 0, C.dark).box(0.5, 0.14, 0.5, -0.9, 0.1, 0, 0x1b2a40).box(0.5, 0.14, 0.5, 0.9, 0.1, 0, 0x1b2a40).mesh(this.solid)); g.add(this.stack([[0, 0.38, 0, TONES[i]]])); this.train.push(g); }
    this.train.forEach((o) => this.scene.add(o));
    // barge
    this.barge = new THREE.Group();
    const s = new THREE.Shape(); s.moveTo(-1, -3.4); s.lineTo(1, -3.4); s.lineTo(1, 2.8); s.quadraticCurveTo(0.8, 3.9, 0, 4); s.quadraticCurveTo(-0.8, 3.9, -1, 2.8);
    const hull = new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false }); hull.rotateX(-Math.PI / 2);
    this.barge.add(new Kit().add(hull, C.navy, 0, -0.4, 0).box(1.7, 0.8, 0.9, 0, 0.2, 2.8, C.wall).box(1.74, 0.24, 0.94, 0, 0.6, 2.8, C.glass).mesh(this.solid));
    const cargo = this.stack([[-1.3, 0.22, -0.33, TONES[0]], [1.2, 0.22, -0.33, TONES[1]], [-1.3, 0.22, 0.33, TONES[2]], [1.2, 0.22, 0.33, TONES[4]], [0, 0.88, 0, TONES[3]]]);
    cargo.rotation.y = Math.PI / 2; cargo.position.z = -0.8; this.barge.add(cargo); this.scene.add(this.barge);
    // cargo aircraft, nose towards +x
    const k = new Kit().tube(0.42, 4.2, 0, 0.75, 0, C.white, 'x');
    const nose = new THREE.SphereGeometry(0.42, 14, 10); nose.scale(1.7, 1, 1); k.add(nose, C.white, 2.1, 0.75, 0);
    const tail = new THREE.ConeGeometry(0.42, 1.4, 14); tail.rotateZ(Math.PI / 2); k.add(tail, C.white, -2.8, 0.82, 0);
    const wing = (dir: number) => { const w = new THREE.Shape([new THREE.Vector2(0.7, 0), new THREE.Vector2(-0.5, 0), new THREE.Vector2(-1.3, 2.9 * dir), new THREE.Vector2(-0.85, 2.9 * dir)]); const g = new THREE.ExtrudeGeometry(w, { depth: 0.08, bevelEnabled: false }); g.rotateX(Math.PI / 2); return g; };
    k.add(wing(1), C.steel, 0.2, 0.62, 0).add(wing(-1), C.steel, 0.2, 0.62, 0);
    for (const z of [-1.2, 1.2]) k.tube(0.17, 0.6, 0.25, 0.42, z, C.navy, 'x');
    const fin = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0.5, 0), new THREE.Vector2(-0.5, 0), new THREE.Vector2(-0.8, 1.2), new THREE.Vector2(-0.35, 1.2)]), { depth: 0.08, bevelEnabled: false });
    k.add(fin, C.cyan, -2.6, 1, -0.04).box(0.6, 0.06, 2, -2.9, 0.95, 0, C.steel).box(3.6, 0.12, 0.86, 0, 0.72, 0, C.cyan);
    this.plane = k.mesh(this.solid);
    const livery = this.text('SDG Airlines', 1024, 160, '#0B2D63');
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.39), livery); m.position.set(0.5, 0.98, s * 0.4); m.rotation.set(-s * 0.5, 0, 0); if (s < 0) m.rotation.set(0.5, Math.PI, 0); this.plane.add(m); } this.scene.add(this.plane);
  }

  private container() {
    const k = new Kit().box(2.4, 0.64, 0.6, 0, 0, 0, 0xffffff);
    for (let i = 0; i < 17; i++) k.box(0.05, 0.54, 0.63, -1.12 + i * 0.14, 0.05, 0, 0xf1f5f9);
    for (const x of [-1.19, 1.19]) k.box(0.06, 0.66, 0.65, x, 0, 0, 0xd9e2eb);
    for (const y of [0, 0.59]) k.box(2.42, 0.06, 0.65, 0, y, 0, 0xd9e2eb);
    this.box = new THREE.Group(); this.box.add(k.mesh(this.solid)); this.scene.add(this.box);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map, transparent: true });
    for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), mat); m.position.set(0, 0.32, s * 0.33); if (s < 0) m.rotation.y = Math.PI; this.box.add(m); }
    // The logo has no width of its own, which some browsers need before drawing it.
    fetch('assets/pvl-one.svg').then((r) => r.text()).then((svg) => {
      const img = new Image();
      img.onload = () => { if (this.gone) return; const g = c.getContext('2d')!; g.drawImage(img, 60, 22, 549, 212); g.fillStyle = '#0B2D63'; g.font = '700 50px Inter, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText('www.pvl.one', 650, 128); map.needsUpdate = true; this.wake(); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg width="1316" height="508" '));
    }).catch(() => undefined);
  }

  private links() {
    const defs: Record<FlowId, THREE.Curve<THREE.Vector3>[]> = {
      physical: [
        curve(ROUTE.getPoints(40).map((v) => [v.x, 0.3, v.z] as V3)),
        curve([[-29, 0.4, -7], [0, 0.4, -7], [31, 0.4, -7]]), curve([[-5.5, 0, -21.5], [-5.5, 0, -8.4]]),
        curve([[4, 0.2, 11.4], [18, 0.2, 11.6], [27, 0.2, 11.4], [31.6, 0.2, 12.4]], 0.5), curve([[4, 0.5, -18.4], [20, 0.5, -18.4], [27, 2.4, -18.4], [36, 7, -18.4]], 0.5),
      ],
      information: ([[[-20, 3, -13.5], 6], [[21, 5, 8.2], 9], [[1.6, 2, -3.7], 4], [[12, 2, -12.6], 7], [[8, 3, -7], 5.6], [[-1.4, 2, -16], 6], [[-19, 1.2, 8.6], 3]] as [V3, number][]).map(([b, h]) => arc([-13.5, 3.8, 4.5], b, h)),
      financial: ([[[-20, 2.6, -12], [-14, 3.8, 5.4], 4.4], [[-13, 3.8, 5.4], [-12.4, 4.6, -13], 6.6], [[-12, 4.6, -13], [2.4, 1.8, -4], 6], [[-12, 4.6, -13], [20, 5, 7.6], 8], [[-14.4, 3.6, 5.4], [-18, 1.2, 9], 3.4]] as [V3, V3, number][]).map(([a, b, h]) => arc(a, b, h)),
    };
    const shape: Record<FlowId, THREE.BufferGeometry> = { physical: new THREE.BoxGeometry(0.75, 0.34, 0.34), information: new THREE.SphereGeometry(0.24, 12, 8), financial: new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14) };
    (Object.keys(defs) as FlowId[]).forEach((id) => {
      const group = new THREE.Group(), colour = FLOW_COLOURS[id];
      const tube = new THREE.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0, depthWrite: false });
      defs[id].forEach((c) => group.add(new THREE.Mesh(new THREE.TubeGeometry(c, 60, id === 'physical' ? 0.13 : 0.07, 6), tube)));
      const dots = new THREE.InstancedMesh(shape[id], new THREE.MeshBasicMaterial({ color: colour }), defs[id].length * 5);
      dots.frustumCulled = false; group.add(dots); group.visible = false; this.scene.add(group);
      this.flows[id] = { group, tube, dots, curves: defs[id], on: true, level: 0 };
    });
    // a ring on the ground at each company
    this.ringMat = new THREE.MeshBasicMaterial({ color: C.cyan, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const g = new THREE.RingGeometry(0.93, 1, 48); g.rotateX(-Math.PI / 2);
    this.rings = new THREE.InstancedMesh(g, this.ringMat, 9); this.rings.frustumCulled = false; this.scene.add(this.rings);
  }

  private insight() {
    // blank forms that rise from the container
    const c = document.createElement('canvas'); c.width = 180; c.height = 250; const x = c.getContext('2d')!;
    x.fillStyle = '#fff'; x.fillRect(0, 0, 180, 250); x.fillStyle = '#164194'; x.fillRect(14, 16, 82, 14); x.fillStyle = '#F9B233'; x.fillRect(14, 48, 70, 30);
    x.fillStyle = '#C9D6E4'; for (let i = 0; i < 7; i++) x.fillRect(14, 96 + i * 19, i % 3 === 2 ? 90 : 152, 7); x.fillRect(96, 48, 70, 30);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 1.08), mat); m.visible = false; m.castShadow = true; this.sheets.push(m); this.scene.add(m); }
    // columns that turn the map into a dashboard
    this.barMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.86, roughness: 0.5 });
    const at: [number, number, number, number][] = [[-20, -13.5, 7, C.blue], [-21, 4.5, 5, C.cyan], [-13.5, 4.5, 9, C.yellow], [-12, -13.5, 6, C.blue], [1.6, -3.7, 4, C.cyan], [17, 1.2, 8, C.blue], [11, -12.6, 6.5, C.yellow], [7.5, -7, 5.5, C.cyan]];
    for (const [px, pz, h, colour] of at) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1, 28).translate(0, 0.5, 0), this.barMat.clone()); (m.material as THREE.MeshStandardMaterial).color.set(colour); m.position.set(px, 0, pz); m.userData.h = h; m.castShadow = true; m.visible = false; this.bars.push(m); this.scene.add(m); }
  }

  /* ---------- control ---------- */
  setProgress(p: number) { this.target = p; this.wake(); }
  focus(id: string | null) { this.look = id && LOOK[id] ? id : null; this.wake(); }
  setFlow(id: FlowId, on: boolean) { this.flows[id].on = on; this.wake(); }
  setPaused(v: boolean) { this.paused = v; this.wake(); }
  get looking() { return this.look !== null; }
  /** Room taken by the cards on each side, in pixels, so the subject stays in the open area. */
  setRoom(left: number, right: number) { this.left = left; this.right = right; this.wake(); }
  resize(w: number, h: number) {
    if (!w || !h) return;
    this.w = w; this.h = h;
    this.renderer.setSize(w, h, false);
    this.wake();
  }
  show(v: boolean) { this.visible = v; if (v) this.wake(); }
  dispose() {
    this.gone = true; cancelAnimationFrame(this.frame); this.onFrame = null;
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) ([] as THREE.Material[]).concat(m.material).forEach((x) => { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); }); });
    this.sun.shadow.map?.dispose();
    this.renderer.dispose();
  }
  private wake() { if (!this.frame && this.visible && !this.gone) { this.last = performance.now(); this.frame = requestAnimationFrame(this.tick); } }

  private tick = (now: number) => {
    this.frame = 0;
    if (!this.visible || this.gone) return;
    if (this.opts.small && now - this.last < 30) { this.frame = requestAnimationFrame(this.tick); return; }
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    // Settle for less detail on slow devices.
    if (++this.count > 20) { this.slow = now && dt > 0.045 ? this.slow + 1 : Math.max(0, this.slow - 1); if (this.slow > 40) { this.slow = -1e6; this.renderer.setPixelRatio(1); this.renderer.setSize(this.w, this.h, false); this.renderer.shadowMap.enabled = false; this.solid.needsUpdate = true; } }
    const still = this.opts.still;
    if (!still && !this.paused) this.time += dt;
    this.p = still ? this.target : THREE.MathUtils.damp(this.p, this.target, 5, dt);
    const settled = this.pose(still ? 1 : dt);
    this.renderer.render(this.scene, this.camera);
    if (this.onFrame) this.onFrame(this.project, this.p);
    if (!(still || this.paused) || Math.abs(this.p - this.target) > 0.0005 || !settled) this.frame = requestAnimationFrame(this.tick);
  };

  private project = (place: Place) => {
    this.tmp.set(...(PLACES[place] as V3)).project(this.camera);
    const x = (this.tmp.x * 0.5 + 0.5) * this.w, y = (-this.tmp.y * 0.5 + 0.5) * this.h;
    return { x, y, ok: x > this.left + 50 && x < this.w - this.right - 50 && y > 20 && y < this.h - 70 };
  };

  private pose(dt: number) {
    const p = this.p, t = this.time, still = this.opts.still;
    this.water.uniforms.t.value = t;

    // camera: scroll keyframes, with a visitor's choice laid over them
    let i = 0; while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
    const a = KEYS[i], b = KEYS[i + 1], f = ease((p - a.p) / (b.p - a.p));
    if (this.look) this.lookKey = LOOK[this.look];
    this.lookLevel = still ? (this.look ? 1 : 0) : THREE.MathUtils.damp(this.lookLevel, this.look ? 1 : 0, 3.4, dt);
    const g = this.lookLevel, l = this.lookKey, sway = this.paused || still ? 0 : Math.sin(t * 0.18) * 1.6;
    const mix = (x: number, y: number, z: number) => lerp(lerp(x, y, f), z, g);
    const want = { x: mix(a.t[0], b.t[0], l.t[0]), y: mix(a.t[1], b.t[1], l.t[1]), z: mix(a.t[2], b.t[2], l.t[2]), az: mix(a.az, b.az, l.az) + sway * (p > 6 ? 0 : 1), el: mix(a.el, b.el, l.el), span: mix(a.span, b.span, l.span) };
    const s = this.at, r = still ? 1 : 1 - Math.exp(-7 * dt);
    const drift = Math.abs(want.x - s.t.x) + Math.abs(want.z - s.t.z) + Math.abs(want.span - s.span);
    s.t.set(lerp(s.t.x, want.x, r), lerp(s.t.y, want.y, r), lerp(s.t.z, want.z, r));
    s.az = lerp(s.az, want.az, r); s.el = lerp(s.el, want.el, r); s.span = lerp(s.span, want.span, r);
    const open = Math.max(this.w * 0.52, this.w - this.left - this.right), aspect = open / this.h;
    const dist = Math.max(s.span / (TAN * aspect), (s.span * 0.5) / TAN);
    const az = THREE.MathUtils.degToRad(s.az), el = THREE.MathUtils.degToRad(s.el);
    this.camera.aspect = this.w / this.h;
    this.camera.setViewOffset(this.w, this.h, -(this.left - this.right) / 2, 0, this.w, this.h);
    this.camera.position.set(s.t.x + Math.sin(az) * Math.cos(el) * dist, s.t.y + Math.sin(el) * dist, s.t.z + Math.cos(az) * Math.cos(el) * dist);
    this.camera.near = Math.max(0.5, dist - 80); this.camera.far = dist + 120;
    this.camera.lookAt(s.t); this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld();

    // ship and barge on the water
    const bob = Math.sin(t * 0.9) * 0.05;
    this.ship.position.y = bob;
    this.barge.position.set(-5.5, -0.42 + Math.sin(t * 1.1) * 0.03, -16.2 + Math.sin(t * 0.13) * 3.4);

    // the PVL container: lorry, crane, ship
    const drive = part(p, 3.02, 3.36), pos = ROUTE.getPointAt(drive), dir = ROUTE.getTangentAt(drive);
    this.truck.position.set(pos.x, 0.05, pos.z); this.truck.rotation.y = -Math.atan2(dir.z, dir.x);
    const down = part(p, 3.34, 3.4), up = part(p, 3.41, 3.48), over = part(p, 3.48, 3.57), set = part(p, 3.57, 3.65), away = part(p, 3.66, 3.72);
    const held = p > 3.405 && p < 3.655, HIGH = 5.6;
    let y = ON_TRUCK + 0.05;
    if (p >= 3.41) { y = lerp(lerp(y, HIGH, up), DECK[1] + bob, set); }
    this.box.position.set(p < 3.405 ? pos.x : DECK[0], y, p < 3.405 ? pos.z : lerp(3.4, DECK[2], over));
    this.box.rotation.y = p < 3.405 ? this.truck.rotation.y : 0;
    const hook = held ? y + 0.64 : p <= 3.405 ? lerp(HIGH + 0.4, ON_TRUCK + 0.69, down) : lerp(DECK[1] + 0.64, HIGH + 0.4, away);
    const tz = lerp(3.4, DECK[2], over);
    this.trolley.position.z = tz; this.spreader.position.set(13.7, hook, tz); this.cables.position.set(13.7, hook + 0.2, tz); this.cables.scale.y = Math.max(0.1, 6.8 - hook - 0.2);

    // traffic, train and aircraft keep the community moving
    this.traffic.forEach((o, n) => { const u = ((t * 0.045 + n * 0.5 + 0.2) % 1), e = n ? 1 - u : u; o.position.set(-28 + e * 58, 0.05, n ? -1.5 : -0.5); o.rotation.y = n ? Math.PI : 0; o.scale.setScalar(clamp(Math.min(u, 1 - u) * 30, 0.001)); });
    const head = -30 + ((t * 2.2 + 34) % 86);
    this.train.forEach((o, n) => { const x = head - n * 2.85; o.position.set(x, 0.1, -6.4); o.scale.setScalar(clamp(Math.min(x + 29.5, 31.5 - x) / 1.4, 0.001)); });
    const c = (t + 3) % 24; let px = 6, py = 0, tilt = 0;
    if (c < 5) px = 6; else if (c < 12) { const u = (c - 5) / 7; px = 6 + u * u * 62; py = Math.max(0, u - 0.5) ** 2 * 60; tilt = clamp((u - 0.45) * 4) * 0.2; }
    else if (c > 16) { const u = (c - 16) / 8, v = 1 - u; px = 6 - v * v * 58; py = v * v * 15; tilt = -0.06 * clamp(v * 4); } else px = 999;
    this.plane.position.set(px, 0.05 + py, -18.4); this.plane.rotation.z = tilt; this.plane.visible = px < 80 && p < 5.95;

    // flows
    const base = Math.max(part(p, 3.02, 3.12) * (1 - part(p, 4.02, 4.14)), 0), intro = part(p, 0.12, 0.4) * (1 - part(p, 1, 1.12)) * 0.55;
    let moving = false;
    (Object.keys(this.flows) as FlowId[]).forEach((id) => {
      const v = this.flows[id], calm = id === 'physical' ? 1 : Math.max(part(p, 3.6, 3.72), g), goal = (v.on ? base * calm : 0) + (id === 'information' ? intro : 0);
      v.level = still ? goal : THREE.MathUtils.damp(v.level, goal, 8, dt);
      if (Math.abs(v.level - goal) > 0.01) moving = true;
      v.group.visible = v.level > 0.01; if (!v.group.visible) return;
      v.tube.opacity = 0.5 * v.level;
      let n = 0;
      v.curves.forEach((path, j) => { for (let q = 0; q < 5; q++) { const u = (t * (id === 'physical' ? 0.05 : 0.09) + q / 5 + j * 0.13) % 1; path.getPointAt(u, this.tmp); const d = path.getTangentAt(u), k = clamp(Math.min(u, 1 - u) * 12) * v.level; this.m4.makeRotationY(-Math.atan2(d.z, d.x)).scale(new THREE.Vector3(k, k, k)).setPosition(this.tmp); v.dots.setMatrixAt(n++, this.m4); } });
      v.dots.instanceMatrix.needsUpdate = true;
    });
    const glow = Math.max(part(p, 0.02, 0.2) * (1 - part(p, 1, 1.1)), base * 0.7);
    this.ringMat.opacity = glow; this.rings.visible = glow > 0.01;
    ([[-20, -13.5, 6], [-21, 4.5, 5.6], [-13.5, 4.5, 3.6], [-12, -13.4, 3.6], [1.6, -3.7, 2.7], [17, 3.6, 4.4], [11, -12.6, 5], [7.5, -7, 3.4], [-0.8, -16.4, 3]]).forEach(([x, z, r0], n) => { const q = r0 * (1 + 0.05 * Math.sin(t * 2 - n * 0.8)); this.m4.makeScale(q, 1, q * 0.72).setPosition(x, 0.14, z); this.rings.setMatrixAt(n, this.m4); });
    this.rings.instanceMatrix.needsUpdate = true;

    // documents and indicators
    this.sheets.forEach((m, n) => { const k = part(p, 4.12 + n * 0.02, 4.3 + n * 0.02) * (1 - part(p, 4.95, 5.05)); m.visible = k > 0.01; if (!m.visible) return; const o = (n - 3) * 0.74; m.position.set(DECK[0] + o * k, DECK[1] + 0.5 + k * (1.55 - Math.abs(n - 3) * 0.16) + Math.sin(t * 1.1 + n) * 0.05, DECK[2] + 0.1 + (n % 2) * 0.12 * k); m.scale.setScalar(k); m.rotation.set(0, az, (3 - n) * 0.06 * k); });
    this.bars.forEach((m, n) => { const k = part(p, 5.12 + n * 0.03, 5.4 + n * 0.03) * (1 - part(p, 5.95, 6.1)); m.visible = k > 0.01; m.scale.y = Math.max(0.01, m.userData.h * k * (1 + 0.05 * Math.sin(t * 1.3 + n * 1.7))); });
    return drift < 0.02 && Math.abs(g - (this.look ? 1 : 0)) < 0.005 && !moving;
  }
}
