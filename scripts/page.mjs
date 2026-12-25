// Shared by the public how-to page and the private companion: drawings, tables, page style and the text both need.
// Public rule applies here too: no prices and no place names.
import * as P from '../src/plan.js';

const L = P.OPTS.lean, S = P.OPTS.std;
export const f = (v, n = 1) => v.toFixed(n);
export const table = (head, rows, cls = '') => `<div class="scroll"><table class="${cls}"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
export const list = (items, tag = 'ul') => `<${tag}>${items.map(x => `<li>${x}</li>`).join('')}</${tag}>`;

function planSvg(o) {
  const k = 56, m = 62, X = x => m + x * k, Y = y => m + (10 - y) * k, size = 10 * k + 2 * m;
  const box = (x0, x1, y0, y1, c, extra = '') => `<rect x="${X(x0)}" y="${Y(y1)}" width="${(x1 - x0) * k}" height="${(y1 - y0) * k}" fill="${c}" ${extra}/>`;
  const txt = (x, y, s, c = '') => `<text x="${X(x)}" y="${Y(y)}" class="${c}">${s}</text>`;
  const [d1, d2] = P.DIVIDERS, a = P.areas(o), A = P.APRON, C = P.COMPOST, H = P.COOP, n = o.nests;
  const dim = ([p, t, s]) => { const v = p[0] === t[0], x = (X(p[0]) + X(t[0])) / 2, y = (Y(p[1]) + Y(t[1])) / 2;
    return `<path class="d" d="M${X(p[0])} ${Y(p[1])}L${X(t[0])} ${Y(t[1])}${[p, t].map(e => (v ? `M${X(e[0]) - 5} ${Y(e[1])}h10` : `M${X(e[0])} ${Y(e[1]) - 5}v10`)).join('')}"/><g transform="translate(${x} ${y})${v ? ' rotate(-90)' : ''}"><rect x="${-s.length * 3.4 - 3}" y="-8" width="${s.length * 6.8 + 6}" height="15" fill="#f6f2e7"/><text class="dt" y="4">${s}</text></g>`; };
  return `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Scaled top plan, ${o.name} option"><rect width="${size}" height="${size}" fill="#f6f2e7"/>
  ${box(0, 10, P.RANGE_TOP, 10, '#e2d6b8')}${box(0, d1, 0, P.RANGE_TOP, '#c5dba6')}${box(d1, d2, 0, P.RANGE_TOP, '#d3e4b5')}${box(d2, 10, 0, P.RANGE_TOP, '#a9c98a')}
  ${box(A.x0, A.x1, A.y0, A.y1, '#ead9a8', 'stroke="#8a6a48"')}${box(3, 4.1, 5.55, 6.15, '#c9a876')}
  ${box(H.x0, o.x1, H.y0, H.y1, '#fff', 'stroke="#17191c" stroke-width="3"')}${box(o.roofX0, o.roofX1, H.y0 - P.overhang, H.y1 + P.overhang, 'none', 'stroke="#17191c" stroke-dasharray="7 5"')}
  ${box(n.x0, n.x0 + n.cols * n.size, H.y1, H.y1 + 0.36, '#b8935f')}
  ${[...Array(o.roosts.n)].map((_, i) => `<path d="M${X(o.roosts.x0 + i * o.roosts.step)} ${Y(o.roosts.y0)}V${Y(o.roosts.y0 + o.roosts.len)}" stroke="#8a6a48" stroke-width="3"/>`).join('')}
  ${o.feeders.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="9" fill="#c8342b"/>`).join('')}
  ${o.popholes.map(x => box(x, x + 1, H.y0 - 0.06, H.y0 + 0.06, '#e5a21a')).join('')}
  ${box(C.x0, C.x1, C.y0, C.y1, '#8a6a48')}<circle cx="${X(o.drumX)}" cy="${Y(7)}" r="${0.29 * k}" fill="#2f6fb5"/>${box(8.2, 9.8, 8.5, 9.7, '#fff', 'stroke="#8a6a48" stroke-width="2"')}<circle cx="${X(1.5)}" cy="${Y(9.35)}" r="${0.27 * k}" fill="#59636c"/>${box(0.4, 0.85, 7.6, 8.2, '#6fb7d8')}
  ${box(0.7, 9.8, 0.14, 0.4, '#7fb0b5')}<circle cx="${X(0.45)}" cy="${Y(0.4)}" r="17" fill="#8d8f8a"/>
  ${[d1, d2].map(x => `<path d="M${X(x)} ${Y(0)}V${Y(A.y0)}" stroke="#6b5a3f" stroke-width="2" stroke-dasharray="3 3"/>`).join('')}
  <path d="M${X(0)} ${Y(P.GATE.y0)}V${Y(0)}H${X(10)}V${Y(10)}H${X(0)}V${Y(P.GATE.y1)}" fill="none" stroke="#17191c" stroke-width="3"/><path d="M${X(0)} ${Y(P.GATE.y0)}L${X(-0.75)} ${Y(8.1)}" stroke="#c8342b" stroke-width="3"/>
  ${P.dims(o).map(dim).join('')}
  ${txt(1.5, 1.9, `Paddock A ${f(a.A)} sqm`)}${txt(5, 1.9, `Paddock B ${f(a.B)} sqm`)}${txt(8.4, 4.6, `Paddock C ${f(a.C)} sqm`)}${txt(8.9, 1.12, 'Compost', 'w')}${txt(5.9, 5.8, 'Dry apron')}${txt(3.55, 5.78, 'Dust bath')}${txt(9, 9.02, 'Sick pen')}${txt(1.5, 8.85, 'Feed drum')}${txt(o.drumX, 7.4, 'Rain drum')}${txt(1.35, 7.85, 'Footbath')}${txt((H.x0 + o.x1) / 2, 6.6, 'Night house')}${txt(n.x0 + n.cols * n.size / 2, 8.9, 'Nests')}${txt(5, 0.5, 'Drain, falls west')}
  <g transform="translate(${size - 22} 24)"><path d="M0 18V-14M-6 -6L0 -16L6 -6" class="d" stroke-width="2"/><text y="32">N</text></g></svg>`;
}
function sectionSvg() {
  const k = 104, X = y => 40 + (10.3 - y) * k * 1, Y = h => 345 - h * k, H = P.COOP, ov = P.overhang, mid = (H.y0 + H.y1) / 2; // north on the left, seen from the east... west wall removed
  const ln = (a, b, w = 3, c = '#17191c', d = '') => `<path d="M${X(a[0])} ${Y(a[1])}L${X(b[0])} ${Y(b[1])}" stroke="${c}" stroke-width="${w}" ${d}/>`;
  const rc = (y0, y1, h0, h1, c, e = '') => `<rect x="${X(y1)}" y="${Y(h1)}" width="${(y1 - y0) * k}" height="${(h1 - h0) * k}" fill="${c}" ${e}/>`;
  const t = (y, h, s, a = 'middle') => `<text x="${X(y)}" y="${Y(h)}" text-anchor="${a}">${s}</text>`;
  const vd = (y, a, b, s) => ln([y, a], [y, b], 1.2, '#b5342b') + ln([y - 0.05, a], [y + 0.05, a], 1.2, '#b5342b') + ln([y - 0.05, b], [y + 0.05, b], 1.2, '#b5342b') + `<g transform="translate(${X(y)} ${Y((a + b) / 2)}) rotate(-90)"><rect x="-22" y="-8" width="44" height="15" fill="#f6f2e7"/><text class="dt" y="4">${s}</text></g>`;
  const hd = (h, a, b, s) => ln([a, h], [b, h], 1.2, '#b5342b') + ln([a, h - 0.05], [a, h + 0.05], 1.2, '#b5342b') + ln([b, h - 0.05], [b, h + 0.05], 1.2, '#b5342b') + `<g transform="translate(${X((a + b) / 2)} ${Y(h)})"><rect x="-22" y="-8" width="44" height="15" fill="#f6f2e7"/><text class="dt" y="4">${s}</text></g>`;
  return `<svg viewBox="0 0 640 460" role="img" aria-label="Section through the night house, north on the left"><rect width="640" height="460" fill="#f6f2e7"/>
  ${rc(4.4, 10.6, -1.1, 0, '#cdb98d')}${rc(H.y0, H.y1, 0, 0.14, '#a58a63')}${rc(H.y0, H.y1, 0.14, 0.22, '#e8cf8c')}
  ${[H.y0, H.y1].map(y => rc(y - 0.15, y + 0.15, -0.6, 0.15, '#9c978c') + rc(y - 0.05, y + 0.05, 0.15, H.plate, '#8a6a48')).join('')}
  ${rc(H.y0, H.y1, H.plate - 0.05, H.plate + 0.04, '#8a6a48')}${ln([H.y0 - ov, P.eaveH], [mid, P.ridgeH], 6, '#6c7880')}${ln([H.y1 + ov, P.eaveH], [mid, P.ridgeH], 6, '#6c7880')}
  ${[H.y0, H.y1].map(y => ln([y, 0.2], [y, H.plate], 1.5, '#fff', 'stroke-dasharray="4 4"')).join('')}
  ${ln([6.55, P.OPTS.lean.roosts.h], [8.65, P.OPTS.lean.roosts.h], 6, '#b8935f')}${rc(H.y1 + 0.05, H.y1 + 0.41, 0.5, 1.2, '#b8935f')}${ln([H.y1 + 0.02, 1.34], [H.y1 + 0.48, 1.2], 4, '#7b5a3a')}
  <circle cx="${X(H.y0 - ov - 0.05)}" cy="${Y(P.eaveH)}" r="6" fill="#2f6fb5"/>${rc(P.APRON.y0, P.APRON.y1, 0, 0.04, '#ead9a8')}
  ${vd(9.98, 0, P.eaveH, f(P.eaveH, 2))}${vd(mid, H.plate + 0.05, P.ridgeH, f(P.ridgeH - H.plate, 2))}${vd(6.15, 0, H.plate - 0.1, '2.40')}${vd(6.9, 0.2, 0.6, '0.40')}${vd(9.35, 0.5, 1.2, '0.70')}${vd(5.95, -0.6, 0, '0.60')}
  ${hd(-0.8, H.y0, H.y1, '2.40')}${hd(-0.8, H.y1, H.y1 + ov, f(ov, 2))}${hd(-0.8, H.y0 - ov, H.y0, f(ov, 2))}
  ${t(7.6, 0.72, 'Perch')}${t(9.03, 1.45, 'Nests')}${t(7.6, 1.6, 'Open mesh on both long sides')}${t(7.6, 0.28, '')}${t(8.35, 2.98, 'GI roof, 22 degrees', 'end')}${t(5.0, 2.1, 'Gutter')}${t(5.85, 0.1, 'Apron')}${t(10.2, -0.35, 'North', 'start')}${t(4.75, -0.35, 'South')}</svg>`;
}
export const part = {
  bamboo: `<p><b>Yes, it works, and it is a normal way to build here.</b> One rule makes it safe: <b>net is for the day, metal wire is for the night.</b> Plastic net on the boundary and the paddocks is fine, because the hens are inside the house after dark. The night house itself needs metal wire on every wall.</p>
<h3>What stops what</h3>
${table(['', 'Plastic (PE) poultry net', 'Fishing net', 'GI chicken wire, 1 in', 'Welded mesh, 1/2 in'], [
  ['Hens getting out', 'Yes', 'Yes, if tight', 'Yes', 'Yes'], ['Hawks', 'Yes, over the top or as a side fence', 'Yes, overhead only', 'Yes', 'Yes'], ['Cats', 'Slows them', 'No', 'Yes', 'Yes'], ['Dogs', 'No, they tear it or go under', 'No', 'Slows them. Needs a skirt', 'Yes, with a skirt'], ['Musang', 'No, it bites and climbs', 'No', 'Mostly, if tight and closed at the top', 'Yes'], ['Rats', 'No, they chew it', 'No', 'No, they fit through', 'Yes'], ['Snakes', 'No', 'No, and they get caught in it', 'No', 'Large ones only. Small ones need 1/4 in or less'],
  ['In the sun', 'Brittle in about 2 to 3 years', 'Often already weak', 'Rusts in some years', 'Rusts in some years']])}
<p class="fine">Mesh sizes for rats and snakes come from wildlife control guides. The rest of this table is our judgement. We found no test of plastic net against dogs, musang or rats, so we treat it as no protection.</p>
<p><b>Skip used fishing net,</b> except stretched tight overhead. Hens catch feet and necks in it.</p>
<h3>Where metal wire stays</h3>
${list(['<b>Bottom 60 cm of the night house:</b> welded 1/2 inch mesh.', '<b>A 30 cm skirt</b> of the same mesh, bent outward flat on the ground and covered with soil and stones. One strip 90 cm wide does both.', '<b>From 60 cm up to the roof,</b> and in both gables: 1 inch chicken wire.', '<b>On the boundary,</b> five split bamboo strips close the bottom 60 cm behind the net. Change that to wire first on the side where dogs pass.'])}
<h3>Choosing and treating the bamboo</h3>
${list(['<b>Kind:</b> kawayan tinik for posts, plates and rafters. It has the thickest wall. Bolo or bayog are good second choices. Keep thin-walled buho for light strips and slats only.', '<b>Age:</b> 3 to 4 years. Mature poles are dull green with grey patches and no leaf sheaths. Young poles are bright green, full of sugar, and beetles eat them.', '<b>Season:</b> cut in the dry months.', '<b>Mix:</b> 4 kg boric acid and 6 kg borax in 200 litres of water, a 5% soak. Hot water dissolves it faster. Wear gloves.', '<b>Soak:</b> within a few days of cutting, stand the poles up, knock a long bar through every inside wall except the lowest, fill them from the top and keep them topped up for 2 weeks. Do seven poles at a time and pour the liquid into the next batch.', '<b>Dry:</b> 3 to 4 weeks in the shade, off the ground, turned now and then.', '<b>No money for borax?</b> Soak the poles under running water for a month or more. It washes out some of the sugar. It helps against beetles, not against rot.'], 'ol')}
<div class="note warn"><b>Do not mix it in the rain drum</b> that the hens will drink from. Keep the liquid away from children, animals, fish ponds and the vegetable beds.</div>
<h3>How long it lasts</h3>
${table(['Where the bamboo is', 'About how long'], [['Touching soil, not treated', '1 to 3 years'], ['Under a roof, not treated', '4 to 6 years'], ['Under a roof, treated and kept dry', '10 years or more'], ['Outside in the rain', '1 to 3 years. Rain washes borax out, so treating it is wasted money']])}
<h3>Joints</h3>
${list(['Cut every end just past a node, never in the hollow between two.', '<b>Post to plate:</b> cut a saddle (fish mouth) in the post top, lay the plate in it, drill, put a 10 mm bolt through, then lash with cord in a figure of eight.', '<b>At bolts,</b> fill that hollow with mortar through a small hole, so the bolt cannot crush the wall.', '<b>Always drill.</b> A nail in bare bamboo splits it.', '<b>Braces</b> in every corner, both ways, or the house folds sideways.', 'Tighten every lashing after one month, when the bamboo has shrunk, and again each June.'])}
<h3>The cement, all of it</h3>
${table(['Where', 'Size', 'Concrete'], [['Four post footings', '30 x 30 x 60 cm each', '0.22 m3'], ['Four plinths on top', '20 x 20 x 20 cm each', '0.03 m3'], ['Slab under the perches', `${f(P.SLAB.x1 - P.SLAB.x0)} x ${f(P.SLAB.y1 - P.SLAB.y0)} m, 5 cm thick`, `${f((P.SLAB.x1 - P.SLAB.x0) * (P.SLAB.y1 - P.SLAB.y0) * P.SLAB.t, 2)} m3`], ['<b>Total</b>', '1 cement, 2 sand, 4 gravel', `<b>${f(P.concrete().m3, 2)} m3: ${P.concrete().bags} bags of 40 kg, ${f(P.concrete().sand, 2)} m3 sand, ${f(P.concrete().gravel, 2)} m3 gravel</b>`]])}
<p>Leave the slab out and the floor still works on tamped earth and deep rice hull. The footings are the part you cannot skip.</p>
<h3>Roof: used GI, nipa or cogon?</h3>
${table(['', 'Used GI sheets', 'Nipa', 'Cogon'], [['Lasts', 'Depends on the sheet. Refuse holes and flaking rust', '1 to 5 years', 'About 1 year if thin, 8 to 15 if thick, bundled and steep'], ['Heat', 'Hot. Leave a gap at the ridge, or lay fronds on top', 'Cool', 'Cool'], ['Rainwater for the hens', 'Clean after the first flush', 'Brown and dirty', 'Brown and dirty'], ['Rats, snakes, fire', 'Low risk', 'They nest in it, and it burns', 'They nest in it, and it burns'], ['In a storm', 'Holds if tied. A loose sheet is dangerous', 'Tears off in pieces', 'Tears off in pieces']], 'cmp')}
<p><b>Use the used GI.</b> The roof also collects the drinking water. Pick nipa only if it is nearly free, make the roof steeper, and get water from somewhere else.</p>
<h3>Tying down a light house</h3>
${list([`Four footings weigh about ${Math.round(P.footingKg(L) / 10) * 10} kg. A 100 kph gust can lift the roof with about ${Math.round(P.uplift(100) / 100) / 10} tonnes. Weight alone does not hold it.`, '<b>One chain:</b> purlin, rafter, plate, post, footing bar, joined with doubled tie wire at every step.', '<b>Two ropes over the roof</b> to four anchors. Each anchor is a stone or block the size of a rice cooker, tied and buried 60 cm deep.', '<b>Curtain up, sides open.</b> Wind should blow through, not push.', '<b>Even so, this house will not survive a strong typhoon.</b> Move the hens at Signal 2. Bamboo is quick to rebuild, a flock is not.'])}
`,
  figs: `<div class="two"><figure>${planSvg(L)}<figcaption>Bamboo and net: one 2.4 m bay, 24 hens. Metres.</figcaption></figure><figure>${planSvg(S)}<figcaption>Standard: two bays, 36 hens. Same lot, same fence line.</figcaption></figure></div>
<figure class="mid">${sectionSvg()}<figcaption>Section through the house, looking east. Sizes are the same for both builds. Bamboo posts stand on a 20 cm plinth.</figcaption></figure>
`,
  why: `<h3>Why it is drawn this way</h3>
${list([`<b>Long side east to west.</b> The low morning and evening sun hits the short ends only. The open north and south walls face the two seasonal winds.`, `<b>Roof reaches ${f(P.overhang, 2)} m past the walls.</b> Rain stays off the bedding, and the hens get a dry strip outside.`, '<b>Three paddocks, two open.</b> Every two weeks one closes to regrow. Resting ground also breaks the worm cycle.', '<b>Compost at the low corner.</b> Dirty water runs away from the drum and the house. Keep it well away from any well, including a neighbour\'s.', '<b>Posts stand on concrete.</b> Bamboo or coco lumber that touches soil can rot within a year or two.'])}
`,
  stds: `${table(['Rule', 'Limit', 'Bamboo, 24 hens', 'Standard, 36 hens'], P.standards(L).map((s, k) => { const z = P.standards(S)[k], c = v => `${Number.isInteger(v.value) ? v.value : f(v.value, 2)} ${v.unit} <span class="${v.ok ? 'ok' : 'bad'}">${v.ok ? 'meets' : 'fails'}</span>`; return [s.name, s.rule, c(s), c(z)]; }))}`,
  more: `<p>So why not more hens? Range is the limit. With one paddock resting, 36 hens already use 0.88 of the 1 hen per square metre allowed. About 40 is the ceiling on this lot.</p>`,
  survey: `${list([
  '<b>Find the legal corners.</b> Look for the concrete monuments on the title or tax declaration plan. Phone GPS can be off by several metres, so use it to record the location, never to place a corner.',
  '<b>Set the base line.</b> Stake the southwest corner. Pull the tape 10.00 m along the south side and stake the southeast corner. Tie a string between them.',
  '<b>Square the first corner.</b> From the southwest stake, mark 8.00 m on the south string. Swing 6.00 m up the west side. When the line between the two marks is exactly 10.00 m, the corner is square. This is the 3-4-5 rule doubled, and bigger is more accurate.',
  '<b>Finish the square.</b> Run the west side out to 10.00 m through the 6.00 m mark. Do the same from the southeast corner. The north side must also read 10.00 m.',
  '<b>Check both diagonals.</b> Each must read 14.14 m. If they differ, shift the two north stakes sideways, equally, until they match within 1 cm.',
  `<b>Find the fall.</b> Fill the clear hose with water, no bubbles. Hold one end at the north side and the other at the south side. The water stands at the same height at both ends, so the difference in ground height is the fall. For a 2% fall, look for about ${Math.round(P.RANGE_TOP * P.SLOPE * 100)} cm over the ${P.RANGE_TOP} m of range.`,
  `<b>Peg the house.</b> Measure from the southwest stake, east first and then north: the south wall runs from 2.60 to 5.00 m east (7.40 m for standard) at 6.40 m north. The north wall is at 8.80 m north. The diagonals of the house must read ${f(Math.hypot(2.4, 2.4), 2)} m for the bamboo build or ${f(Math.hypot(4.8, 2.4), 2)} m for standard.`,
  '<b>Set string boards.</b> Put boards 60 cm outside the house corners so the strings survive the digging. Level the strings with the line level at 20 cm above ground. That is the top of the plinths, or of the curb in the standard build.',
  '<b>Dig, pour, plumb.</b> Footings 30 x 30 x 60 cm, centred under each post. Hang the plumb bob beside each post and check two faces before you brace it.',
  '<b>Mark the paddocks.</b> Dividers at 3.33 and 6.67 m from the west side. Fence posts every 1.7 m for live kakawate, every 2.50 m for GI pipe.'], 'ol')}`,
  keep: `${list(['Footbath at the gate, changed daily and after rain. Boots that never leave the site.', 'New birds stay apart for 14 days. This first flock stays shut in the house for that time.', 'All in, all out. Do not add young birds to old ones.', 'No wild birds at the feed: feed indoors only. No live game fowl on the lot.', 'Hands washed after handling birds. Eggs collected twice a day and kept cool.', 'Daily look: eating, breathing, droppings, comb colour. Move a sick bird to the pen at once.'])}`,
  pred: `${table(['Threat', 'What stops it'], [['Dogs and cats', 'Pinned fence bottom, gate that closes itself, birds shut in at night'], ['Rats', '1/2 inch metal mesh low on the walls and out along the ground, lidded feed drum, no spilled feed'], ['Musang (civet)', 'Metal wire on every wall up to the roof, no gap wider than two fingers, popholes shut at dusk'], ['Snakes and mice', '1/4 inch mesh at gaps. Clear tall grass for 1 m around the house'], ['Bayawak (monitor lizard)', 'Closed nests and collecting eggs early. They are protected by law, so do not kill them'], ['Hawks', 'Trees and nets over the paddocks'], ['Thieves', 'Padlock, motion light, and a neighbour who knows the routine']])}`,
  storm: `${list(['<b>While building:</b> an unbroken chain of straps or doubled tie wire from purlin to rafter to plate to post to footing bar. Fasten every second corrugation at eaves and ridge.', '<b>Each June:</b> retighten, replace rusted fasteners, trim branches over the roof, test the tie-down ropes.', '<b>At Signal 1</b>, winds may arrive in 36 hours: rope the roof over to the ground stakes, take down shade nets, fill the drum, bring feed indoors.', '<b>At Signal 2 or an evacuation notice:</b> crate the hens and move them to a solid building. 24 hens fit in four crates. Roll the curtain up and leave the mesh sides open so wind passes through.', '<b>After:</b> dry bedding first, clean water with vitamins, check for injuries, expect fewer eggs for two weeks.'])}`,
  daily: `<h3>Every day, about 30 minutes</h3>
${list(['<b>Morning:</b> open the popholes after most eggs are laid, about 9. Fresh water, feed, a look at every bird.', '<b>Noon in hot months:</b> cool water, greens, check shade.', '<b>Afternoon:</b> collect eggs again, write the numbers.', '<b>Dusk:</b> count heads, shut the popholes, lock up.'])}`,
  home: `${list(['<b>Malunggay, kangkong, madre de agua, kamote tops:</b> hang a bunch at noon, what they finish in 20 minutes.', '<b>Azolla:</b> one shaded 2 sqm tub, lined with trapal. Harvest a handful a day. Add it after week 12.', '<b>Black soldier fly larvae:</b> a lidded bucket with kitchen scraps and a ramp. No meat or poultry scraps. A treat, a handful for the flock.', '<b>Never:</b> salty, mouldy or oily leftovers, raw chicken parts, avocado, or green potatoes.'])}`,
  soil: `<p>Take off weeds and loose topsoil under the house only, and pile that topsoil on the paddocks. Tamp the pad in 10 cm layers. Sow Bermuda or carabao grass, or lay runners, five to six weeks before the birds arrive. Send a mixed soil sample to the municipal agriculture office before you add lime.</p>`,
};

