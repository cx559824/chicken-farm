import { Suspense, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { motion, MotionConfig } from 'motion/react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, Line, OrbitControls, OrthographicCamera, PerspectiveCamera, useGLTF } from '@react-three/drei';
import { COOP, HOLE, RANGE_TOP, dims, groundY, layoutDay } from './plan.js';
import { W, V, UP } from './space.js';

gsap.registerPlugin(useGSAP);
gsap.ticker.lagSmoothing(0); // on a slow phone skip frames, do not stretch a 16 second flight into minutes
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const Z = new THREE.Vector3(0, 0, 1);

// model.glb holds one named group per part and building stage. See model/Farm.jsx.
function Model({ o, stage, birds, sel, xray }) {
  const { scene } = useGLTF('./' + o.model, false, false), { gl, invalidate } = useThree();
  const groups = useMemo(() => {
    const list = []; scene.traverse(g => { if (g.userData.stage !== undefined) list.push(g); });
    list.forEach(g => {
      g.visible = false;
      g.children.forEach(c => { c.userData.y ??= c.position.y; c.userData.q ??= c.quaternion.clone(); });
      const own = new Map(); // each part gets its own copy of a shared material, so it can light up alone
      g.traverse(m => { if (!m.isMesh) return;
        if (!own.has(m.material)) own.set(m.material, m.material.clone());
        m.material = own.get(m.material); m.receiveShadow = true; m.castShadow = !m.material.transparent && g.userData.stage > 0 && g.name !== 'Service_Yard'; });
      g.userData.mats = [...own.values()].map(m => ({ m, transparent: m.transparent, opacity: m.opacity, emissive: m.emissive.clone(), power: m.emissiveIntensity }));
    });
    return list;
  }, [scene]);

  // Building stages. New pieces drop into place (from > 0) or rise out of the ground (from < 0), one after another.
  // Only positions move, never opacity, so a phone has no blending to redo.
  useGSAP(() => {
    const redraw = () => { gl.shadowMap.needsUpdate = true; invalidate(); }, opening = !groups.some(g => g.visible);
    groups.forEach(g => {
      const n = birds?.[g.name], show = n === undefined ? stage >= g.userData.stage : n > 0, fresh = show && !g.visible; g.visible = show;
      if (n !== undefined) g.children.forEach((c, k) => { c.visible = k < n; });
      if (!fresh || !g.userData.from || calm()) return;
      g.children.forEach(c => { gsap.killTweensOf(c.position); c.position.y = c.userData.y; });
      gsap.from(g.children.map(c => c.position), { y: `+=${g.userData.from}`, duration: 0.7, delay: opening ? (g.userData.stage - 1) * 0.22 : 0, ease: g.userData.from < 0 ? 'back.out(1.3)' : 'bounce.out', stagger: { amount: 0.8 }, onUpdate: redraw });
    });
    redraw();
  }, [groups, stage, JSON.stringify(birds)]);
  useLayoutEffect(() => () => groups.forEach(g => { g.visible = false; g.children.forEach(c => { c.position.y = c.userData.y; }); }), [groups]);

  useLayoutEffect(() => {
    groups.forEach(g => g.userData.mats.forEach(({ m, transparent, opacity, emissive, power }) => {
      const see = xray && g.userData.tag === 'R', lit = sel && g.userData.tag === sel;
      m.transparent = see || transparent; m.opacity = see ? 0.12 : opacity; m.depthWrite = !m.transparent; m.needsUpdate = true;
      if (lit) { m.emissive.set('#8a5f00'); m.emissiveIntensity = 0.8; } else { m.emissive.copy(emissive); m.emissiveIntensity = power; }
    }));
    invalidate();
  }, [groups, sel, xray]);

  const hens = groups.find(g => g.name === 'Hens'), nod = useMemo(() => new THREE.Quaternion(), []);
  useFrame(({ clock, frameloop }) => { if (frameloop !== 'always' || !hens) return;
    hens.children.forEach((h, k) => { const t = clock.elapsedTime, p = k * 2.4; // peck now and then, each at its own time
      h.quaternion.copy(h.userData.q).multiply(nod.setFromAxisAngle(Z, -Math.max(0, Math.sin(t * 0.9 + p) - 0.55) * 1.6 * Math.abs(Math.cos(t * 5 + p)))); }); });
  return <primitive object={scene} />;
}

// What the model leaves out: the land around it, the survey strings and the winds.
const Flat = ({ y0, y1, h0, h1, color }) => { const geo = useMemo(() => new THREE.BufferGeometry().setFromPoints([[-300, h0, y0], [300, h0, y0], [300, h1, y1], [-300, h1, y1]].map(V)).setIndex([0, 1, 2, 0, 2, 3]), []); useLayoutEffect(() => { geo.computeVertexNormals(); }, [geo]);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial color={color} roughness={1} side={THREE.DoubleSide} /></mesh>; };
const Peg = ({ x, y }) => <mesh position={W([x, groundY(y) + 0.15, y])} castShadow><cylinderGeometry args={[0.03, 0.03, 0.5, 8]} /><meshStandardMaterial color="#e06a3a" /></mesh>;
function Around({ o, stage, wind, day }) {
  const low = groundY(0) - 0.02, corners = [[0, 0], [10, 0], [10, 10], [0, 10]], house = [[COOP.x0, COOP.y0], [o.x1, COOP.y0], [o.x1, COOP.y1], [COOP.x0, COOP.y1]];
  const string = (pts, color = '#ffe14d', dashed) => <Line points={pts.map(([x, y]) => W([x, groundY(y) + 0.22, y]))} color={color} lineWidth={2} dashed={dashed} dashSize={0.2} gapSize={0.12} />;
  return <>
    <Flat y0={RANGE_TOP} y1={300} h0={-0.02} h1={-0.02} color="#7fae56" /><Flat y0={0} y1={RANGE_TOP} h0={low} h1={-0.02} color="#7fae56" /><Flat y0={-300} y1={0} h0={low} h1={low} color="#7fae56" />
    {stage < 3 && day < 0 && <>
      {string([...corners, corners[0]])}{string([[0, 0], [10, 10]], '#ff9d5c', true)}{string([[10, 0], [0, 10]], '#ff9d5c', true)}{string([[0, 6], [8, 0]], '#6fc3ff')}{string([...house, house[0]])}
      {[...corners, ...house, [0, 6], [8, 0]].map(([x, y]) => <Peg key={x + '-' + y} x={x} y={y} />)}
      {stage === 0 && [[3.4, 3.8, '10.00 m'], [-0.5, 3, '6.00 m'], [4, -0.5, '8.00 m'], [6.8, 6.2, 'both diagonals 14.14 m']].map(([x, y, t]) => <Html key={t} center zIndexRange={[9, 0]} position={W([x, 0.35, y])}><span className="dim">{t}</span></Html>)}
    </>}
    {wind && [['Amihan, NE, Nov to Apr', [8.8, 1.6, 13.2], [7.2, 1.6, 10.9]], ['Habagat, SW, Jun to Sep', [3, 1.2, -2.8], [4.3, 1.2, -0.5]]].map(([t, a, b]) => { const A = V(a), B = V(b), q = new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize()); return <group key={t}>
      <mesh position={A.clone().lerp(B, 0.5)} quaternion={q}><cylinderGeometry args={[0.07, 0.07, A.distanceTo(B), 10]} /><meshStandardMaterial color="#2f8fd8" /></mesh><mesh position={B} quaternion={q}><coneGeometry args={[0.25, 0.7, 16]} /><meshStandardMaterial color="#2f8fd8" /></mesh><Html center zIndexRange={[9, 0]} position={A.clone().lerp(B, 0.5).setY(2.1)}><span className="windtag">{t}</span></Html></group>; })}
    <Html center zIndexRange={[8, 0]} position={W([5, 0.1, 11.4])}><span className="windtag">North ↑</span></Html>
  </>;
}

