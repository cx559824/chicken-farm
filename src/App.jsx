import { Component, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import Scene from './Scene.jsx';
import { OPTS, LOOK, MADE_OF, stages, parts, areas, rain, eggsMonth } from './plan.js';

const VIEWS = [
  { name: 'Whole plan' }, { name: 'Night house', at: [4.6, 1.1, 7.4], r: 6 }, { name: 'Range', at: [5, 0.2, 2.8], r: 8 },
  { name: 'Water', at: [6.6, 1, 6.6], r: 5 }, { name: 'Gate side', at: [0.8, 0.8, 7.9], r: 5, dir: [-1, 0.6, 0.5] },
];
const INSIDE = ['P', 'F', 'D', 'J', 'X'];
// Parts best seen from another side than the usual southeast.
const SIDE = { I: [-0.3, 0.3, 1], H: [0.75, 0.22, 1], N: [-0.35, 0.55, -1], G: [-1, 0.6, 0.5], M: [-0.9, 0.8, 0.4], Z: [-1, 0.3, 0.6], P: [0.35, 0.75, 1], F: [-0.3, 0.6, 1], D: [-0.5, 0.6, 1], S: [0.2, 0.35, 1], J: [0.8, 0.1, 1], X: [1.2, 0.75, -0.3], U: [1.4, 0.75, -0.2], O: [0.15, 0.3, 1], Y: [-0.25, 0.55, 1] };
const last = stages().length - 1;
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
  const [stage, setStage] = useState(last);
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
  const a = areas(o), w = rain(o), now = stages(o)[stage];

  useEffect(() => {
    if (!playing) return;
    if (stage >= last) { setPlaying(false); return; }
    const t = setTimeout(() => setStage(stage + 1), 2600);
    return () => clearTimeout(t);
  }, [playing, stage]);
  useEffect(() => { const f = () => setGuide(guideHash()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { // after the text has opened, so all of it scrolls into view
    if (!sel) return;
    const t = setTimeout(() => list.current?.querySelector('.item.on')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 260);
    return () => clearTimeout(t);
  }, [sel]);

  const pick = p => {
    if (sel === p.tag) { setSel(null); return; }
    setSel(p.tag); setView(-1); setPlaying(false);
    if (stage < p.stage) setStage(p.stage);
    setFocus({ at: p.at, r: p.r * 1.5 + 1.5, dir: SIDE[p.tag] });
  };
  const goto = i => { setView(i); setSel(null); setTop(false); setFocus({ ...VIEWS[i] }); };
  const flying = !!focus?.fly;
  const fly = () => { setSel(null); setTop(false); setView(flying ? 0 : -1); setFocus(flying ? { ...VIEWS[0] } : { fly: true }); };
  const toggle = (on, set, label) => <button className={on ? 'blue on' : 'blue'} aria-pressed={on} onClick={() => set(!on)}>{label}</button>;

  return <MotionConfig reducedMotion="user">
    <div id="scene" className={top ? 'top' : ''} role="img" aria-label="3D model of the 100 square metre chicken plan. Every labelled part is also listed in the panel.">
      <Safe><Scene {...{ o, stage, sel, top, wind, focus, groups, pick }} paused={!!guide} onFly={() => goto(0)} sizes={sizes || top} xray={inside || top || INSIDE.includes(sel)} /></Safe>
    </div>
    <motion.header {...enter(0, -20, 0)}>
      <h1>Our Chicken Plan</h1>
      <p>A free-range home for egg hens, built from our own bamboo and coconut fronds. <a href="#guide">How to build it →</a></p>
    </motion.header>
    <motion.nav id="views" aria-label="Views" {...enter(0, -20, 0.08)}>
      {VIEWS.map((v, i) => <button key={v.name} className={!top && view === i ? 'on' : ''} onClick={() => goto(i)}>{v.name}</button>)}
      <button className={flying ? 'on' : ''} onClick={fly}>{flying ? 'Stop flying' : 'Fly through'}</button>
      <span className="gap" />
      {toggle(top, setTop, 'Top plan')}{toggle(sizes, setSizes, 'Sizes')}{toggle(inside, setInside, 'See inside')}{toggle(wind, setWind, 'Winds')}
    </motion.nav>
    <motion.section id="stage" className={top ? 'mini' : ''} aria-label="Construction sequence" {...enter(0, 24, 0.16)}>
      <div className="row">
        <button className="play" onClick={() => { if (!playing && stage >= last) setStage(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Build it'}</button>
        <input type="range" min="0" max={last} step="1" value={stage} aria-label="Building stage" aria-valuetext={now.t}
          onChange={e => { setPlaying(false); setStage(+e.target.value); }} />
      </div>
      <AnimatePresence mode="wait" initial={false}><motion.div key={stage} initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -14 }} transition={{ duration: 0.16 }}>
        <b>{stage + 1}. {now.t}</b> <small>{now.wk}</small>
        <p>{now.d}</p>
      </motion.div></AnimatePresence>
    </motion.section>
    <motion.aside id="panel" ref={list} {...enter(24, 0, 0.12)}>
      <div className="opts" role="group" aria-label="Build option">
        {Object.values(OPTS).map(x => <button key={x.key} className={x.key === opt ? 'on' : ''} aria-pressed={x.key === opt} onClick={() => setOpt(x.key)}>{x.name}<small>{x.hens} hens</small></button>)}
      </div>
      <dl className="nums">
        <div><dt>Night house</dt><Num>{`${a.coop.toFixed(1)} sqm`}</Num></div>
        <div><dt>Eggs a month</dt><Num>{`about ${Math.round(eggsMonth(o) / 10) * 10}`}</Num></div>
        <div><dt>Range for each hen</dt><Num>{`${(a.range / o.hens).toFixed(1)} sqm`}</Num></div>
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
