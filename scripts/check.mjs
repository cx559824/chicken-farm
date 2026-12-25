// Self-check of the public plan: geometry, model files and privacy. Run: npm run check
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as P from '../src/plan.js';

const root = new URL('../', import.meta.url), near = (x, y, e = 0.05) => Math.abs(x - y) <= e;
assert(P.COOP.y1 + P.overhang < P.LOT.d, 'north eave stays inside the lot');
assert(P.eaveH > 1.9, 'head room at the eave');
const items = P.MATERIALS.flatMap(g => g.items), qty = (part, o) => items.find(i => i[0].includes(part))[o.key === 'lean' ? 2 : 3];
// Bamboo build: every piece fits a pole, the pole count is not below the bare metres, and the wire and net reach all the way round.
const wall = 2 * (P.OPTS.lean.x1 - P.COOP.x0 + P.COOP.y1 - P.COOP.y0), L = P.OPTS.lean;
for (const c of Object.values(P.CUTS)) { const m = c.round.reduce((t, [, len, n]) => t + len * n, 0); assert(c.round.every(([, len]) => len <= P.POLE)); assert(P.poles(c) >= m / P.POLE && P.poles(c) <= (m / P.POLE) * 1.6 + 6, 'pole count'); }
assert.equal(P.poles({ round: [['a', 4, 1], ['b', 2, 2], ['c', 3, 1]], split: [['s', 13, 2]] }), 4, 'cutting sum');
assert(qty('Welded mesh', L) >= wall, 'mesh goes round the house'); assert(qty('Chicken wire, 1 in', L) * 0.9 >= wall * (P.COOP.plate - 0.6) + 2 * 0.5 * 2.4 * (P.ridgeH - P.COOP.plate), 'wire reaches the roof');
assert(qty('Plastic poultry net', L) * 50 >= 40 + 23, 'net covers boundary and dividers'); assert(P.concrete().m3 > 0.35 && P.concrete().m3 < 0.45);
// Our own trees: every free line is a real line, bananas stand inside paddock A, and no coconut crown reaches over the lot.
for (const n of Object.keys(P.OWN)) assert(items.find(i => i[0] === n)?.[2] > 0, 'own material ' + n);
assert(P.BANANAS.every(([x, y]) => x > 0.5 && x < P.DIVIDERS[0] - 0.5 && y > 0.5 && y < P.RANGE_TOP - 0.5), 'bananas in paddock A');
for (const [x, y] of P.COCONUTS) assert(Math.hypot(x - Math.min(10, Math.max(0, x)), y - Math.min(10, Math.max(0, y))) >= P.CLEAR, 'coconut tree too close');
// Breeding: the flock fits the perches, the brooder fits a batch, the pens stay in the lot and apart, and the house does fill up.
assert(P.FULL && P.FLOCK.every(r => r.grown <= L.birds + 0.01) && Math.max(...P.FLOCK.map(r => r.eggs)) < L.hens * 0.7 * 31, 'flock projection');
const size = r => (r.x1 - r.x0) * (r.y1 - r.y0), pens = [P.SICK, P.BROODER, P.HALFWAY, P.BREED_PEN];
assert(P.PLAN.tray * P.PLAN.hatch / size(P.BROODER) <= 15 && P.PLAN.chicks / size(P.BROODER) <= 15, 'brooder room');
pens.forEach((a, i) => { assert(a.x0 > 0 && a.x1 < 10 && a.y0 > 0 && a.y1 < 10); pens.slice(i + 1).forEach(b => assert(a.x1 <= b.x0 || b.x1 <= a.x0 || a.y1 <= b.y0 || b.y1 <= a.y0, 'pens overlap')); });
assert.equal(P.batteryHours(20, 0.5), 3, 'battery sum: 20 Ah x 12 V x half / 40 W'); assert.equal(P.TOOLS.filter(t => t[0] === 'buy').length, 3, 'three tools to buy');
for (const o of Object.values(P.OPTS)) for (const i of P.layoutDay(o).items) { const m = i.label && /^([\d.]+) m$/.exec(i.label); if (m && i.a) assert(near(Math.hypot(i.a[0] - i.b[0], i.a[1] - i.b[1]), +m[1], 0.006), 'layout label ' + i.label); }
for (const o of Object.values(P.OPTS)) {
  const a = P.areas(o), r = P.rain(o), ro = o.roosts, ne = o.nests, parts = P.parts(o).flatMap(g => g.items);
  assert(near(a.A + a.B + a.C + a.apron + a.coop + a.compost + a.service, 100), 'areas add up to 100 sqm');
  assert(near(o.x1 - P.COOP.x0, o.bays * 2.4) && near(o.roofX1 - o.roofX0, o.sheets * 0.76), `${o.key} bays and roof sheets`);
  for (const s of P.standards(o)) { assert(s.ok, `${o.key} ${s.name}: ${s.value}`); console.log(o.key.padEnd(5), s.name.padEnd(38), s.value.toFixed(2), s.unit, '|', s.rule); }
  assert(ro.x0 + (ro.n - 1) * ro.step < o.x1 && ne.x0 + ne.cols * ne.size < o.x1 && o.popholes.at(-1) + 1 <= o.x1, `${o.key} fit-out is inside the walls`);
  assert(ro.y0 + ro.len <= P.COOP.y1, 'perches fit the depth');
  assert(r.driestPerDay > r.needHigh, `${o.key} south roof covers the driest average month`);
  for (const [f, t, label] of P.dims(o)) assert(near(Math.hypot(t[0] - f[0], t[1] - f[1]), parseFloat(label), 0.01), `dim ${label}`);
  if (o.key === 'std') assert.equal(qty('pullets', o), o.hens); assert(o.key === 'lean' ? qty('Used GI', o) >= o.sheets * 2 : qty('Corrugated', o) === o.sheets * 2, 'roof sheets');
  assert(!parts.some(p => /undefined|NaN/.test(p.d)));
  // The exported model must hold every labelled part at its stage, and the right number of hens.
  const b = readFileSync(new URL('public/' + o.model, root)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const groups = j.nodes.filter(n => n.extras?.stage !== undefined), first = {};
  for (const g of groups) if (g.extras.tag) first[g.extras.tag] = Math.min(first[g.extras.tag] ?? 9, g.extras.stage);
  for (const p of parts) assert(first[p.tag] <= p.stage, `${o.model} is missing part ${p.tag}. Run npm run model`);
  assert.equal(groups.find(g => g.name === 'Hens').children.length, o.hens, `${o.model} hens. Run npm run model`);
}
// Nothing private may reach the repository or the site: no money, and none of the words in private/words.txt (place names and the like).
// That list is itself private, so a fresh clone or the publishing job checks for money only. Run this here before every push.
const list = new URL('private/words.txt', root), words = existsSync(list) ? readFileSync(list, 'utf8').split('\n').filter(Boolean) : [];
const SECRET = new RegExp(['\u20b1', '\\bpesos?\\b', '\\bphp ?\\d', '\\bpayback\\b', ...words].join('|'), 'i'), self = 'scripts/check.mjs';
const tracked = execSync('git ls-files --cached --others --exclude-standard', { cwd: root, encoding: 'utf8' }).split('\n').filter(f => f && existsSync(new URL(f, root)));
assert(!tracked.some(f => /^(private|dist|node_modules)\//.test(f)), 'a private or built file is tracked by git');
const built = existsSync(new URL('dist/', root)) ? readdirSync(new URL('dist/', root), { withFileTypes: true, recursive: true }).filter(e => e.isFile()).map(e => `${e.parentPath}/${e.name}`) : [];
const files = [...tracked.map(f => new URL(f, root).pathname), ...built];
// Pictures hold no text. Of a model, read the JSON part with all its names.
const text = p => { if (p.endsWith('.jpg')) return ''; const b = readFileSync(p); return (p.endsWith('.glb') ? b.subarray(20, 20 + b.readUInt32LE(12)) : b).toString('utf8'); };
for (const p of files) { const s = p.endsWith(self) ? text(p).replace(/^const SECRET.*$/m, '') : text(p), hit = s.match(SECRET); assert(!hit, `private text "${hit?.[0]}" in ${p}`); assert(p.includes('/assets/') || !s.includes('\u2014'), `em dash in ${p}`); }
console.log(`All public checks passed, ${files.length} files clean of private text${words.length ? '' : ' (money only, no private word list here)'}.`);