// Layout day: stakes, strings, paint and holes for one step. New pieces drop in, new strings run out from their first end.
const LINE_H = HOLE.up + 0.04, ORANGE = '#ff6a1f';
function Enter({ at, grow, children }) {
  const ref = useRef(null), { gl, invalidate } = useThree();
  useGSAP(() => { const redraw = () => { gl.shadowMap.needsUpdate = true; invalidate(); }; if (calm()) { redraw(); return; }
    if (grow) gsap.from(ref.current.scale, { x: 0.001, y: 0.001, z: 0.001, duration: 0.8, ease: 'power2.out', onUpdate: redraw }); else gsap.from(ref.current.position, { y: '+=0.7', duration: 0.6, ease: 'bounce.out', onUpdate: redraw }); }, []);
  return <group ref={ref} position={W(at)}>{children}</group>;
}
const Solid = ({ at = [0, 0, 0], size, color }) => <mesh position={at} castShadow receiveShadow><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.85} /></mesh>;
const Note = ({ at, children }) => <Html center zIndexRange={[9, 0]} position={at}><span className="dim">{children}</span></Html>;
function Piece({ i }) {
  const g = p => groundY(p[1]);
  if (i.kind === 'line' || i.kind === 'mark') { const h = p => (i.kind === 'mark' ? g(p) + 0.02 : i.hi ? LINE_H : g(p) + 0.22), A = [i.a[0], h(i.a), i.a[1]], B = [i.b[0], h(i.b), i.b[1]], d = V(B).sub(V(A)), t = i.t ?? 0.5;
    return <Enter at={A} grow><Line points={[[0, 0, 0], d.toArray()]} color={i.kind === 'mark' ? ORANGE : i.c} toneMapped={false} lineWidth={i.kind === 'mark' ? 4 : 3} dashed={!!i.dash} dashSize={0.2} gapSize={0.12} />{i.label && <Note at={d.multiplyScalar(t).toArray()}>{i.label}</Note>}</Enter>; }
  if (i.kind === 'hose') { const [a, b] = [V([i.a[0], 0, i.a[1] - 0.12]), V([i.b[0], 0, i.b[1] - 0.12])], up = LINE_H + 0.32, c = new THREE.CatmullRomCurve3([a.clone().setY(up), a.clone().setY(0.1), a.clone().lerp(b, 0.5).setY(0.03).add(new THREE.Vector3(0, 0, 0.35)), b.clone().setY(0.1), b.clone().setY(up)]);
    return <><mesh><tubeGeometry args={[c, 60, 0.02, 8]} /><meshStandardMaterial color="#58b7f0" transparent opacity={0.8} /></mesh><Line points={[a.clone().setY(LINE_H + 0.14), b.clone().setY(LINE_H + 0.14)]} color="#1668a8" lineWidth={2} dashed dashSize={0.1} gapSize={0.08} />
      <Note at={a.clone().lerp(b, 0.5).setY(LINE_H + 0.2)}>{i.label}</Note></>; }
  const [x, y] = i.at, at = [x, g(i.at), y];
  if (i.kind === 'note') return <Note at={W([x, i.h, y])}>{i.label}</Note>;
  if (i.kind === 'peg') return <Enter at={at}><mesh position={[0, 0.13, 0]} castShadow><cylinderGeometry args={[0.035, 0.03, 0.5, 8]} /><meshStandardMaterial color="#d9b25f" /></mesh><mesh position={[0, 0.39, 0]}><cylinderGeometry args={[0.02, 0.008, 0.05, 6]} /><meshStandardMaterial color="#555" /></mesh></Enter>;
  if (i.kind === 'board') { const q = i.along === 'x' ? 0 : Math.PI / 2, top = LINE_H - at[1];
    return <Enter at={at}><group rotation={[0, q, 0]}>{[-0.28, 0.28].map(k => <mesh key={k} position={[k, top / 2 - 0.06, 0.035]} castShadow><cylinderGeometry args={[0.024, 0.02, top + 0.16, 8]} /><meshStandardMaterial color="#d9b25f" roughness={0.6} /></mesh>)}
      <Solid at={[0, top - 0.045, 0]} size={[0.8, 0.08, 0.022]} color="#b8935f" /><mesh position={[0, top + 0.015, 0]}><cylinderGeometry args={[0.011, 0.005, 0.05, 8]} /><meshStandardMaterial color="#454a50" /></mesh><mesh position={[0, top + 0.002, 0]}><torusGeometry args={[0.011, 0.005, 6, 12]} /><meshStandardMaterial color="#ff2f92" /></mesh></group></Enter>; }
  if (i.kind === 'paint') return <Enter at={[x, at[1] + 0.02, y]} grow><Line points={[[-0.15, 0, -0.15], [0.15, 0, -0.15], [0.15, 0, 0.15], [-0.15, 0, 0.15], [-0.15, 0, -0.15]]} color={ORANGE} lineWidth={5} /><Line points={[[-0.09, 0, 0], [0.09, 0, 0]]} color={ORANGE} lineWidth={4} /><Line points={[[0, 0, -0.09], [0, 0, 0.09]]} color={ORANGE} lineWidth={4} /></Enter>;
  if (i.kind === 'dot') return <Enter at={at}><mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.08, 0.08, 0.02, 14]} /><meshStandardMaterial color={ORANGE} /></mesh></Enter>;
  if (i.kind === 'bob') return <Enter at={at}><Line points={[[0, LINE_H, 0], [0, 0.1, 0]]} color="#ffffff" lineWidth={1.5} /><mesh position={[0, 0.07, 0]} rotation={[Math.PI, 0, 0]} castShadow><coneGeometry args={[0.03, 0.09, 12]} /><meshStandardMaterial color="#8b9299" metalness={0.5} roughness={0.4} /></mesh></Enter>;
  if (i.kind === 'hole') return <Enter at={at}><Solid at={[0, 0.006, 0]} size={[0.34, 0.012, 0.34]} color="#7a5a3a" /><Solid at={[0, 0.012, 0]} size={[HOLE.w, 0.012, HOLE.w]} color="#1c140d" /><mesh position={[0.42, 0.1, -0.1]} castShadow><coneGeometry args={[0.24, 0.22, 12]} /><meshStandardMaterial color="#8d6a45" roughness={1} /></mesh></Enter>;
  if (i.kind === 'foot') return <Enter at={at}><Solid at={[0, 0.01, 0]} size={[0.3, 0.03, 0.3]} color="#b9b4aa" /><Solid at={[0, HOLE.up / 2, 0]} size={[0.2, HOLE.up, 0.2]} color="#c6c1b6" /><mesh position={[0, 0.32, 0]} castShadow><cylinderGeometry args={[0.008, 0.008, 0.26, 6]} /><meshStandardMaterial color="#7b4a32" /></mesh></Enter>;
  return null;
}
function LayoutDay({ o, step }) {
  const items = useMemo(() => layoutDay(o).items, [o]), { gl, invalidate } = useThree();
  useLayoutEffect(() => { gl.shadowMap.needsUpdate = true; invalidate(); }, [step]);
  return items.filter(i => i.from <= step && step <= i.to).map(i => <Piece key={o.key + i.id} i={i} />);
}

