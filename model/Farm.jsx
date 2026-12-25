// Builds the farm as plain, named parts. This runs only when the model is exported (npm run model).
// The website never draws from here. It loads the finished model.glb.
import { useMemo } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BANANAS, BREED_PEN, BROODER, COCONUTS, HALFWAY, LOOK, NIGHT_BOX, PLAN, SICK, SLAB, COOP, APRON, COMPOST, DIVIDERS, RANGE_TOP, FENCE_H, GATE, eaveH, ridgeH, overhang, groundY } from '../src/plan.js';
import { W, V, UP } from '../src/space.js';

const WOOD = '#8a6a48', PALE = '#b8935f', GI = '#aab4bb', CONC = '#b9b4aa', BLUE = '#2f6fb5', LEAF = '#4c8a35';
const MID = (COOP.y0 + COOP.y1) / 2;

// A named group. Label letter, building stage and drop height travel inside the file as glTF extras.
const G = ({ name, tag, s, from = 0, children }) => <group name={name} userData={{ tag, stage: s, from }}>{children}</group>;
// One material per look, shared by every part that uses it, so the file stays small.
const cache = new Map();
function Mat({ color, map, ...p }) {
  const key = JSON.stringify([color, map?.name, p]);
  if (!cache.has(key)) cache.set(key, Object.assign(new THREE.MeshStandardMaterial({ color, map, roughness: 0.8, ...p }), { name: `mat_${cache.size + 1}` }));
  return <primitive object={cache.get(key)} attach="material" />;
}

const Box = ({ at, size, color, rot, mat }) => <mesh position={W(at)} rotation={rot} castShadow receiveShadow><boxGeometry args={size} /><Mat color={color} {...mat} /></mesh>;
const Cyl = ({ at, r, h, r2 = r, color, mat, seg = 20 }) => <mesh position={W(at)} castShadow receiveShadow><cylinderGeometry args={[r2, r, h, seg]} /><Mat color={color} {...mat} /></mesh>;
// Round pole or square beam between two plan points.
function Bar({ a, b, r = 0.03, square, color = WOOD, mat }) {
  const { pos, q, len } = useMemo(() => { const A = V(a), B = V(b); return { pos: A.clone().lerp(B, 0.5), len: A.distanceTo(B), q: new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize()) }; }, [a.join(), b.join()]);
  return <mesh position={pos} quaternion={q} castShadow receiveShadow>{square ? <boxGeometry args={[r * 2, len, r * 2]} /> : <cylinderGeometry args={[r, r, len, 10]} />}<Mat color={color} {...mat} /></mesh>;
}
// Round bamboo pole between two plan points.
function Pole({ a, b, r = 0.045, color = LOOK.bamboo }) {
  const { pos, q, geo } = useMemo(() => { const A = V(a), B = V(b), len = A.distanceTo(B), g = new THREE.CylinderGeometry(r * 0.92, r, len, 10), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setY(k, uv.getY(k) * len / 0.35);
    return { geo: g, pos: A.clone().lerp(B, 0.5), q: new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize()) }; }, [a.join(), b.join(), r]);
  return <mesh geometry={geo} position={pos} quaternion={q} castShadow receiveShadow><Mat color={color} map={NODE} roughness={0.55} /></mesh>;
}
// Flat face through 3 or 4 plan points. uv in metres so textures keep their real scale.
function Face({ pts, color, map, mat }) {
  const geo = useMemo(() => {
    const p = pts.map(V), u = p[1].clone().sub(p[0]).normalize(), n = u.clone().cross(p[p.length - 1].clone().sub(p[0])).normalize(), v = n.clone().cross(u);
    const g = new THREE.BufferGeometry().setFromPoints(p);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(p.flatMap(q => { const d = q.clone().sub(p[0]); return [d.dot(u), d.dot(v)]; }), 2));
    g.setIndex(p.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]); g.computeVertexNormals(); return g;
  }, [pts.flat().join()]);
  return <mesh geometry={geo} receiveShadow castShadow={!map}><Mat color={color} map={map} side={THREE.DoubleSide} {...mat} /></mesh>;
}
const Ground = ({ x0, x1, y0, y1, lift = 0, color }) => <Face color={color} mat={{ roughness: 1 }} pts={[[x0, groundY(y0) + lift, y0], [x1, groundY(y0) + lift, y0], [x1, groundY(y1) + lift, y1], [x0, groundY(y1) + lift, y1]]} />;

function canvasTex(size, draw, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8; return t;
}
// Wire is drawn about four times coarser than real mesh, or it would vanish on screen.
const wire = (repeat, w) => canvasTex(64, (g, s) => { g.strokeStyle = '#e8edf0'; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(s, s); g.moveTo(s, 0); g.lineTo(0, s); g.stroke(); }, repeat);
const FENCE = wire(6, 5), FINE = wire(16, 9), HEX = wire(9, 5);
FENCE.name = 'fence'; FINE.name = 'fine'; HEX.name = 'hex';
const RIB = canvasTex(64, (g, s) => { const k = g.createLinearGradient(0, 0, s, 0); k.addColorStop(0, '#9fabb3'); k.addColorStop(0.5, '#f2f6f8'); k.addColorStop(1, '#9fabb3'); g.fillStyle = k; g.fillRect(0, 0, s, s); }, 1 / 0.152);
RIB.name = 'rib';
// Bamboo: a dark line and a pale band at each node. Poles carry their length in the uv, so nodes sit about 35 cm apart.
const NODE = canvasTex(64, (g, s) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, s, s); g.fillStyle = '#ffffff'; g.fillRect(0, s * 0.8, s, 5); g.fillStyle = '#6b5528'; g.fillRect(0, s * 0.9, s, 4); }, 1);
NODE.name = 'node';
const FROND = canvasTex(128, (g, s) => { g.fillStyle = '#7f8a45'; g.fillRect(0, 0, s, s); for (let k = 0; k < 90; k++) { const x = (k * 37) % s, y = (k * 53) % s; g.strokeStyle = k % 3 ? '#a59a58' : '#5d6a2f'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y + (k % 2 ? 12 : -12)); g.stroke(); } }, 1);
FROND.name = 'frond';
const OLD = '#c2b177'; // bamboo that stands in the rain
const mesh = { transparent: true, depthWrite: false, roughness: 0.6 };