export const CSS = `:root{--bg:#17191c;--panel:#212429;--line:#3a3f46;--text:#e9e6df;--muted:#a9adb3;--amber:#ffd873;--c1:#338ced;--c2:#e76624}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:64px}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}
main,header{max-width:1040px;margin:0 auto;padding:0 20px}header{padding-top:32px}h1{font-size:32px;line-height:1.2;margin:0 0 8px;text-wrap:balance}
h2{font-size:24px;margin:56px 0 12px;padding-top:16px;border-top:1px solid var(--line)}h3{font-size:17px;margin:28px 0 8px}p,li{max-width:74ch}li{margin:6px 0}a{color:var(--amber)}
.lead{font-size:18px}.app .back{display:none}
nav{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);margin-top:20px}nav div{max-width:1040px;margin:0 auto;padding:8px 20px;display:flex;gap:4px 16px;overflow-x:auto;white-space:nowrap;font-size:14px}nav a{text-decoration:none;padding:6px 0}
.big{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:16px;margin:24px 0;padding:0}.big div{padding:14px 16px;background:var(--panel);border-radius:10px}.big dt{font-size:13px;color:var(--muted)}.big dd{margin:0;font-size:24px;font-weight:650;line-height:1.3}.big small{display:block;font-size:13px;font-weight:400;color:var(--muted)}
.scroll{overflow-x:auto;margin:12px 0;border:1px solid var(--line);border-radius:10px}table{border-collapse:collapse;width:100%;font-size:14px;line-height:1.45}th,td{padding:9px 12px;text-align:left;vertical-align:top;border-top:1px solid var(--line)}thead th{border-top:0;background:var(--panel);font-size:13px;color:var(--muted);font-weight:600}tbody th{font-weight:500;min-width:150px}td small,th small{display:block;color:var(--muted);font-weight:400}
.num td{font-variant-numeric:tabular-nums}.num{min-width:640px}.cmp{min-width:900px}.cmp td,.cmp thead th{width:21%}.cmp td:nth-child(2),.cmp th:nth-child(2){background:#2a2a24}.wk{min-width:640px}@media (max-width:760px){.fit th,.fit td{padding:9px 8px;font-size:13px;min-width:0}}
.pick{display:inline-block;padding:0 7px;border-radius:5px;background:var(--amber);color:#1d1f23;font-weight:700}.ok{color:#7fdc9f}.bad{color:#ff9c8a}.mut{color:var(--muted)}.est{color:var(--amber);text-decoration:none;font-size:12px}.s{font-size:12px;text-decoration:none;margin-left:2px}
.note{padding:12px 16px;margin:16px 0;background:var(--panel);border:1px solid var(--line);border-radius:10px;max-width:80ch}.warn{border-color:#b98325}.fine{font-size:13px;color:var(--muted)}
figure{margin:16px 0;min-width:0}figure svg{display:block;width:100%;height:auto;border-radius:10px}figcaption{font-size:13px;color:var(--muted);margin-top:6px}.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.mid{max-width:680px}
svg text{font:11px system-ui,sans-serif;fill:#17191c;text-anchor:middle}svg text{paint-order:stroke;stroke:#f6f2e7;stroke-width:3px}svg .w{fill:#fff;stroke:#8a6a48}svg .dt,.ax text,svg .ink{stroke:none}svg .d{stroke:#b5342b;stroke-width:1.2;fill:none}svg .dt{fill:#8f241d;font-weight:600}.ax path{stroke:var(--line)}svg .ax text,svg .ink{fill:var(--muted);font-size:12px}
.legend{display:flex;flex-wrap:wrap;gap:4px 20px;font-size:13px;color:var(--muted)}.legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:6px;vertical-align:-1px}summary{cursor:pointer;color:var(--amber);padding:6px 0}#sources li{font-size:14px;overflow-wrap:anywhere}footer{padding:40px 0}
@media (max-width:760px){.big,.two{grid-template-columns:minmax(0,1fr)}.big{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}h1{font-size:26px}.big dd{font-size:20px}h2{font-size:21px}main,header{padding-left:16px;padding-right:16px}}
@media print{body{background:#fff;color:#000}nav{display:none}.scroll{overflow:visible}}
`;