const Dims = ({ o }) => dims(o).map(([a, b, t], k) => { const h = p => groundY(p[1]) + 0.05, A = [a[0], h(a), a[1]], B = [b[0], h(b), b[1]], v = a[0] === b[0], tick = (p, s) => (v ? [p[0] + s, p[1], p[2]] : [p[0], p[1], p[2] + s]);
  return <group key={k}>{[[A, B], [tick(A, -0.12), tick(A, 0.12)], [tick(B, -0.12), tick(B, 0.12)]].map((l, j) => <Line key={j} points={l.map(W)} color="#17191c" lineWidth={1.6} depthTest={false} renderOrder={9} />)}
    <Html center zIndexRange={[7, 0]} position={W([(A[0] + B[0]) / 2, 0.05, (A[2] + B[2]) / 2])}><span className="dim">{t}</span></Html></group>; });

const HOME = { at: [5, 0.5, 4.6], r: 15.5 };
// Fly-through stops: [camera, look at], both as plan points.
const PATH = [[[-7, 4.5, -4], [4, 0.5, 5]], [[-3.2, 1.9, 7.2], [2, 0.9, 7.9]], [[0.9, 1.5, 9.6], [4, 0.9, 8.4]], [[4.2, 1.7, 11.6], [4.2, 0.9, 7.6]], [[9.2, 2.4, 11.2], [6.5, 0.9, 7]], [[11.5, 1.7, 3.6], [7, 0.4, 3.6]], [[6.2, 1.5, -1.4], [4.6, 0.8, 6.4]]];

