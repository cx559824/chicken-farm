// Layout day and the breeding plan as page sections. Used by the public how-to page and the private companion.
// Public rule applies here too: no prices and no place names. The companion passes its own price column.
import * as P from '../src/plan.js';
import { flockSvg, SERIES } from '../src/chart.js';
import { f, list, table } from './page.mjs';

const L = P.OPTS.lean, day = P.layoutDay(L), W = 360, BG = '#f6f2e7', RED = '#b5342b';
const svg = (h, label, body) => `<svg viewBox="0 0 ${W} ${h}" role="img" aria-label="${label}"><rect width="${W}" height="${h}" fill="${BG}"/>${body}</svg>`;
const t = (x, y, s, a = 'middle') => `<text x="${x}" y="${y}" style="text-anchor:${a}">${s}</text>`;
const ln = (x1, y1, x2, y2, c = '#17191c', w = 2, d = '') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" fill="none" ${d}/>`;
const rc = (x, y, w, h, c, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${e}/>`;
const size = (x1, y1, x2, y2, s) => { const v = x1 === x2, k = s.length * 6.4 + 8; return ln(x1, y1, x2, y2, RED, 1.2) + [[x1, y1], [x2, y2]].map(([x, y]) => (v ? ln(x - 4, y, x + 4, y, RED, 1.2) : ln(x, y - 4, x, y + 4, RED, 1.2))).join('') + `<g transform="translate(${(x1 + x2) / 2} ${(y1 + y2) / 2})"><rect x="${-k / 2}" y="-8" width="${k}" height="15" fill="${BG}"/><text class="dt" y="4">${s}</text></g>`; };

// Top view of one step, from the same list the 3D view draws.
function stepSvg(k) {
  const house = day.steps[k].at !== 'lot', [ox, oy, s] = house ? [1.3, 9.9, W / 5.2] : [-1, 11, W / 12], X = x => (x - ox) * s, Y = y => (oy - y) * s, h = house ? 330 : W;
  const on = day.items.filter(i => i.from <= k && k <= i.to && i.kind !== 'note').sort((a, b) => !!a.label - !!b.label);
  const draw = i => { const [x, y] = i.at ?? [];
    if (i.kind === 'line') { const q = i.t ?? 0.5, x1 = X(i.a[0]), y1 = Y(i.a[1]), x2 = X(i.b[0]), y2 = Y(i.b[1]), w = (i.label ?? '').length * 6.4 + 8, lx = x1 + (x2 - x1) * q, ly = y1 + (y2 - y1) * q;
      return ln(x1, y1, x2, y2, i.c, 2.5, i.dash ? 'stroke-dasharray="7 5"' : '') + (i.label ? `<rect x="${lx - w / 2}" y="${ly - 8}" width="${w}" height="16" rx="3" fill="#fff"/><text class="lb" x="${lx}" y="${ly + 4}">${i.label}</text>` : ''); }
    if (i.kind === 'mark') return ln(X(i.a[0]), Y(i.a[1]), X(i.b[0]), Y(i.b[1]), '#ff6a1f', 3);
    if (i.kind === 'peg') return `<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="#8a6a48" stroke="#fff"/>`;
    if (i.kind === 'dot') return `<circle cx="${X(x)}" cy="${Y(y)}" r="4" fill="#ff6a1f"/>`;
    if (i.kind === 'board') { const [a, b] = i.along === 'x' ? [0.4, 0.05] : [0.05, 0.4]; return rc(X(x - a), Y(y + b), 2 * a * s, Math.max(3, 2 * b * s), '#8a6a48'); }
    if (i.kind === 'paint') return rc(X(x - 0.15), Y(y + 0.15), 0.3 * s, 0.3 * s, 'none', 'stroke="#ff6a1f" stroke-width="3"') + ln(X(x - 0.1), Y(y), X(x + 0.1), Y(y), '#ff6a1f') + ln(X(x), Y(y - 0.1), X(x), Y(y + 0.1), '#ff6a1f');
    return ''; };
  const ground = rc(X(0), Y(10), 10 * s, 10 * s, '#d3e4b5') + (k === 0 ? `<path d="M${X(5)} ${Y(5)}m-30 0h60m-30 -30v60" stroke="#8a6a48" stroke-width="2"/>${t(X(5), Y(3.4), '10 x 10 m, cleared')}` : '');
  return svg(h, `Top view, step ${k + 1}: ${day.steps[k].t}`, ground + on.map(draw).join('') + `<g transform="translate(${W - 14} 20)"><path d="M0 14V-10M-5 -4L0 -12L5 -4" stroke="${RED}" stroke-width="2" fill="none"/><text y="26">N</text></g>`);
}
// Side views, where the top view cannot show the point.
const soil = y => rc(0, y, W, 400, '#cdb98d');
const boardSvg = () => svg(250, 'A string board seen from the front and from the side', soil(170)
  + rc(56, 84, 9, 130, '#c9a04e') + rc(150, 84, 9, 130, '#c9a04e') + rc(38, 92, 140, 18, '#a9805a') + rc(106, 80, 4, 16, '#454a50') + '<circle cx="108" cy="90" r="5" fill="none" stroke="#ff2f92" stroke-width="3"/>'
  + t(108, 70, 'nail, string tied here') + t(108, 128, 'crosspiece, 80 cm') + t(108, 188, 'stakes, 50 to 60 cm,') + t(108, 203, 'half in the ground') + t(108, 240, 'From the front')
  + rc(218, 84, 9, 130, '#c9a04e') + rc(227, 92, 5, 18, '#a9805a') + rc(228, 78, 3, 16, '#454a50') + ln(230, 90, W, 90, '#ff2f92', 2.5) + rc(302, 170, 40, 60, '#f6f2e7', 'stroke="#ff6a1f" stroke-width="2" stroke-dasharray="4 3"') + t(322, 205, 'hole') + size(230, 150, 322, 150, '60 cm') + t(290, 78, 'string') + t(262, 240, 'From the side'));
const hoseSvg = () => svg(210, 'Two boards with a clear hose between them. The water stands at the same height at both ends', soil(160)
  + [60, 300].map(x => rc(x - 4, 70, 8, 120, '#c9a04e')).join('') + '<path d="M44 40V120Q46 152 90 152H270Q314 152 316 120V40" fill="none" stroke="#d6eefb" stroke-width="11"/><path d="M44 80V120Q46 152 90 152H270Q314 152 316 120V80" fill="none" stroke="#2f8fd8" stroke-width="7"/>'
  + ln(20, 80, 340, 80, RED, 1.5, 'stroke-dasharray="6 5"') + t(180, 72, 'the water stands at the same height') + t(180, 98, 'mark both stakes here') + t(180, 142, 'clear hose, no bubbles') + t(180, 24, 'Uneven ground does not matter') + t(180, 200, 'Measure the string height from the marks'));
const holeSvg = foot => svg(270, foot ? 'Section of a finished footing' : 'Section of a hole with the 80 cm stick', soil(110) + rc(130, 110, 60, 120, foot ? '#b9b4aa' : BG) + (foot ? rc(140, 70, 40, 40, '#c6c1b6') + ln(160, 40, 160, 200, '#7b4a32', 4) + '<path d="M160 40q0 -9 8 -9" stroke="#7b4a32" stroke-width="4" fill="none"/>' : rc(156, 70, 7, 160, '#c9a04e'))
  + ln(20, 70, 340, 70, '#ff2f92', 2.5) + t(22, 62, 'string', 'start') + size(110, 110, 110, 230, '60 cm') + size(110, 70, 110, 110, '20') + size(130, 248, 190, 248, '30 cm')
  + (foot ? t(206, 92, 'plinth, 20 x 20 cm', 'start') + t(206, 160, 'concrete footing', 'start') + t(174, 44, 'hooked bar for the post', 'start') : t(206, 160, '80 cm stick:', 'start') + t(206, 176, 'top touches the string', 'start') + t(206, 100, 'finished pad', 'start')));
const reelSvg = () => svg(170, 'A fiberglass reel tape: a case with a crank, a long flat ribbon and a ring at the end', '<circle cx="90" cy="80" r="52" fill="#e5a21a"/><circle cx="90" cy="80" r="38" fill="#fdf6da"/><circle cx="90" cy="80" r="38" fill="none" stroke="#c9b98a" stroke-width="2" stroke-dasharray="1 5"/><circle cx="90" cy="80" r="10" fill="#17191c"/>'
  + ln(90, 80, 118, 50, '#17191c', 6) + '<circle cx="120" cy="48" r="8" fill="#b5342b"/>' + rc(78, 130, 24, 34, '#17191c', 'rx="6"') + rc(90, 124, 226, 10, '#fdf6da', 'stroke="#c9b98a"') + [...Array(21)].map((_, i) => ln(110 + i * 10, 124, 110 + i * 10, i % 5 ? 128 : 132, '#17191c', 1)).join('') + '<circle cx="326" cy="129" r="9" fill="none" stroke="#6c7880" stroke-width="4"/>'
  + t(168, 30, 'crank to wind it back', 'start') + t(215, 114, 'flat ribbon, 30 m, does not rust') + t(300, 158, 'ring goes on the nail') + t(168, 72, 'reel', 'start'));
const knotSvg = () => svg(110, 'A string with a loop and coloured marks at 6, 8, 10 and 14.14 metres', ln(26, 50, 344, 50, '#ff2f92', 3) + '<circle cx="18" cy="50" r="8" fill="none" stroke="#ff2f92" stroke-width="3"/>' + [[6, '6.00'], [8, '8.00'], [10, '10.00'], [14.14, '14.14']].map(([m, s]) => rc(23 + (m / 14.14) * 310, 40, 6, 20, '#1f7fe0') + t(26 + (m / 14.14) * 310 - (m > 14 ? 6 : 0), 78, s)).join('') + t(20, 28, 'loop for the nail', 'start') + t(180, 100, 'coloured thread at each mark, metres from the loop'));
const SIDE = { 6: boardSvg, 9: hoseSvg, 11: () => holeSvg(false), 12: () => holeSvg(true) };
const fig = (s, c) => `<figure>${s}${c ? `<figcaption>${c}</figcaption>` : ''}</figure>`;

const tools = how => P.TOOLS.filter(x => x[0] === how);
export function layoutPart(price) {
  const buy = tools('buy').map(([, n, tl, u, q]) => [`<b>${n}</b>`, tl, u, q, ...(price ? [price(n, q)] : [])]);
  return `<p>Layout is measuring and marking the ground before any digging. Plan one morning with three people for the lot and another for the house. The <a href="./index.html#layout" target="_top">Layout day view in the 3D plan</a> plays these same ${day.steps.length} steps.</p>
<h3>Buy only these three</h3>
${table(['Tool', 'Ask for', 'Used for', 'How many', ...(price ? ['Price'] : [])], buy)}
<h3>Check that you have these</h3>
<p>Most of these are already at home. Lay them out before layout day, and borrow what is missing.</p>
${table(['Tool', 'In Tagalog', 'Used for'], tools('have').map(([, n, tl, u]) => [n, tl, u]))}
<h3>Make these yourself</h3>
${table(['What', 'In Tagalog', 'How'], tools('make').map(([, n, tl, u]) => [n, tl, u]))}
<h3>What a fiberglass reel tape is</h3>
<div class="two">${fig(reelSvg(), 'The ring hooks on the nail in the first stake. You walk away with the reel.')}<div>${list(P.REEL)}</div></div>
<h3>No long tape yet? Use a measured string</h3>
<div class="two">${fig(knotSvg(), 'One string does all the big measurements of the lot.')}<div>${list(P.NO_TAPE, 'ol')}</div></div>
<h3>Where the string is tied</h3>
<p>Not on a stake at the corner, because you dig exactly there. It is tied to a <b>string board</b> (batter board): two stakes with a crosspiece, 60 cm outside the corner. After digging you tie the same string on the same nail and the corner is back.</p>
<div class="two">${fig(boardSvg(), 'One string board. You need eight for the bamboo house, two at each corner.')}<div>${table(['Stake', 'Good', 'Watch out'], [
    ['Split bamboo, 50 to 60 cm', 'Free, from our own clump', 'Cut the point below a node or it splits. Fine for a few weeks.'], ['2 x 2 wood, 50 to 60 cm', 'Easiest to nail the crosspiece to', 'Point it with the bolo.'], ['10 mm rebar, 50 to 60 cm', 'Goes into hard or stony ground', 'Tie the crosspiece with wire, you cannot nail it. Cover the tops with a bottle or a coconut husk, because a fall on one is dangerous.']])}
<p>The nail may stand up on top, or cut a small notch in the crosspiece. Paint the notch, so nobody uses the wrong one.</p></div></div>
<h3>Step by step</h3>
<ol class="steps">${day.steps.map((s, k) => `<li><div><b>${k + 1}. ${s.t}</b><small>${s.tools}</small><p>${s.d}</p></div>${fig((SIDE[k] ?? (() => stepSvg(k)))())}</li>`).join('')}</ol>
<div class="note"><b>Why the diagonals matter.</b> Four sides of 10 m can still lean like a pushed box. Only when both diagonals are equal is every corner square. On a crooked lot the roof sheets will not fit.</div>
<h3>Fence posts and paddocks</h3>
${list(['Fence posts: six equal gaps on each 10 m side, about 1.67 m each, so 24 posts around. Steel pipe posts for the standard build go every 2.50 m.', 'Paddock lines: 3.33 and 6.67 m from the west side, from the south fence up to 5.40 m.', `Slope: with the hose, compare the ground at the north and south ends of the range. For a 2% fall look for about ${Math.round(P.RANGE_TOP * P.SLOPE * 100)} cm over ${P.RANGE_TOP} m.`, 'Legal corners: look for the concrete monuments on the title or tax declaration plan. Phone GPS can be off by several metres, so never place a corner with it.'])}`;
}

const s = P.steady(), y = n => Math.round(s[n] * 12), batch = Math.round(P.PLAN.tray * P.PLAN.hatch), alive = Math.round(batch * P.PLAN.live);
export const chart = (w = 720) => `<figure><div class="legend">${SERIES.map(([, n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div>${flockSvg(P.FLOCK, { w, h: 260 })}<figcaption>Birds on the farm in each month. Month 1 is the start of building.</figcaption></figure>`;
const n0 = v => (Math.round(v) ? String(Math.round(v)) : '');
export const breeding = {
  breed: `<p><b>Raise Rhode Island Red.</b> It is a pure breed, so its chicks grow up like their parents. It lays the most eggs of the three breeds that fit, its young roosters are good to eat, and it is the easiest one to find and sell here.</p>
${table(['', ...P.BREEDS.map(b => (b.pick ? `<span class="pick">Pick</span> ${b.name}` : b.name))], [['Eggs', 'eggs'], ['Meat', 'meat'], ['Sits on eggs', 'sits'], ['Finding birds', 'find'], ['The catch', 'catch']].map(([n, k]) => [n, ...P.BREEDS.map(b => b[k])]), 'cmp')}
<p class="fine">Guide numbers are for full feed and good care. On our range we plan with ${Math.round(P.PLAN.lay * 365)} eggs a hen a year. Weights are from one breeder's growth chart, not a trial. If good Black Australorp chicks are easier to find near us, the same plan works with them.</p>
<h3>Why not breed store chicken or brown layers?</h3>
${list(['<b>Store chicken</b> is a Cobb or Ross broiler. It is a cross of four selected lines that only big companies own. Keep two and breed them, and the chicks come out mixed: slower, uneven, and most lose the fast growth. The parents also grow so heavy that they have trouble walking and mating.', '<b>ISA Brown</b> is a cross too, made for eggs. Her chicks lay less than she does and the roosters are thin.', '<b>So these two are bought every time.</b> They can still earn beside our own flock. Buy ready-to-lay brown hens if eggs sell well, or ten broiler chicks at a time for the freezer, in the brooder and halfway pen between our own hatches. Keep them apart from our birds for the first 14 days.'])}`,
  meat: `<p><b>Tender meat is mostly about age.</b> As a bird gets older, the tissue that holds its muscles together gets tough and no longer melts in the pot. A store chicken is only 5 to 6 weeks old. A native bird is often eaten after 5 months or more.</p>
${table(['Bird', 'Age', 'Live weight', 'How it eats'], [['Store broiler', '5 to 6 weeks', 'about 1.8 kg', 'Very soft, mild'], ['<b>Our young roosters</b>', '<b>13 to 16 weeks</b>', '1.1 to 1.4 kg', 'Tender with a little bite, more taste. Not as soft as a broiler'], ['Our old hens', 'about 2 years', 'about 2.3 kg', 'Tough. For soup and long cooking'], ['Native', '5 months or more', '1 to 1.3 kg', 'Firm to tough']])}
${list(['<b>For the softest meat</b> take them at 12 to 13 weeks. For more meat wait until 16, not longer.', '<b>Give the roosters all the feed they want</b> from week 8, with a grower feed. A hungry bird that runs all day turns lean and firm.', '<b>Keep them calm.</b> Take them at night, no feed for 8 to 12 hours before, water only. Fright makes meat tougher.', '<b>Rest the meat</b> in the fridge for a day before you cook or freeze it. Cooked straight away it is stiff.', '<b>Cook it wet and slow:</b> tinola or adobo on low heat for 45 to 60 minutes. For the grill, use birds under 14 weeks, marinate overnight and split them flat.', '<b>Old hens:</b> two to three hours of gentle simmering, or about 40 minutes in a pressure cooker.'])}`,
  phases: `${table(['Phase', 'When', 'What happens'], P.PHASES.map(p => [`${p.n}. ${p.t}`, p.when, p.d]), 'wk')}
<h3>Test it before any bird comes</h3>
${table(['Test', 'How', 'It passes when'], P.TESTS, 'wk')}
<h3>What breeding adds to the build</h3>
${list([`<b>Brooder</b>, ${f(P.BROODER.x1 - P.BROODER.x0)} x ${f(P.BROODER.y1 - P.BROODER.y0)} m, built with the house. Welded mesh with 1/2 inch holes, solid low walls, a lamp, a locked lid.`, `<b>Halfway pen</b>, ${f(P.HALFWAY.x1 - P.HALFWAY.x0)} x ${f(P.HALFWAY.y1 - P.HALFWAY.y0)} m, for weeks 4 to 8. Fine mesh, because chicks walk through net.`, `<b>Breeding pen with a night box</b> for ${P.PLAN.breeders} hens and one rooster, with a gate to paddock C.`, '<b>Incubator</b> for about 40 eggs, in the family house. One is enough.', '<b>Leg bands</b>, so you always know which family a bird is from.'])}
<h3>Month by month</h3>
${table(['Month', 'What', 'Do this'], P.TODO.map(([w, a, d]) => [w, `<b>${a}</b>`, d]), 'wk')}`,
  life: `${table(['Step', 'Age', 'What to do'], P.LIFE.map(l => [l.t, l.when, l.d]), 'wk')}
<h3>Keep the family healthy</h3>
${list(['<b>Start with chicks from two breeders</b> that are not related, and put a leg band on each. Keep the best young rooster of the smaller group for the hens of the bigger one.', '<b>Bring in one new rooster every year</b> from outside. Keep him apart for 14 days first. If you do not, chicks get weaker with every generation.', '<b>One rooster to 5 to 10 hens.</b> With more hens, more eggs are not fertile.', '<b>Choose breeders with a notebook:</b> the hens that lay most, the sons that grew fastest, and no bird that was ever sick.', '<b>Rhode Island Reds seldom sit on eggs.</b> If one does, let her. She hatches as well as a machine and needs no power.'])}`,
  incubator: `<p><b>One cheap automatic incubator for about 40 eggs is enough.</b> From ${P.PLAN.tray} eggs plan on ${batch} chicks and about ${alive} alive at two months. Half of them are hens. Your first batch may do worse. That is normal, and the notes you keep will show why.</p>
<h3>Check before you pay</h3>
${table(['It must have', 'Why'], P.INCUBATOR.buy)}
<h3>Making a cheap one work</h3>
${list(P.INCUBATOR.run, 'ol')}
<h3>Our 12 V battery as the backup</h3>
${list(P.INCUBATOR.power)}
${table(['Battery label', 'Energy', 'Hours on the 12 V socket', 'Hours through its wall outlet'], P.BATTERIES.map(([n, ah, sh]) => [n, `${ah * 12} Wh`, f(P.batteryHours(ah, sh)), f(P.batteryHours(ah, sh, { ac: true }))]), 'num')}
<p class="fine">Hours are our estimate at 40 W on average. At a steady 80 W they are half of this. Your own test counts more than this table.</p>`,
  flock: `${chart()}
<p>The first ${P.PLAN.chicks} chicks give about ${Math.round(P.PLAN.chicks * P.PLAN.live / 2)} hens. Two home batches fill the house with ${P.PLAN.hens} hens by about <b>month ${P.FULL}</b>. The farm never holds more than ${L.birds} grown birds, because that is what the perches and the night box allow. When young birds join, the oldest hens make room.</p>
${table(['In a normal year after that', 'About'], [['Eggs to eat or sell', `${Math.round(s.eggs / 10) * 10} a month`], ['Eggs in the incubator', `${y('set')} a year, in 2 batches`], ['Chicks hatched', `${y('hatched')} a year`], ['Young roosters for the table', `${y('cocks')} a year`], ['Old hens for soup or sale', `${y('oldHens')} a year`]])}
<details><summary>Show every month</summary>${table(['Month', 'Hens', 'Growing', 'Chicks', 'Eggs to eat or sell', 'Eggs set', 'Young roosters ready', 'Old hens out'], P.FLOCK.map(r => [r.m, n0(r.hens), n0(r.growing), n0(r.chicks), n0(r.eggs), n0(r.set), n0(r.cocks), n0(r.oldHens)]), 'num')}</details>
<p class="fine">Our estimate, and averages, so real months jump around. It assumes ${Math.round(P.PLAN.hatch * 100)}% of the eggs set hatch, ${Math.round(P.PLAN.live * 100)}% of chicks live to two months, and ${Math.round(P.PLAN.lay * 100)} of 100 hens lay on a given day.</p>`,
};
