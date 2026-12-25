import { Component, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import Scene from './Scene.jsx';
import { flockSvg, SERIES } from './chart.js';
import { FLOCK, FULL, LIFE, LOOK, MADE_OF, OPTS, PHASES, PLAN, areas, eggsMonth, layoutDay, parts, rain, stages } from './plan.js';

const VIEWS = [
  { name: 'Whole plan' }, { name: 'Night house', at: [4.6, 1.1, 7.4], r: 6 }, { name: 'Range', at: [5, 0.2, 2.8], r: 8 },
  { name: 'Water', at: [6.6, 1, 6.6], r: 5 }, { name: 'Gate side', at: [0.8, 0.8, 7.9], r: 5, dir: [-1, 0.6, 0.5] },
];
const INSIDE = ['P', 'F', 'D', 'J', 'X'];
// Parts best seen from another side than the usual southeast.
const SIDE = { I: [-0.3, 0.3, 1], H: [0.75, 0.22, 1], N: [-0.35, 0.55, -1], G: [-1, 0.6, 0.5], M: [-0.9, 0.8, 0.4], Z: [-1, 0.3, 0.6], P: [0.35, 0.75, 1], F: [-0.3, 0.6, 1], D: [-0.5, 0.6, 1], S: [0.2, 0.35, 1], J: [0.8, 0.1, 1], X: [1.2, 0.75, -0.3], U: [1.4, 0.75, -0.2], O: [0.15, 0.3, 1], Y: [-0.25, 0.55, 1], Q: [-0.7, 0.8, 0.5], 1: [-0.55, 0.75, 0.7], 2: [-0.6, 1, 0.55], 3: [0.9, 0.7, 0.9], 4: [0.9, 0.35, 0.7], 5: [-0.35, 0.6, 1] };
// The card at the bottom left has four views. Each one is a list of steps with a slider and a play button.
const TABS = [['build', 'Build it', 2600], ['layout', 'Layout day', 5000], ['life', 'Life cycle', 5000], ['flock', 'Flock by month', 900]];
const LOOKS = { lot: { at: innerWidth > 760 ? [3.4, 0, 3] : [5, 0, 4.8], r: innerWidth > 760 ? 16.5 : 14, wide: true, dir: [0.12, 0.95, 1] }, house: { at: [3.8, 0.1, 7.3], r: 5.4, wide: true, dir: [0.35, 0.85, 1] }, board: { at: [2.75, 0.12, 5.95], r: 1.45, wide: true, dir: [0.75, 0.6, 1] } };
const whole = n => Math.round(n), some = (n, one, many) => `${whole(n)} ${whole(n) === 1 ? one : many}`;
const flockText = r => [r.grown + r.chicks < 0.5 ? 'No birds yet. The farm is being built and tested empty.' : [r.hens && some(r.hens, 'hen', 'hens'), r.roosters && '1 rooster', r.growing && `${whole(r.growing)} growing birds`, r.chicks && some(r.chicks, 'chick', 'chicks')].filter(Boolean).join(', ') + '.',
  r.eggs > 0 && `About ${whole(r.eggs / 10) * 10} eggs to eat or sell.`, r.set && `${r.set} eggs go in the incubator.`, r.hatched && `About ${whole(r.hatched)} chicks hatch.`, r.cocks && `${whole(r.cocks)} young roosters are ready for the table.`, r.oldHens >= 1 && `${some(r.oldHens, 'old hen makes', 'old hens make')} room.`].filter(Boolean).join(' ');
const phaseOf = m => PHASES[m < PLAN.arrive ? 0 : m < PLAN.arrive + PLAN.layAge ? 1 : m < PLAN.firstSet + 4 ? 2 : m <= FULL ? 3 : 4].t;
const stepsOf = (mode, o) => ({ build: () => stages(o), layout: () => layoutDay(o).steps.map(s => ({ ...s, wk: s.tools })), life: () => LIFE.map(s => ({ ...s, wk: s.when })), flock: () => FLOCK.map(r => ({ t: `Month ${r.m}`, wk: phaseOf(r.m), d: flockText(r) })) })[mode]();
// How many birds of each kind to show in the bamboo model. In the month view the numbers come from the plan.
function birdsFor(mode, stage, r) {
  if (mode !== 'flock') return { Hens: stage >= 9 ? PLAN.hens : 0, Rooster: stage >= 9 ? 1 : 0, Growing: stage >= 9 ? 9 : 0, Halfway_Chicks: stage >= 9 ? 20 : 0, Chicks: stage === 8 ? PLAN.chicks : mode === 'life' ? 22 : 0 };
  const age = a => whole(r.ages.filter(([x]) => x === a).reduce((n, [, k]) => n + k, 0)), pens = r.m >= PLAN.firstSet; // before the halfway pen stands, chicks stay near the brooder
  return { Hens: whole(r.hens), Rooster: r.roosters, Growing: whole(r.growing), Halfway_Chicks: pens ? age(1) : 0, Chicks: age(0) + (pens ? 0 : age(1)) };
}
const hashMode = () => (TABS.some(([k]) => '#' + k === location.hash) ? location.hash.slice(1) : null);
const enter = (x, y, delay) => ({ initial: { opacity: 0, x, y }, animate: { opacity: 1, x: 0, y: 0 }, transition: { duration: 0.45, delay, ease: 'easeOut' } });
const guideHash = () => (location.hash.startsWith('#guide') ? location.hash.slice(7) || 'top' : null);

// If the model file cannot load, say so instead of showing an empty page.
class Safe extends Component {
  state = {};
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <p className="loading">The 3D model could not load. Please reload the page.</p> : this.props.children; }
}
const Num = ({ children }) => <motion.dd key={children} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>{children}</motion.dd>;