function Rig({ top, focus, onFly, low }) {
  const { camera, size, controls, invalidate } = useThree(), tl = useRef(null), phone = size.width <= 760;
  // Keep the subject clear of the side panel (desktop) or the bottom sheet (phone).
  const dx = phone ? 0 : 173, dy = phone ? size.height * (low && !top ? 0.05 : 0.15) : 0;
  const free = phone ? size.height * 0.64 - 225 : size.height - 270; // height left between the buttons and the stage card in the top plan
  useLayoutEffect(() => {
    camera.setViewOffset(size.width, size.height, dx, dy, size.width, size.height);
    if (top) camera.zoom = Math.min((size.width - 2 * dx) / 12.6, free / 12.6);
    camera.updateProjectionMatrix(); invalidate();
  }, [camera, size, top, dy]);
  useGSAP(() => {
    if (!controls) return;
    tl.current?.kill();
    if (top) { controls.target.set(0, 0, 0); camera.position.set(0, 30, 0); controls.update(); invalidate(); return; }
    const move = () => { controls.update(); invalidate(); }, to = (a, b, { at, ...v }) => { t.to(a, { x: b.x, y: b.y, z: b.z, ...v }, at); };
    const t = tl.current = gsap.timeline({ onUpdate: move, onComplete: focus?.fly && onFly });
    if (focus?.fly) {
      PATH.forEach(([a, b], k) => { const v = calm() ? { duration: 0, at: k * 2.2 } : { duration: 2.4, ease: k ? 'sine.inOut' : 'power2.inOut', at: k * 2.3 }; to(camera.position, V(a), v); to(controls.target, V(b), v); });
      if (calm()) t.to({}, { duration: 2.2 });
    } else {
      const f = focus?.at ? focus : HOME, fit = f === HOME || f.wide ? Math.max(1, (1.22 * size.height) / (size.width - 2 * dx)) : phone ? 1.25 : 1, target = V(f.at);
      const v = { duration: calm() ? 0 : 1.1, ease: 'power3.inOut', at: 0 };
      to(camera.position, target.clone().addScaledVector(new THREE.Vector3(...(f.dir ?? (f === HOME && phone ? [0.3, 0.85, 1] : [0.5, 0.6, 1]))).normalize(), f.r * fit), v); to(controls.target, target, v);
    }
    // A finger or mouse on the scene always wins over the animation.
    const stop = () => { if (t.isActive()) { t.kill(); if (focus?.fly) onFly(); } };
    controls.addEventListener('start', stop);
    return () => controls.removeEventListener('start', stop);
  }, { dependencies: [focus, top, controls, camera], revertOnUpdate: false });
  return null;
}

