// Writes public/howto.html, the public "how to build it" page. Run: npm run howto (npm run build does it too)
import { writeFileSync } from 'node:fs';
import * as P from '../src/plan.js';
import { CSS, f, list, part, table } from './page.mjs';
import { breeding, layoutPart } from './guide.mjs';

const { lean: L, std: S } = P.OPTS, none = v => v || '<span class="mut">none</span>', rl = P.rain(L);
const PH = ['Phase 0, build', 'Phase 1, first chicks', 'Phase 2, breeding'];
const materials = P.MATERIALS.filter(g => g.group !== 'Labour').map(g => `<h3>${g.group} <small class="mut">${g.group === 'Ready-to-lay hens' ? 'Standard build' : PH[g.phase ?? 0]}</small></h3>${table(['Item', 'Unit', L.name, S.name], g.items.map(([n, u, l, s, note]) => [n + (note ? `<small>${note}</small>` : ''), u, P.OWN[n] ? `${l}<small>${P.OWN[n]}</small>` : none(l), none(s)]))}`).join('');
const sections = [
  ['plan', 'The plan', `<p><b>Build first, buy birds later, then let the flock grow by itself.</b> The house is built and tested empty. Then ${P.PLAN.chicks} chicks come once. From month ${P.PLAN.firstSet} we hatch our own.</p>${breeding.phases}`],
  ['breed', 'Which chicken', breeding.breed],
  ['meat', 'Tender meat', breeding.meat],
  ['life', 'Life cycle', breeding.life],
  ['incubator', 'Incubator', breeding.incubator],
  ['flock', 'How the flock grows', breeding.flock],
  ['survey', 'Layout day', `${layoutPart()}<h3>Soil</h3>${part.soil}`],
  ['layout', 'The layout', `<p>The drawing assumes a square lot, 10 x 10 m, that falls gently to the south. If yours differs, keep the order: house on the high side, range below it, compost lowest.</p>${part.figs}${part.why}<h3>Checked against the national free-range standard, PNS/BAFS 262:2018</h3>${part.stds}${part.more}`],
  ['own', 'What we already have', part.own],
  ['bamboo', 'Bamboo, net and cement', part.bamboo],
  ['materials', 'Materials', `<p>The bamboo build is one bay for ${L.hens} hens and their young. Standard is lumber and steel, two bays for ${S.hens} bought hens. Phase 0 is everything you need before the first chick.</p>${materials}`],
  ['steps', 'Building steps', `<p>The slider in the 3D plan shows the same steps. These are for the bamboo build. Choose Standard in the 3D plan to read the other one.</p>${list(P.stages(L).map(s => `<b>${s.t}.</b> ${s.d}`), 'ol')}`],
  ['care', 'Feed and water', `${table(['Age', 'Feed', 'A bird a day'], [['Week 0 to 6', 'Chick booster or starter crumble', '10 to 45 g'], ['Week 6 to 16', 'Grower feed, and all they want for the roosters', '50 to 90 g'], ['From the first egg', 'Layer feed, with oyster shell in its own dish', 'about 115 g']])}${list(['Never give layer feed before 16 weeks. The calcium harms young kidneys.', `Water: about ${f(rl.needLow, 0)} to ${f(rl.needHigh, 0)} litres a day when the farm is full, more in the heat.`])}<h3>Home-grown extras</h3>${part.home}${part.daily}`],
  ['health', 'Healthy birds', `<p>Newcastle disease is the big killer of backyard flocks. Vaccinate every batch at 7 to 10 days and again at 4 to 5 weeks, and let a vet set the rest.</p>${part.keep}<div class="note warn"><b>Sudden deaths, swollen blue heads, or a sharp drop in eggs?</b> Do not eat, sell or move any bird. Keep people out and call the vet within 24 hours.</div><h3>Predators</h3>${part.pred}`],
  ['storm', 'Typhoon plan', `<p><b>This small house is not engineered for a strong typhoon.</b> The plan is to tie it down and to save the birds first.</p>${part.storm}`],
];
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Our Chicken Plan: how to build it</title><style>${CSS}</style><script>if(location.search==='?app')document.documentElement.classList.add('app')</script></head><body>
<header id="top"><p class="back"><a href="./index.html">Open the 3D plan</a></p><h1>How to build it</h1><p class="lead">A free-range home on 100 square metres for ${L.hens} Rhode Island Red hens that breed their own replacements, with eggs all year and tender young roosters for the table. Built from our own bamboo and coconut fronds, net and a little cement.</p></header>
<nav aria-label="Sections"><div>${sections.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</div></nav>
<main>${sections.map(([id, t, b]) => `<section id="${id}"><h2>${t}</h2>${b}</section>`).join('\n')}<footer class="fine">Not a structural design. Not veterinary advice.</footer></main></body></html>`;
if (/\u2014|undefined|NaN/.test(html)) throw new Error('bad text in howto: ' + html.match(/.{60}(\u2014|undefined|NaN).{40}/)?.[0]);
writeFileSync(new URL('../public/howto.html', import.meta.url), html);
console.log(`howto.html written, ${Math.round(html.length / 1024)} KB`);