function Fence({ a, b, h, gap, post, color, tuft, posts = true, wired, map = FENCE, net }) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap)), at = k => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
  return <>
    {posts && [...Array(n + 1)].map((_, k) => { const [x, y] = at(k), g = groundY(y); return <group key={k}><Bar a={[x, g - 0.05, y]} b={[x, g + h + 0.04, y]} r={post} color={color} />{tuft && k % 2 === 0 && <mesh position={W([x, g + h + 0.12, y])} castShadow><icosahedronGeometry args={[0.2, 1]} /><Mat color={LEAF} /></mesh>}</group>; })}
    {wired && [...Array(n)].map((_, k) => { const p = at(k), q = at(k + 1), gp = groundY(p[1]), gq = groundY(q[1]); return <group key={k}>
      <Face map={map} color={net ? LOOK.net : '#dfe6e9'} mat={mesh} pts={[[p[0], gp, p[1]], [q[0], gq, q[1]], [q[0], gq + h, q[1]], [p[0], gp + h, p[1]]]} />
      <Bar a={[p[0], gp + h, p[1]]} b={[q[0], gq + h, q[1]]} r={net ? 0.008 : 0.012} color={net ? '#e9e2cf' : GI} /></group>; })}
  </>;
}
// Light bamboo gate that closes a paddock. Swung open when birds may use it.
function Hurdle({ a, b, open }) {
  const e = open ? [a[0] + (b[1] - a[1]), a[1] - (b[0] - a[0])] : b, g = groundY(a[1]);
  return <>{[0.15, 0.5, 0.95].map(h => <Bar key={h} a={[a[0], g + h, a[1]]} b={[e[0], g + h, e[1]]} r={0.02} color={PALE} />)}<Bar a={[a[0], g, a[1]]} b={[a[0], g + 1.05, a[1]]} r={0.025} color={PALE} /><Bar a={[e[0], g, e[1]]} b={[e[0], g + 1.05, e[1]]} r={0.025} color={PALE} /></>;
}

const Tree = ({ x, y, h, r, color = LEAF }) => { const g = groundY(y); return <group><Bar a={[x, g, y]} b={[x, g + h, y]} r={0.045} color="#7d6549" />
  {[[0, 0, 0, 1], [0.6, -0.2, 0.3, 0.7], [-0.5, -0.1, -0.4, 0.75], [0.1, 0.5, -0.2, 0.7]].map(([dx, dh, dy, s], k) => <mesh key={k} position={W([x + dx * r, g + h + dh * r, y + dy * r])} castShadow><icosahedronGeometry args={[r * s, 1]} /><Mat color={color} flatShading /></mesh>)}</group>; };
const Banana = ({ x, y, h }) => { const g = groundY(y); return <group><Cyl at={[x, g + h / 2, y]} r={0.08} r2={0.055} h={h} color="#8fa35a" />
  {[0, 1, 2, 3, 4, 5].map(k => <group key={k} position={W([x, g + h, y])} rotation={[0, (k * Math.PI) / 3, 0]}><mesh position={[0.42, 0.14, 0]} rotation={[0, 0, -0.35]} scale={[0.5, 0.02, 0.14]} castShadow><sphereGeometry args={[1, 12, 8]} /><Mat color="#5fa03c" /></mesh></group>)}</group>; };

// A tall palm: leaning trunk, drooping fronds, a few nuts.
const Coconut = ({ x, y, h }) => <group><Bar a={[x - 0.5, 0, y]} b={[x, h, y]} r={0.13} color="#8b7a63" />
  {[...Array(11)].map((_, k) => <group key={k} position={W([x, h, y])} rotation={[0, k * 2.4, 0]}>{[[0.95, 0.42, 0.35, 1.05], [2.45, 0.3, -0.55, 0.95]].map(([d, u, t, s], j) => <mesh key={j} position={[d, u - (k % 3) * 0.22, 0]} rotation={[0, 0, t]} scale={[s, 0.03, 0.34]} castShadow><sphereGeometry args={[1, 8, 6]} /><Mat color={k % 2 ? '#5d8f3a' : '#6f9c40'} /></mesh>)}</group>)}
  {[0, 1, 2, 3].map(k => <mesh key={k} position={W([x + Math.cos(k * 1.6) * 0.24, h - 0.22, y + Math.sin(k * 1.6) * 0.24])}><sphereGeometry args={[0.15, 8, 6]} /><Mat color="#8a7a35" /></mesh>)}</group>;