// Shadows are the costly half of every frame. Redraw them only when the build changes, not for a pecking hen.
function StillShadows({ on }) {
  const { gl, invalidate } = useThree();
  useLayoutEffect(() => { gl.shadowMap.autoUpdate = false; gl.shadowMap.needsUpdate = true; invalidate(); }, [gl, on]);
  return null;
}

export default function Scene({ o, stage, birds, day, low, sel, top, sizes, xray, wind, focus, groups, pick, onFly, paused }) {
  const still = !(birds ? birds.Hens : stage >= 7) || top || paused || calm();
  return <Canvas shadows="percentage" dpr={[1, innerWidth <= 760 ? 1.5 : 2]} frameloop={still ? 'demand' : 'always'} gl={{ alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}>
    {top ? <OrthographicCamera makeDefault position={[0, 30, 0]} near={0.1} far={80} /> : <PerspectiveCamera makeDefault fov={40} position={[14, 14, 20]} near={0.1} far={400} />}
    <OrbitControls makeDefault enableRotate={!top} enableDamping dampingFactor={0.08} maxPolarAngle={1.5} minDistance={1.5} maxDistance={45} />
    <StillShadows on={[o.key, stage, xray, top].join()} />
    <Rig {...{ top, focus, onFly, low }} />
    <fog attach="fog" args={['#fde7c4', 60, 170]} />
    <hemisphereLight args={['#d6ecff', '#7d8a5a', 1.5]} />
    <directionalLight color="#fff0d2" intensity={3.2} position={[9, 14, 7]} castShadow={!top} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.03}>
      <orthographicCamera attach="shadow-camera" args={[-10, 10, 10, -10, 0.5, 45]} />
    </directionalLight>
    <Around {...{ o, stage, wind, day }} />
    {day >= 0 && <LayoutDay o={o} step={day} />}
    <Suspense fallback={<Html center><span className="loading">Loading the 3D plan...</span></Html>}><Model key={o.key} {...{ o, stage, birds, sel, xray }} /></Suspense>
    {sizes && <Dims o={o} />}
    {groups.flatMap(g => g.items).filter(p => day < 0 && p.stage <= stage).map(p => <Html key={p.tag} center zIndexRange={[20, 10]} position={W(p.at)}><MotionConfig reducedMotion="user"><motion.button className={'tag' + (sel === p.tag ? ' on' : '')} aria-label={p.name} initial={{ scale: 0 }} animate={{ scale: sel === p.tag ? 1.25 : 1 }} whileTap={{ scale: 0.9 }} transition={{ type: 'spring', stiffness: 420, damping: 24 }} onClick={() => pick(p)}>{p.tag}</motion.button></MotionConfig></Html>)}
  </Canvas>;
}
