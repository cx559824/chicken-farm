// Writes public/howto.html, the public "how to build it" page. Run: npm run howto (npm run build does it too)
import { writeFileSync } from 'node:fs';
import * as P from '../src/plan.js';
import { CSS, f, list, part, table } from './page.mjs';

const { lean: L, std: S } = P.OPTS, none = v => v || '<span class="mut">none</span>', rl = P.rain(L), rs = P.rain(S);
const materials = P.MATERIALS.filter(g => g.group !== 'Labour').map(g => `<h3>${g.group}</h3>${table(['Item', 'Unit', L.name, S.name], g.items.map(([n, u, l, s, note]) => [n + (note ? `<small>${note}</small>` : ''), u, P.OWN[n] ? `${l}<small>${P.OWN[n]}</small>` : none(l), none(s)]))}`).join('');
const sections = [
  ['layout', 'The layout', `<p>The drawing assumes a square lot, 10 x 10 m, that falls gently to the south. If yours differs, keep the order: house on the high side, range below it, compost lowest.</p>${part.figs}${part.why}<h3>Checked against the national free-range standard, PNS/BAFS 262:2018</h3>${part.stds}${part.more}`],
  ['own', 'What we already have', part.own],
  ['bamboo', 'Bamboo, net and cement', part.bamboo],
  ['survey', 'Measure and mark', `<p>You need a 50 m tape, about 100 m of string, 12 stakes, a hammer, a 10 m clear hose, a line level, a plumb bob and lime for marking.</p>${part.survey}<h3>Soil</h3>${part.soil}`],
  ['materials', 'Materials', `<p>The bamboo build is one bay for ${L.hens} hens. Standard is lumber and steel, two bays for ${S.hens}. Start with bamboo and add on when the eggs pay for it.</p>${materials}`],
  ['steps', 'Building steps', `<p>The slider in the 3D plan shows the same eight steps. These are for the bamboo build. Choose Standard in the 3D plan to read the other one.</p>${list(P.stages(L).map(s => `<b>${s.t}.</b> ${s.d}`), 'ol')}`],
  ['weeks', 'The first 12 weeks', `${table(['Week', 'What', 'Do this'], P.WEEKS.map(([w, t, d]) => [w, `<b>${t}</b>`, d]), 'wk')}${part.daily}`],
  ['care', 'Feed and water', `${list([`Each hen eats about 115 g of layer feed a day. That is about ${Math.round(L.hens * P.LAY.alive * 0.115 * P.MONTH)} kg a month for ${L.hens} hens, or ${Math.round(S.hens * P.LAY.alive * 0.115 * P.MONTH)} kg for ${S.hens}.`, `Water: about ${f(rl.needLow, 0)} to ${f(rl.needHigh, 0)} litres a day for ${L.hens} hens, ${f(rs.needLow, 0)} to ${f(rs.needHigh, 0)} for ${S.hens}, more in the heat.`, 'Give oyster shell in its own dish. Change to layer feed at the first egg or 18 weeks, never before 16 weeks.'])}<h3>Home-grown extras</h3>${part.home}`],
  ['health', 'Healthy birds', `<p>Buy pullets that come with a dated vaccine record, and let a vet set the rest of the schedule.</p>${part.keep}<div class="note warn"><b>Sudden deaths, swollen blue heads, or a sharp drop in eggs?</b> Do not eat, sell or move any bird. Keep people out and call the vet within 24 hours.</div><h3>Predators</h3>${part.pred}`],
  ['storm', 'Typhoon plan', `<p><b>This small house is not engineered for a strong typhoon.</b> The plan is to tie it down and to save the birds first.</p>${part.storm}`],
];
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Our Chicken Plan: how to build it</title><style>${CSS}</style><script>if(location.search==='?app')document.documentElement.classList.add('app')</script></head><body>
<header id="top"><p class="back"><a href="./index.html">Open the 3D plan</a></p><h1>How to build it</h1><p class="lead">A free-range home for ${L.hens} brown egg hens on 100 square metres, built from our own bamboo and coconut fronds, net and a little cement. Room to grow to ${S.hens}.</p></header>
<nav aria-label="Sections"><div>${sections.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</div></nav>
<main>${sections.map(([id, t, b]) => `<section id="${id}"><h2>${t}</h2>${b}</section>`).join('\n')}<footer class="fine">Not a structural design. Not veterinary advice.</footer></main></body></html>`;
if (/\u2014|undefined|NaN/.test(html)) throw new Error('bad text in howto: ' + html.match(/.{60}(\u2014|undefined|NaN).{40}/)?.[0]);
writeFileSync(new URL('../public/howto.html', import.meta.url), html);
console.log(`howto.html written, ${Math.round(html.length / 1024)} KB`);