function Net({ x0, x1, y0, y1, h, frond }) {
  return <>{[[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => <Bar key={x + '-' + y} a={[x, groundY(y), y]} b={[x, h, y]} r={0.03} color={frond ? OLD : PALE} />)}
    <Face color={frond ? '#ffffff' : '#1f4030'} map={frond && FROND} mat={frond ? { roughness: 1 } : { transparent: true, opacity: 0.62, depthWrite: false }} pts={[[x0, h, y0], [x1, h, y0], [x1, h, y1], [x0, h, y1]]} /></>;
}

// One low-poly bird, in the colours given: body, neck, tail.
const birdGeo = (body, neck, tail, comb = 1) => {
  const c = (g, color) => { const n = g.index ? g.toNonIndexed() : g, k = new THREE.Color(color); n.setAttribute('color', new THREE.Float32BufferAttribute([...Array(n.attributes.position.count)].flatMap(() => [k.r, k.g, k.b]), 3)); return n; };
  const ball = (r, s, p, color) => c(new THREE.SphereGeometry(r, 10, 8).scale(...s).translate(...p), color);
  return mergeGeometries([
    ball(0.12, [1.25, 0.95, 0.9], [0, 0.2, 0], body), ball(0.06, [1, 1.5, 1], [0.13, 0.31, 0], neck), ball(0.045, [1, 1, 1], [0.15, 0.39, 0], neck),
    ball(0.025 * comb, [1.2, 1, 0.4], [0.15, 0.435, 0], '#d2281e'), ball(0.018, [1.6, 0.7, 0.7], [0.2, 0.385, 0], '#e8b44a'), ball(0.075 * comb, [1, 1.2, 0.45], [-0.15, 0.28, 0], tail),
    c(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 5).translate(0.01, 0.06, 0.04), '#e0b050'), c(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 5).translate(0.01, 0.06, -0.04), '#e0b050'),
  ]);
};
const chickGeo = (() => { const g = mergeGeometries([new THREE.SphereGeometry(0.042, 8, 6).scale(1.15, 0.95, 0.95).translate(0, 0.045, 0), new THREE.SphereGeometry(0.026, 8, 6).translate(0.035, 0.09, 0)]); return g; })();
const feather = new THREE.MeshStandardMaterial({ name: 'hen', vertexColors: true, roughness: 0.85 }), down = new THREE.MeshStandardMaterial({ name: 'chick', color: '#f0c65a', roughness: 0.9 });
const redHen = birdGeo('#a4552a', '#b5642f', '#7d3d1c'), rooster = birdGeo('#8f3a1c', '#c0622a', '#1f2d2a', 1.6), young = birdGeo('#b8693a', '#bf7a48', '#8a4a28', 0.6);
// n birds spread over the plan boxes [x0, x1, y0, y1], in order: where(k) picks the box. Same spots every time.
function Birds({ n, where, geo = redHen, mat = feather, size = 1, lift = 0.02, name, seed = 1 }) {
  return [...Array(n)].map((_, k) => {
    const f = s => { const v = Math.sin((k + seed) * s) * 43758.5; return v - Math.floor(v); }, [x0, x1, y0, y1] = where(k), x = x0 + f(12.99) * (x1 - x0), y = y0 + f(78.23) * (y1 - y0);
    return <mesh key={k} name={`${name}_${k + 1}`} geometry={geo} material={mat} scale={size} position={W([x, groundY(y) + lift, y])} rotation={[0, f(37.7) * 6.28, 0]} />;
  });
}
const OPEN = [[4.3, 7.1, 5.6, 6.1], [0.4, 3, 0.8, 5.2], [3.7, 6.3, 0.8, 5.0]], inPen = [7.7, 9.7, 6.62, 7.05], inC = [7.1, 9.5, 4.2, 6.1];
const spread = k => OPEN[k % 6 === 0 ? 0 : k % 2 ? 1 : 2]; // a few on the apron, the rest in the two open paddocks

// Small mesh pen on four corner posts: solid boards low, wire above, roof over the back part.
function Pen({ r, h, low = 0, base = 0, map = FINE, roof, roofMat }) {
  const c = [[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]];
  return <>{c.map(([x, y], k) => { const [p, q] = c[(k + 1) % 4], face = (a, b, m) => ({ map: m, pts: [[x, a, y], [p, a, q], [p, b, q], [x, b, y]] }); return <group key={k}>
      <Pole a={[x, 0, y]} b={[x, h + 0.02, y]} r={0.028} />{[base + 0.02, h].map(z => <Pole key={z} a={[x, z, y]} b={[p, z, q]} r={0.02} />)}
      {low > 0 && <Face {...face(base, base + low)} color={PALE} />}<Face {...face(base + low, h, map)} color="#dfe6e9" mat={mesh} /></group>; })}
    {roof && <Face map={roofMat ? RIB : FROND} color={roofMat ? LOOK.roof : '#ffffff'} mat={roofMat ? { metalness: 0.2, roughness: 0.75 } : { roughness: 1 }} pts={[[roof[0], h + 0.05, r.y0 - 0.1], [roof[1], h + 0.05, r.y0 - 0.1], [roof[1], h + 0.22, r.y1 + 0.1], [roof[0], h + 0.22, r.y1 + 0.1]]} />}</>;
}
// Brooder first, then the pens for breeding, and the birds of the bamboo build.
function BreedingCorner({ o }) {
  const b = BROODER, h = HALFWAY, p = BREED_PEN, n = NIGHT_BOX, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
  return <>
    <G name="Brooder" tag="1" s={6} from={1.6}>
      <Pen r={b} h={0.95} low={0.4} roof={[mx, b.x1 + 0.12]} roofMat />
      <Box at={[mx, 0.05, my]} size={[b.x1 - b.x0 - 0.05, 0.08, b.y1 - b.y0 - 0.05]} color="#d9bd7c" />
      <Bar a={[mx - 0.25, 0.92, my]} b={[mx - 0.25, 0.68, my]} r={0.006} color="#444" /><mesh position={W([mx - 0.25, 0.62, my])}><coneGeometry args={[0.13, 0.13, 16, 1, true]} /><Mat color="#b5342b" side={THREE.DoubleSide} /></mesh><mesh position={W([mx - 0.25, 0.57, my])}><sphereGeometry args={[0.045, 10, 8]} /><Mat color="#ffcf7a" emissive="#ff9d2e" emissiveIntensity={1.6} /></mesh>
    </G>
    <G name="Halfway_Pen" tag="2" s={9} from={1.6}><Pen r={h} h={0.95} low={0.25} roof={[(h.x0 + h.x1) / 2, h.x1 + 0.1]} /></G>
    <G name="Breeding_Pen" tag="3" s={9} from={-1.6}>
      {[[[p.x0, p.y0], [p.x0, p.y1]], [[p.x0, p.y1], [p.x1, p.y1]], [[p.x1, p.y1], [p.x1, p.y0]]].map(([a, c], k) => <Fence key={k} a={a} b={c} h={1.5} gap={2.4} post={0.028} color={OLD} wired net />)}
      {[[[p.x0, p.y0], [p.x0, p.y1]], [[p.x0, p.y1], [p.x1, p.y1]], [[p.x1, p.y1], [p.x1, p.y0]]].map(([a, c], k) => <Face key={k} map={FINE} color="#dfe6e9" mat={mesh} pts={[[a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], 0.45, c[1]], [a[0], 0.45, a[1]]]} />)}
      <Hurdle a={[7.75, RANGE_TOP]} b={[8.65, RANGE_TOP]} open />
    </G>
    <G name="Night_Box" tag="4" s={9} from={1.6}>
      <Pen r={n} h={1.35} base={0.5} roof={[n.x0 - 0.12, n.x1 + 0.12]} roofMat />
      {[...Array(12)].map((_, k) => <Box key={k} at={[n.x0 + 0.07 + k * 0.133, 0.5, (n.y0 + n.y1) / 2]} size={[0.07, 0.03, n.y1 - n.y0]} color={LOOK.bamboo} />)}
      {[0.3, 0.62].map(k => <Pole key={k} a={[n.x0, 0.8, n.y0 + k]} b={[n.x1, 0.8, n.y0 + k]} r={0.022} />)}<Box at={[n.x0 + 0.25, 0.27, n.y0 - 0.22]} size={[0.3, 0.03, 0.75]} rot={[0.72, 0, 0]} color={PALE} />
    </G>
    <G name="Incubator" tag="5" s={8} from={1.2}>
      <Box at={[8.9, 0.6, 11.1]} size={[1.3, 0.05, 0.6]} color={PALE} />{[[8.3, 10.85], [9.5, 10.85], [8.3, 11.35], [9.5, 11.35]].map(([x, y]) => <Bar key={x + '-' + y} a={[x, 0, y]} b={[x, 0.6, y]} r={0.025} color={WOOD} />)}
      <Box at={[8.7, 0.7, 11.1]} size={[0.62, 0.14, 0.44]} color="#e8e4d8" /><Box at={[8.7, 0.85, 11.1]} size={[0.6, 0.14, 0.42]} color="#f3d77a" mat={{ transparent: true, opacity: 0.45, emissive: '#ffb93c', emissiveIntensity: 0.35 }} />
      <mesh position={W([8.7, 0.8, 11.1])}><primitive object={EGGS} attach="geometry" /><Mat color="#c98f5e" /></mesh>
      <Box at={[9.3, 0.74, 11.1]} size={[0.3, 0.22, 0.2]} color="#2f3b46" /><Bar a={[9.15, 0.68, 11.0]} b={[9.0, 0.68, 11.0]} r={0.008} color="#c8342b" />
    </G>
    <G name="Chicks" s={8} from={0.5}><Birds name="Chick" n={PLAN.chicks} where={() => [b.x0 + 0.12, b.x1 - 0.15, b.y0 + 0.12, b.y1 - 0.12]} geo={chickGeo} mat={down} lift={0.09} /></G>
    <G name="Halfway_Chicks" s={9} from={0.5}><Birds name="Halfway_Chick" seed={40} n={Math.round(PLAN.tray * PLAN.hatch)} where={() => [h.x0 + 0.15, h.x1 - 0.15, h.y0 + 0.12, h.y1 - 0.12]} geo={young} size={0.5} /></G>
    <G name="Growing" s={9} from={0.5}><Birds name="Young" seed={70} n={PLAN.chicks} where={spread} geo={young} size={0.75} /></G>
    <G name="Rooster" s={9} from={0.7}><Birds name="Rooster" seed={9} n={1} where={() => [8.1, 8.5, 5.9, 6.1]} geo={rooster} size={1.2} /></G>
    <G name="Hens" s={9} from={0.7}><Birds name="Hen" n={o.hens} where={k => (k < o.hens - PLAN.breeders ? spread(k) : k % 2 ? inPen : inC)} /></G>
  </>;
}
const EGGS = mergeGeometries([...Array(PLAN.tray)].map((_, k) => new THREE.SphereGeometry(0.026, 7, 5).scale(1, 1.2, 1).translate(((k % 8) - 3.5) * 0.067, 0, (Math.floor(k / 8) - 2) * 0.075)));