export default function App() {
  const [opt, setOpt] = useState('lean');
  const [mode, setMode] = useState(() => hashMode() ?? 'build');
  const [at, setAt] = useState({ build: stages().length - 1, layout: 0, life: 0, flock: 0 }); // step shown in each view
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState(null);
  const [view, setView] = useState(0);
  const [top, setTop] = useState(false);
  const [sizes, setSizes] = useState(false);
  const [inside, setInside] = useState(false);
  const [wind, setWind] = useState(false);
  const [focus, setFocus] = useState(null);
  const [guide, setGuide] = useState(guideHash); // null, or the section of the companion page to show
  const list = useRef(null);

  const o = OPTS[opt], groups = parts(o), part = groups.flatMap(g => g.items).find(p => p.tag === sel);
  const a = areas(o), w = rain(o), tabs = opt === 'lean' ? TABS : TABS.slice(0, 2);
  const steps = useMemo(() => stepsOf(mode, o), [mode, o]), last = steps.length - 1, step = Math.min(at[mode], last), now = steps[step];
  const full = stages(o).length - 1, row = FLOCK[step];
  const stage = mode === 'build' ? step : mode === 'layout' ? 0 : mode === 'life' ? full : row.m < PLAN.arrive ? 7 : row.m < PLAN.firstSet ? 8 : 9;
  const birds = opt === 'lean' ? birdsFor(mode, stage, row) : null;

  // Move to a step. The layout and life views also move the camera to the place they talk about.
  const show = (m, i, x = o) => {
    setAt(v => ({ ...v, [m]: i })); setTop(false);
    if (m === 'layout') { setSel(null); setView(-1); setFocus({ ...LOOKS[layoutDay(x).steps[i].at] }); }
    if (m === 'life') { const p = parts(x).flatMap(g => g.items).find(q => q.tag === LIFE[i].tag); setSel(p.tag); setView(-1); setFocus({ at: p.at, r: p.r * 1.5 + 1.5, dir: SIDE[p.tag] }); }
  };
  const open = m => { setPlaying(false); setMode(m); if (m === 'build' || m === 'flock') { setSel(null); setAt(v => ({ ...v, [m]: m === 'build' ? full : v[m] })); setView(0); setTop(false); setFocus({ ...VIEWS[0] }); } else show(m, at[m]); };
  useEffect(() => { // autoplay
    if (!playing) return;
    if (step >= last) { setPlaying(false); return; }
    const t = setTimeout(() => show(mode, step + 1), TABS.find(([k]) => k === mode)[2]);
    return () => clearTimeout(t);
  }, [playing, step, mode]);
  useEffect(() => { const f = () => { const m = hashMode(); if (m) open(m); }; f(); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { const f = () => setGuide(guideHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { // after the text has opened, so all of it scrolls into view
    if (!sel) return;
    const t = setTimeout(() => list.current?.querySelector('.item.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 260);
    return () => clearTimeout(t);
  }, [sel]);

  const pick = p => {
    if (sel === p.tag) { setSel(null); return; }
    setSel(p.tag); setView(-1); setPlaying(false);
    if (stage < p.stage || mode === 'layout') { setMode('build'); setAt(v => ({ ...v, build: Math.max(p.stage, mode === 'build' ? stage : 0) })); }
    setFocus({ at: p.at, r: p.r * 1.5 + 1.5, dir: SIDE[p.tag] });
  };
  const goto = i => { setView(i); setSel(null); setTop(false); setFocus({ ...VIEWS[i] }); };
  const flying = !!focus?.fly;
  const fly = () => { setSel(null); setTop(false); setView(flying ? 0 : -1); setFocus(flying ? { ...VIEWS[0] } : { fly: true }); };
  const toggle = (on, set, label) => <button className={on ? 'blue on' : 'blue'} aria-pressed={on} onClick={() => set(!on)}>{label}</button>;

  return <MotionConfig reducedMotion="user">
    <div id="scene" className={top ? 'top' : ''} role="img" aria-label="3D model of the 100 square metre chicken plan. Every labelled part is also listed in the panel.">
      <Safe><Scene {...{ o, stage, birds, sel, top, wind, focus, groups, pick }} low={mode !== 'build'} day={mode === 'layout' ? step : -1} paused={!!guide} onFly={() => goto(0)} sizes={sizes || top} xray={inside || top || INSIDE.includes(sel)} /></Safe>
    </div>
    <motion.header {...enter(0, -20, 0)}>
      <h1>Our Chicken Plan</h1>
      <p>A free-range home for a flock that breeds itself, built from our own bamboo. <a href="#guide">How to build it →</a></p>
    </motion.header>
    <motion.nav id="views" aria-label="Views" {...enter(0, -20, 0.08)}>
      {VIEWS.map((v, i) => <button key={v.name} className={!top && view === i ? 'on' : ''} onClick={() => goto(i)}>{v.name}</button>)}
      <button className={flying ? 'on' : ''} onClick={fly}>{flying ? 'Stop flying' : 'Fly through'}</button>
      <span className="gap" />
      {toggle(top, setTop, 'Top plan')}{toggle(sizes, setSizes, 'Sizes')}{toggle(inside, setInside, 'See inside')}{toggle(wind, setWind, 'Winds')}
    </motion.nav>
    <motion.section id="stage" className={(top ? 'mini ' : '') + mode} aria-label="Step by step" {...enter(0, 24, 0.16)}>
      <div className="tabs" role="group" aria-label="What to show">{tabs.map(([k, n]) => <button key={k} className={mode === k ? 'on' : ''} aria-pressed={mode === k} onClick={() => open(k)}>{n}</button>)}</div>
      <div className="row">
        <button className="play" onClick={() => { if (!playing && step >= last) show(mode, 0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</button>
        <input type="range" min="0" max={last} step="1" value={step} aria-label={tabs.find(([k]) => k === mode)?.[1]} aria-valuetext={now.t}
          onChange={e => { setPlaying(false); show(mode, +e.target.value); }} />
        <span className="count">{step + 1}/{last + 1}</span>
      </div>
      {mode === 'flock' && <><div className="chart" dangerouslySetInnerHTML={{ __html: flockSvg(FLOCK, { month: row.m, w: 410, h: 118 }) }} />
        <div className="key">{SERIES.map(([k, n, c]) => <span key={k}><i style={{ background: c }} />{n}</span>)}</div></>}
      <AnimatePresence mode="wait" initial={false}><motion.div key={mode + (mode === 'flock' ? '' : step)} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.16 }}>
        <b>{mode === 'flock' ? now.t : `${step + 1}. ${now.t}`}</b> <small>{now.wk}</small>
        <p>{now.d}</p>
      </motion.div></AnimatePresence>
    </motion.section>
    <motion.aside id="panel" ref={list} {...enter(24, 0, 0.12)}>
      <div className="opts" role="group" aria-label="Build option">
        {Object.values(OPTS).map(x => <button key={x.key} className={x.key === opt ? 'on' : ''} aria-pressed={x.key === opt} onClick={() => { setOpt(x.key); setSel(null); setPlaying(false); setAt(v => ({ ...v, build: stages(x).length - 1, layout: 0 })); if (mode !== 'layout' || x.key !== opt) setMode('build'); }}>{x.name}<small>{x.hens} hens{x.key === 'lean' ? ', self-breeding' : ', bought'}</small></button>)}
      </div>
      <dl className="nums">
        <div><dt>Night house</dt><Num>{`${a.coop.toFixed(1)} sqm`}</Num></div>
        <div><dt>Eggs a month</dt><Num>{`about ${Math.round(eggsMonth(o) / 10) * 10}`}</Num></div>
        <div><dt>Range for each bird</dt><Num>{`${(a.range / o.birds).toFixed(1)} sqm or more`}</Num></div>
        <div><dt>Water a day</dt><Num>{`up to ${Math.round(w.needHigh)} L`}</Num></div>
      </dl>
      {opt === 'lean' && <><h2>Made of</h2><ul className="made">{MADE_OF.map(([k, n, d]) => <li key={k}><i style={{ background: LOOK[k] }} /><span><b>{n}</b> {d}</span></li>)}</ul></>}
      {groups.map(g => <div key={g.group}><h2>{g.group}</h2>
        {g.items.map(p => <button key={p.tag} className={'item' + (sel === p.tag ? ' on' : '')} aria-expanded={sel === p.tag} onClick={() => pick(p)}>
          <i>{p.tag}</i><span>{p.name}<AnimatePresence initial={false}>{sel === p.tag && <motion.em initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>{part.d}</motion.em>}</AnimatePresence></span></button>)}
      </div>)}
      <p className="note"><a href={`./${o.model}`} download>Download this 3D model</a></p>
    </motion.aside>
    <div id="hint">Drag to turn · scroll or pinch to zoom · right-drag to move · tap a label to learn more</div>
    <AnimatePresence>{guide && <motion.div id="guide" key="guide" role="dialog" aria-label="How to build it" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
      <div className="bar"><a href="#plan">← 3D plan</a><a href="./howto.html">Open on its own page</a></div>
      <iframe title="How to build it" src={`./howto.html?app#${guide}`} />
    </motion.div>}</AnimatePresence>
  </MotionConfig>;
}