function House({ o }) {
  const { x0, y0, y1, plate, curb } = COOP, x1 = o.x1, w = x1 - x0, xm = (x0 + x1) / 2;
  const posts = [...Array(o.bays + 1)].flatMap((_, k) => [[x0 + k * 2.4, y0], [x0 + k * 2.4, y1]]);
  const eS = y0 - overhang, eN = y1 + overhang, R0 = o.roofX0, R1 = o.roofX1, up = 0.09;
  const rafters = [...Array(o.bays * 2 + 1)].map((_, k) => x0 + k * 1.2);
  const wall = (a, b, h0, h1, map) => <Face map={map} color="#dfe6e9" mat={mesh} pts={[[a[0], h0, a[1]], [b[0], h0, b[1]], [b[0], h1, b[1]], [a[0], h1, a[1]]]} />;
  const sides = [[[x0, y0], [x1, y0]], [[x0, y1], [x1, y1]], [[x0, y0], [x0, y1]], [[x1, y0], [x1, y1]]];
  const bam = o.key === 'lean', P = bam ? Pole : p => <Bar square {...p} />, low = bam ? 0.6 : 1.1, Q = bam ? Pole : Bar;
  const ro = o.roosts, ne = o.nests, nw = ne.cols * ne.size, dy0 = 7.45, dy1 = 8.35;
  return <>
    <G name="House_Pad" tag="H" s={1}><Box at={[xm, 0.07, MID]} size={[w, 0.14, y1 - y0]} color="#a58a63" /></G>
    {bam ? <>
      <G name="Concrete_Footings_Slab" tag="X" s={2} from={-1.2}>{posts.map(([x, y]) => <group key={x + '-' + y}><Box at={[x, 0.07, y]} size={[0.34, 0.16, 0.34]} color={LOOK.cement} /><Box at={[x, 0.2, y]} size={[0.2, 0.14, 0.2]} color={LOOK.cement} /></group>)}
        <Box at={[(SLAB.x0 + SLAB.x1) / 2, 0.165, (SLAB.y0 + SLAB.y1) / 2]} size={[SLAB.x1 - SLAB.x0, SLAB.t, SLAB.y1 - SLAB.y0]} color={LOOK.cement} /></G>
      <G name="Bamboo_Posts" tag="H" s={2} from={-2.6}>{posts.map(([x, y]) => <Pole key={x + '-' + y} a={[x, 0.24, y]} b={[x, plate, y]} r={0.05} />)}</G>
      <G name="Bamboo_Frame" tag="H" s={3} from={1.6}>
        {[y0, y1].map(y => <Pole key={y} a={[x0 - 0.1, plate - 0.01, y]} b={[x1 + 0.1, plate - 0.01, y]} />)}
        {[x0, x1].map(x => <group key={x}><Pole a={[x, plate - 0.11, y0 - 0.05]} b={[x, plate - 0.11, y1 + 0.05]} r={0.04} /><Pole a={[x, plate - 0.11, MID]} b={[x, ridgeH, MID]} r={0.04} /></group>)}
        <Pole a={[R0 + 0.1, ridgeH, MID]} b={[R1 - 0.1, ridgeH, MID]} />
        {rafters.map(x => <group key={x}><Pole a={[x, eaveH, eS]} b={[x, ridgeH, MID]} r={0.035} /><Pole a={[x, eaveH, eN]} b={[x, ridgeH, MID]} r={0.035} /></group>)}
        {posts.map(([x, y]) => { const dx = x === x0 ? 1 : -1, dy = y === y0 ? 1 : -1; return <group key={x + '-' + y}><Pole a={[x, 1.75, y]} b={[x + dx * 0.65, plate, y]} r={0.03} /><Pole a={[x, 1.75, y]} b={[x, plate, y + dy * 0.65]} r={0.03} /></group>; })}
        <Pole a={[x1 - 0.06, 0.6, y0]} b={[x1 - 0.06, plate, y1]} r={0.03} /><Pole a={[x1 - 0.12, plate, y0]} b={[x1 - 0.12, 0.6, y1]} r={0.03} /><Pole a={[x0, 0.6, y1 - 0.07]} b={[x1, plate, y1 - 0.07]} r={0.03} />
      </G>
      <G name="Bamboo_Joints" tag="J" s={3} from={1.6}>
        {posts.map(([x, y]) => <group key={x + '-' + y}><Cyl at={[x, plate - 0.09, y]} r={0.062} h={0.11} color="#3a3027" /><Bar a={[x + (x === x0 ? -1 : 1) * 0.055, 0.2, y]} b={[x + (x === x0 ? -1 : 1) * 0.055, plate + 0.08, y]} r={0.006} color={GI} />
          <Bar a={[x - 0.075, plate - 0.01, y]} b={[x + 0.075, plate - 0.01, y]} r={0.05} color="#3a3027" /><Bar a={[x, plate - 0.02, y - 0.09]} b={[x, plate - 0.02, y + 0.09]} r={0.014} color="#7d868c" /></group>)}
        {[x0, x1].map(x => <Bar key={x} a={[x - 0.07, ridgeH, MID]} b={[x + 0.07, ridgeH, MID]} r={0.062} color="#3a3027" />)}
      </G></> : <>
    <G name="House_Footings_Posts" tag="H" s={2} from={-2.6}>{posts.map(([x, y]) => <group key={x + '-' + y}><Box at={[x, 0.08, y]} size={[0.3, 0.2, 0.3]} color={CONC} /><Bar a={[x, 0.18, y]} b={[x, plate, y]} r={0.05} square /></group>)}</G>
    <G name="House_Frame" tag="H" s={3} from={1.6}>
        {[y0, y1].map(y => <Bar key={y} a={[x0 - 0.1, plate, y]} b={[x1 + 0.1, plate, y]} r={0.045} square />)}
        {posts.filter((_, k) => k % 2 === 0).map(([x]) => <group key={x}><Bar a={[x, plate, y0]} b={[x, plate, y1]} r={0.035} square /><Bar a={[x, plate, MID]} b={[x, ridgeH, MID]} r={0.035} square /></group>)}
        <Bar a={[R0 + 0.1, ridgeH, MID]} b={[R1 - 0.1, ridgeH, MID]} r={0.045} square />
        {rafters.map(x => <group key={x}><Bar a={[x, eaveH, eS]} b={[x, ridgeH, MID]} r={0.03} square color={PALE} /><Bar a={[x, eaveH, eN]} b={[x, ridgeH, MID]} r={0.03} square color={PALE} /></group>)}
    </G></>}
    <G name="House_Walls_Wire_Door" tag="H" s={5} from={-1.4}>
        {[[xm, y0, w, 0.1], [xm, y1, w, 0.1], [x0, MID, 0.1, y1 - y0], [x1, MID, 0.1, y1 - y0]].map(([x, y, a, b]) => <Box key={x + '-' + y} at={[x, curb / 2, y]} size={bam ? [Math.min(a, a > 1 ? a - 0.2 : 0.03), curb, Math.min(b, b > 1 ? b - 0.2 : 0.03)] : [a, curb, b]} color={bam ? LOOK.bamboo : CONC} />)}
        {sides.map(([a, b], k) => <group key={k}>{!bam && wall(a, b, curb, low, FINE)}{wall(a, b, low, plate, HEX)}{(bam ? [low, 1.5] : [low]).map(h => <P key={h} a={[a[0], h, a[1]]} b={[b[0], h, b[1]]} r={0.025} color={bam ? LOOK.bamboo : PALE} />)}</group>)}
        {[x0, x1].map(x => <Face key={x} map={HEX} color="#dfe6e9" mat={mesh} pts={[[x, plate, y0], [x, plate, y1], [x, ridgeH, MID]]} />)}
        {[[[x0 - 0.03, curb, dy0], [x0 - 0.03, 2.1, dy0]], [[x0 - 0.03, curb, dy1], [x0 - 0.03, 2.1, dy1]], [[x0 - 0.03, 2.1, dy0], [x0 - 0.03, 2.1, dy1]], [[x0 - 0.03, curb + 0.03, dy0], [x0 - 0.03, 2.1, dy1]]].map(([a, b], k) => <P key={k} a={a} b={b} r={0.03} />)}
    </G>
    {bam && <G name="Wire_Skirt" tag="U" s={5} from={-0.8}>
      {sides.map(([a, b], k) => <group key={k}>{wall(a, b, 0.02, low, FINE)}</group>)}
      {[[x0 - 0.3, x1 + 0.3, y0 - 0.3, y0], [x0 - 0.3, x1 + 0.3, y1, y1 + 0.3], [x0 - 0.3, x0, y0, y1], [x1, x1 + 0.3, y0, y1]].map(([p, q, r, s], k) => <Face key={k} map={FINE} color="#eef3f5" mat={mesh} pts={[[p, 0.035, r], [q, 0.035, r], [q, 0.035, s], [p, 0.035, s]]} />)}
    </G>}
    <G name="House_Bedding_Curtain" tag="H" s={6}><Box at={[xm, 0.17, MID]} size={[w - 0.1, 0.06, y1 - y0 - 0.1]} color="#d9bd7c" />
        {[y0 - 0.08, y1 + 0.08].map(y => <Bar key={y} a={[x0, plate - 0.1, y]} b={[x1, plate - 0.1, y]} r={0.05} color={BLUE} />)}</G>
    <G name="Popholes" tag="S" s={5} from={1}>{o.popholes.map(x => <group key={x}>
      <Box at={[x + 0.5, curb + 0.23, y0 - 0.01]} size={[1, 0.46, 0.06]} color="#22252a" />
      <Box at={[x + 0.5, curb + 0.7, y0 - 0.06]} size={[1.06, 0.44, 0.03]} color={bam ? LOOK.bamboo : PALE} />
      {[x, x + 1].map(q => <P key={q} a={[q, curb, y0 - 0.05]} b={[q, 1.12, y0 - 0.05]} r={0.025} />)}</group>)}</G>
    <G name="House_Roof" tag="R" s={4} from={3}>
      {bam && [eS, eN].flatMap(y => [0.12, 0.5, 0.88].map(k => [y + (MID - y) * k, eaveH + (ridgeH - eaveH) * k + 0.05])).map(([y, h]) => <Pole key={y} a={[R0, h, y]} b={[R1, h, y]} r={0.028} />)}
      {bam && [eS, eN].flatMap((y, s) => [...Array(o.sheets)].map((_, k) => { const a = R0 + k * 0.76, c = ['#cdbfb0', '#b98f72', '#d4d2cb', '#a9826a', '#c4b3a2'][(k * 2 + s * 3) % 5]; return <Face key={y + '-' + k} map={RIB} color={c} mat={{ metalness: 0.2, roughness: 0.75 }} pts={[[a, eaveH + up, y], [a + 0.76, eaveH + up, y], [a + 0.76, ridgeH + up, MID], [a, ridgeH + up, MID]]} />; }))}
      {!bam && [[eS, eaveH], [eN, eaveH]].map(([y, h]) => <Face key={y} map={RIB} color="#dfe5e8" mat={{ metalness: 0.35, roughness: 0.45 }} pts={[[R0, h + up, y], [R1, h + up, y], [R1, ridgeH + up, MID], [R0, ridgeH + up, MID]]} />)}
      <Bar a={[R0, ridgeH + up + 0.06, MID]} b={[R1, ridgeH + up + 0.06, MID]} r={0.06} color={bam ? LOOK.roof : GI} />
    </G>
    {bam && <G name="Frond_Roof_Mat" tag="R" s={6} from={1.5}><Face map={FROND} color="#ffffff" mat={{ roughness: 1 }} pts={[[R0 + 0.1, eaveH + up + 0.05, eN], [R1 - 0.1, eaveH + up + 0.05, eN], [R1 - 0.1, ridgeH + up + 0.02, MID + 0.12], [R0 + 0.1, ridgeH + up + 0.02, MID + 0.12]]} /></G>}
    {bam && <G name="Storm_Ropes" tag="Y" s={4} from={1.5}>{[R0 + 0.25, R1 - 0.25].map(x => <group key={x}>
      {[[[x, groundY(4.55), 4.55], [x, eaveH + 0.12, eS]], [[x, eaveH + 0.12, eS], [x, ridgeH + 0.17, MID]], [[x, ridgeH + 0.17, MID], [x, eaveH + 0.12, eN]], [[x, eaveH + 0.12, eN], [x, 0, 9.94]]].map(([a, b], k) => <Bar key={k} a={a} b={b} r={0.014} color="#f0e6c8" />)}
      {[4.55, 9.92].map(y => <Cyl key={y} at={[x, groundY(y) + 0.04, y]} r={0.06} h={0.12} color="#6b6f73" />)}</group>)}</G>}
      <G name="Nest_Boxes" tag="N" s={6} from={1.2}>
        <Box at={[ne.x0 + nw / 2, ne.h + 0.35, y1 + 0.23]} size={[nw, 0.7, 0.36]} color={PALE} />
        {[...Array(ne.cols - 1)].map((_, k) => <Box key={k} at={[ne.x0 + (k + 1) * ne.size, ne.h + 0.35, y1 + 0.42]} size={[0.025, 0.7, 0.02]} color={WOOD} />)}
        <Box at={[ne.x0 + nw / 2, ne.h + 0.35, y1 + 0.42]} size={[nw, 0.025, 0.02]} color={WOOD} />
        <Box at={[ne.x0 + nw / 2, ne.h + 0.76, y1 + 0.25]} size={[nw + 0.1, 0.03, 0.46]} rot={[-0.22, 0, 0]} color="#7b5a3a" />
      </G>
      <G name="Perches" tag="P" s={6} from={1.2}>
        {[...Array(ro.n)].map((_, k) => <Q key={k} a={[ro.x0 + k * ro.step, ro.h, ro.y0]} b={[ro.x0 + k * ro.step, ro.h, ro.y0 + ro.len]} r={0.025} color={bam ? LOOK.bamboo : PALE} />)}
        {[ro.y0 + 0.15, ro.y0 + ro.len - 0.15].map(y => <group key={y}><P a={[ro.x0 - 0.05, ro.h - 0.05, y]} b={[ro.x0 + (ro.n - 1) * ro.step + 0.05, ro.h - 0.05, y]} r={0.03} />{[ro.x0, ro.x0 + (ro.n - 1) * ro.step].map(x => <P key={x} a={[x, 0.15, y]} b={[x, ro.h, y]} r={0.025} />)}</group>)}
      </G>
      <G name="Feeders" tag="F" s={6} from={1.2}>{o.feeders.map(([x, y]) => <group key={x}><Cyl at={[x, 0.42, y]} r={0.16} r2={0.18} h={0.07} color="#c8342b" /><Cyl at={[x, 0.6, y]} r={0.12} r2={0.1} h={0.32} color="#e6e2d6" /><Bar a={[x, 0.75, y]} b={[x, plate, y]} r={0.006} color="#444" /></group>)}</G>
      <G name="Drinkers" tag="D" s={6}>{o.key === 'lean'
        ? [6.68, 7.15].map(y => <group key={y}><Cyl at={[2.85, 0.24, y]} r={0.15} h={0.06} color="#c8342b" /><Cyl at={[2.85, 0.42, y]} r={0.11} r2={0.1} h={0.3} color="#e9f3fa" mat={{ transparent: true, opacity: 0.8 }} /></group>)
        : <><Bar a={[2.78, 0.5, 6.5]} b={[2.78, 0.5, 7.4]} r={0.014} color="#eef2f4" />{[...Array(6)].map((_, k) => <Cyl key={k} at={[2.78, 0.44, 6.56 + k * 0.155]} r={0.03} r2={0.04} h={0.05} color="#c8342b" />)}</>}</G>
      <G name="Solar_Light" tag="Z" s={6}><Box at={[x0 - 0.08, 2.0, 6.9]} size={[0.06, 0.12, 0.2]} color="#f4f1e6" mat={{ emissive: '#fff3b0', emissiveIntensity: 0.5 }} /></G>
    <G name="Rain_Drum_Gutter" tag="W" s={4} from={2}>
      <Box at={[(R0 + R1) / 2, eaveH + 0.0, eS - 0.05]} size={[R1 - R0, 0.09, 0.11]} color={bam ? LOOK.bamboo : GI} />
      <Bar a={[R1 - 0.05, eaveH - 0.03, eS - 0.05]} b={[o.drumX, 1.72, 6.75]} r={0.025} color="#e5e9ec" />
      <Bar a={[R1 - 0.05, eaveH - 0.03, eS - 0.05]} b={[R1 - 0.05, 0.45, eS - 0.05]} r={0.035} color="#e5e9ec" />
      {[[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].map(([a, b]) => <P key={a + '_' + b} a={[o.drumX + a, 0, 7 + b]} b={[o.drumX + a, 0.6, 7 + b]} r={0.04} />)}
      <Box at={[o.drumX, 0.62, 7]} size={[0.62, 0.05, 0.62]} color={WOOD} /><Cyl at={[o.drumX, 1.09, 7]} r={0.29} h={0.88} color={BLUE} /><Cyl at={[o.drumX, 1.55, 7]} r={0.3} h={0.05} color="#1f4d80" />
    </G>
  </>;
}

function Lot({ o }) {
  const [d1, d2] = DIVIDERS, std = o.key === 'std';
  const F = { h: FENCE_H, gap: std ? 2.5 : 1.7, post: std ? 0.024 : 0.035, color: std ? GI : '#6e5a41', tuft: !std };
  const edge = p => [[[0, 0], [10, 0]], [[10, 0], [10, 10]], [[10, 10], [0, 10]], [[0, 0], [0, GATE.y0]], [[0, GATE.y1], [0, 10]]].map(([a, b], k) => <Fence key={k} {...F} {...p} a={a} b={b} />);
  const D = { h: 1.2, gap: 1.8, post: 0.02, color: std ? PALE : OLD, map: std ? HEX : FENCE, net: !std };
  const runs = p => <><Fence {...D} {...p} a={[d1, 0]} b={[d1, APRON.y0]} /><Fence {...D} {...p} a={[d2, 0]} b={[d2, APRON.y0]} /><Fence {...D} {...p} a={[0, RANGE_TOP]} b={[COOP.x0, RANGE_TOP]} /><Fence {...D} {...p} a={[o.x1, RANGE_TOP]} b={[10, RANGE_TOP]} />
    <Fence {...D} {...p} a={[APRON.x0, APRON.y0]} b={[4.5, APRON.y0]} /><Fence {...D} {...p} a={[5.5, APRON.y0]} b={[APRON.x1, APRON.y0]} /></>;
  const low = [[[0, 0], [10, 0]], [[10, 0], [10, RANGE_TOP]], [[10, RANGE_TOP], [10, 10]], [[10, 10], [0, 10]], [[0, 0], [0, RANGE_TOP]], [[0, RANGE_TOP], [0, GATE.y0]], [[0, GATE.y1], [0, 10]]];
  return <>
    <G name="Service_Yard" s={1}><Ground x0={0} x1={10} y0={RANGE_TOP} y1={10} color="#b9a67c" /></G>
    <G name="Paddock_A" tag="A" s={0}><Ground x0={0} x1={d1} y0={0} y1={RANGE_TOP} color="#74a445" /></G>
    <G name="Paddock_B" tag="B" s={0}><Ground x0={d1} x1={d2} y0={0} y1={RANGE_TOP} color="#81ad4b" /></G>
    <G name="Paddock_C" tag="C" s={0}><Ground x0={d2} x1={10} y0={0} y1={RANGE_TOP} color="#5a9138" /></G>
    <G name="Drain_Soak_Pit" tag="L" s={1}><Ground x0={0.7} x1={9.8} y0={0.14} y1={0.42} lift={0.012} color="#4f7d6a" /><Cyl at={[0.45, groundY(0.4) - 0.02, 0.4]} r={0.34} h={0.09} color="#8d8f8a" /></G>
    <G name="Fence_Posts" tag="E" s={2} from={-1.8}>{edge({})}</G>
    {std ? <G name="Fence_Wire" tag="E" s={5} from={-1.6}>{edge({ posts: false, wired: true })}</G> : <>
      <G name="Plastic_Net" tag="O" s={5} from={-1.6}>{edge({ posts: false, wired: true, net: true })}{runs({ posts: false, wired: true })}</G>
      <G name="Bamboo_Low_Strips" tag="E" s={5} from={-0.9}>{low.flatMap(([a, b], k) => [0.06, 0.19, 0.32, 0.45, 0.58].map(h => <Bar key={k + '-' + h} a={[a[0], groundY(a[1]) + h, a[1]]} b={[b[0], groundY(b[1]) + h, b[1]]} r={0.02} square color={OLD} />))}</G></>}
    <G name="Paddock_Dividers" s={5} from={-1.4}>
      {runs({ wired: std })}
      <Hurdle a={[2.6, 5.4]} b={[2.6, 6.4]} open /><Hurdle a={[4.5, 5.4]} b={[5.5, 5.4]} open /><Hurdle a={[7.4, 5.4]} b={[7.4, 6.4]} />
    </G>
    <G name="Main_Gate" tag="G" s={5} from={-1.8}>
        {[GATE.y0, GATE.y1].map(y => <Bar key={y} a={[0, 0, y]} b={[0, 1.7, y]} r={0.05} color={std ? WOOD : OLD} />)}
        {[0.12, 0.8, 1.45].map(h => <Bar key={h} a={[0, h, GATE.y0]} b={[0, h, GATE.y1]} r={0.025} color={PALE} />)}<Bar a={[0, 0.12, GATE.y0]} b={[0, 1.45, GATE.y1]} r={0.025} color={PALE} />
        <Face map={FENCE} color={std ? '#dfe6e9' : LOOK.net} mat={mesh} pts={[[0, 0.05, GATE.y0], [0, 0.05, GATE.y1], [0, 1.45, GATE.y1], [0, 1.45, GATE.y0]]} />
    </G>
    <G name="Footbath" tag="G" s={6}><Box at={[0.62, 0.05, 7.9]} size={[0.5, 0.1, 0.7]} color="#3b4046" /><Box at={[0.62, 0.09, 7.9]} size={[0.42, 0.04, 0.62]} color="#6fb7d8" /></G>
      <G name="Apron_Dust_Bath" tag="V" s={6}><Ground {...APRON} lift={0.012} color="#d6c394" /><Box at={[3.45, 0.04, 5.85]} size={[1.3, 0.09, 0.7]} color="#a8875a" /></G>
      <G name="Shade_Trees" tag="T" s={6} from={-2.4}>
        <Net x0={0.4} x1={2.9} y0={2.4} y1={4.9} h={1.95} frond={!std} /><Net x0={7.1} x1={9.6} y0={2.9} y1={5.4} h={1.95} frond={!std} />
        <Tree x={std ? 0.7 : 2.9} y={std ? 1.7 : 2.0} h={2.3} r={0.5} color="#7fae4a" /><Tree x={5} y={1.1} h={1.1} r={0.42} color="#3f7d2f" /><Tree x={7.3} y={2.0} h={2.4} r={0.5} color="#7fae4a" />{std && <><Banana x={1.15} y={0.75} h={1.5} /><Banana x={1.75} y={0.62} h={1.1} /></>}
      </G>
      {!std && <G name="Banana_Grove" tag="A" s={6} from={-2.4}>{BANANAS.map(([x, y, h]) => <group key={x}><Banana x={x} y={y} h={h} /><Cyl at={[x, groundY(y) + 0.06, y]} r={0.34} h={0.12} color="#8b6b45" seg={12} /></group>)}</G>}
      {!std && <G name="Coconut_Trees" tag="I" s={0}>{COCONUTS.map(([x, y, h]) => <Coconut key={x} x={x} y={y} h={h} />)}</G>}
      <G name="Compost_Bay" tag="K" s={6} from={1.6}>
        {[[COMPOST.x0, COMPOST.y0], [COMPOST.x1, COMPOST.y0], [COMPOST.x0, COMPOST.y1], [COMPOST.x1, COMPOST.y1]].map(([x, y]) => <Bar key={x + '-' + y} a={[x, groundY(y), y]} b={[x, y > 1 ? 1.05 : 1.25, y]} r={0.035} />)}
        <Box at={[8.9, 0.18, COMPOST.y0]} size={[2, 0.6, 0.05]} color={PALE} /><Box at={[COMPOST.x0, 0.18, 1.2]} size={[0.05, 0.6, 1.2]} color={PALE} /><Box at={[COMPOST.x1, 0.18, 1.2]} size={[0.05, 0.6, 1.2]} color={PALE} /><Box at={[8.9, 0.18, COMPOST.y1]} size={[2, 0.6, 0.05]} color={PALE} />
        <Box at={[8.9, 0.1, 1.2]} size={[1.85, 0.4, 1.1]} color="#5b432d" />
        <Face map={std ? RIB : FROND} color={std ? '#dfe5e8' : '#ffffff'} mat={!std ? { roughness: 1 } : { metalness: 0.3, roughness: 0.5, transparent: true, opacity: 0.85 }} pts={[[7.75, 1.28, 0.4], [10, 1.28, 0.4], [10, 1.06, 2], [7.75, 1.06, 2]]} />
      </G>
      <G name="Feed_Drum" tag="M" s={6} from={1.6}><Box at={[1.5, 0.08, 9.35]} size={[0.7, 0.1, 0.7]} color={WOOD} /><Cyl at={[1.5, 0.5, 9.35]} r={0.25} h={0.74} color="#3c4a55" /><Cyl at={[1.5, 0.9, 9.35]} r={0.27} h={0.06} color="#d9dde1" /></G>
      <G name="Sick_Pen" tag="Q" s={6} from={1.6}>{(r => <>
        {[[r.x0, r.y0], [r.x1, r.y0], [r.x1, r.y1], [r.x0, r.y1]].map(([x, y], k, a) => { const [p, q] = a[(k + 1) % 4]; return <group key={k}><Bar a={[x, 0, y]} b={[x, 1, y]} r={0.03} square color={PALE} /><Bar a={[x, 1, y]} b={[p, 1, q]} r={0.025} square color={PALE} /><Face map={HEX} color="#dfe6e9" mat={mesh} pts={[[x, 0, y], [p, 0, q], [p, 1, q], [x, 1, y]]} /></group>; })}
        <Face map={std ? RIB : FROND} color={std ? '#dfe5e8' : '#ffffff'} mat={!std ? { roughness: 1 } : { metalness: 0.3, roughness: 0.5 }} pts={[[r.x0 - 0.1, 1.03, r.y0 - 0.08], [r.x0 + 0.8, 1.03, r.y0 - 0.08], [r.x0 + 0.8, 1.03, r.y1 + 0.08], [r.x0 - 0.1, 1.03, r.y1 + 0.08]]} /></>)(SICK)}
      </G>
    {std ? <G name="Hens" s={7} from={0.7}><Birds name="Hen" n={o.hens} where={spread} /></G> : <BreedingCorner o={o} />}
  </>;
}

export default function Farm({ o }) { return <group name={`Chicken_Farm_${o.hens}_Hens`}><Lot o={o} /><House o={o} /></group>; }
