// Single source for the farm: geometry, materials, building steps and labels.
// Everything here is public. No prices, no place names. scripts/check.mjs enforces that.
// Units: metres. x runs west to east, y runs south to north, both 0..10 on the lot.

export const LOT = { w: 10, d: 10 };
export const COOP = { x0: 2.6, y0: 6.4, y1: 8.8, curb: 0.2, plate: 2.4, pitch: 22, sheet: 2.44 };
// Same house, two sizes. 'lean' is the bamboo, net and cement build of the west bay. Standard is lumber and steel with a second bay.
export const OPTS = {
  lean: { key: 'lean', name: 'Bamboo and net', model: 'model.glb', bays: 1, hens: 20, birds: 37, inside: 27, x1: 5.0, roofX0: 1.9, roofX1: 5.7, sheets: 5, popholes: [2.7, 3.9],
    roosts: { n: 4, len: 2.1, x0: 3.75, step: 0.36, y0: 6.55, h: 0.6 }, nests: { cols: 3, rows: 2, size: 0.35, x0: 2.85, h: 0.5 },
    feeders: [[3.05, 7.9], [3.35, 7.1]], drumX: 5.95 },
  std: { key: 'std', name: 'Standard', model: 'model-standard.glb', bays: 2, hens: 36, birds: 36, inside: 36, x1: 7.4, roofX0: 1.96, roofX1: 8.04, sheets: 8, popholes: [3.1, 4.5, 5.9],
    roosts: { n: 6, len: 2.1, x0: 5.3, step: 0.36, y0: 6.55, h: 0.6 }, nests: { cols: 4, rows: 2, size: 0.35, x0: 3.2, h: 0.5 },
    feeders: [[3.4, 7.9], [4.1, 7.2], [4.8, 7.8]], drumX: 8.3 },
};
export const APRON = { x0: 2.6, x1: 7.4, y0: 5.4, y1: 6.4 };
export const COMPOST = { x0: 7.9, x1: 9.9, y0: 0.6, y1: 1.8 };
// Breeding corner of the bamboo build, in the yard east of the house. The sick pen sits on the far side, by the gate.
export const SICK = { x0: 0.4, x1: 1.9, y0: 6.5, y1: 7.2 };
export const BROODER = { x0: 8.2, x1: 9.8, y0: 8.5, y1: 9.7 };
export const HALFWAY = { x0: 5.9, x1: 7.9, y0: 8.95, y1: 9.75 }; // chicks of 4 to 8 weeks
export const BREED_PEN = { x0: 7.5, x1: 9.9, y0: 6.5, y1: 8.1 };
export const NIGHT_BOX = { x0: 8.2, x1: 9.8, y0: 7.15, y1: 8.05 }; // raised box where the breeders sleep
export const DIVIDERS = [10 / 3, 20 / 3];
export const RANGE_TOP = 6.4;
export const SLOPE = 0.02; // fall to the south, assumed until the lot is levelled
export const FENCE_H = 1.5;
export const GATE = { y0: 7.3, y1: 8.5 };
const rad = d => (d * Math.PI) / 180;
export const roofRun = COOP.sheet * Math.cos(rad(COOP.pitch)); // horizontal cover of one sheet
export const overhang = roofRun - (COOP.y1 - COOP.y0) / 2;
export const eaveH = COOP.plate - overhang * Math.tan(rad(COOP.pitch));
export const ridgeH = COOP.plate + ((COOP.y1 - COOP.y0) / 2) * Math.tan(rad(COOP.pitch));
export const groundY = y => (y >= RANGE_TOP ? 0 : -SLOPE * (RANGE_TOP - y));

const rect = r => (r.x1 - r.x0) * (r.y1 - r.y0);
export function areas(o = OPTS.lean) {
  const [a, b] = DIVIDERS;
  const A = a * RANGE_TOP - (a - APRON.x0) * (APRON.y1 - APRON.y0);
  const B = (b - a) * APRON.y0;
  const C = (LOT.w - b) * RANGE_TOP - (APRON.x1 - b) * (APRON.y1 - APRON.y0) - rect(COMPOST);
  const coop = (o.x1 - COOP.x0) * (COOP.y1 - COOP.y0), apron = rect(APRON), range = A + B + C + apron;
  return { A, B, C, coop, apron, range, compost: rect(COMPOST), service: LOT.w * LOT.d - coop - range - rect(COMPOST) };
}

// PNS/BAFS 262:2018 limits for free-range layers, against this design.
export function standards(o = OPTS.lean) {
  const a = areas(o), minOpen = a.range - Math.max(a.A, a.B, a.C);
  return [
    ['Birds in the night house', 'max 6 per m2', o.inside / a.coop, 'birds per m2', v => v <= 6],
    ['Range, all of it counted', 'max 1 bird per m2', o.birds / a.range, 'birds per m2', v => v <= 1],
    ['Range, one paddock resting', 'max 1 bird per m2', o.birds / minOpen, 'birds per m2', v => v <= 1],
    ['Perch length', 'min 0.31 m per bird', (o.roosts.n * o.roosts.len) / o.inside, 'm per bird', v => v >= 0.31],
    ['Nest boxes', 'max 5 hens per box', o.hens / (o.nests.cols * o.nests.rows), 'hens per box', v => v <= 5],
    ['Popholes, 0.46 x 1.00 m', 'min 2', o.popholes.length, 'doors', v => v >= 2],
  ].map(([name, rule, value, unit, ok]) => ({ name, rule, value, unit, ok: ok(value) }));
}

// Bamboo build: cut list of round pieces [what, metres, how many] and split strips [what, total metres, strips from one pole].
export const POLE = 6;
export const CUTS = {
  house: { // under the roof, so it gets the borax and boric acid soak
    round: [['Posts', 2.3, 4], ['Plates', 2.6, 2], ['Ties', 2.5, 2], ['Ridge', 3.6, 1], ['King posts', 0.55, 2], ['Rafters', 2.45, 6], ['Purlins', 3.8, 6],
      ['Knee braces', 0.95, 8], ['Long wall braces', 2.95, 3], ['Perches', 2.1, 4], ['Perch bearers', 1.25, 2], ['Perch legs', 0.6, 4], ['Door frame', 1.9, 2], ['Door rails', 0.9, 2]],
    split: [['Two wall rails, halves', 19.2, 2], ['Kick board, 20 cm', 38.4, 6]] },
  outside: { // gets rained on, which washes the salts out, so it is not treated and gets replaced
    round: [['Divider posts', 1.65, 13], ['Shade frame posts', 2.4, 8], ['Hurdle rails', 1.05, 9], ['Hurdle ends', 1.1, 6], ['Gate rails', 1.25, 3], ['Gate brace', 1.8, 1], ['Gate posts', 2.2, 2],
      ['Compost posts', 1.6, 4], ['Sick pen posts', 1.3, 4], ['Sick pen rails', 1.5, 4], ['Drum stand legs', 0.65, 4]],
    split: [['Low strips on the boundary, five high', 200, 7], ['Compost walls', 38, 7]] },
  breeding: { // brooder, halfway pen, breeding pen
    round: [['Brooder posts', 1.3, 4], ['Brooder long rails', 1.6, 4], ['Brooder short rails', 1.2, 4], ['Halfway pen posts', 1.2, 6], ['Halfway pen long rails', 2, 4], ['Halfway pen short rails', 0.8, 6],
      ['Night box legs', 1.6, 4], ['Night box long rails', 1.6, 4], ['Night box short rails', 0.9, 4], ['Night box perches', 1.6, 2], ['Pen posts', 1.8, 5], ['Pen rails', 2.4, 2], ['Pen side rails', 1.6, 2]],
    split: [['Slatted floor of the night box', 28, 6]] },
};
// Whole poles to buy: longest piece first, each into the first pole with room.
export function poles({ round, split }) {
  const left = [];
  for (const len of round.flatMap(([, m, n]) => Array(n).fill(m)).sort((a, b) => b - a)) { const k = left.findIndex(r => r >= len); if (k < 0) left.push(POLE - len); else left[k] -= len; }
  return left.length + split.reduce((n, [, m, strips]) => n + Math.ceil(m / (strips * POLE)), 0);
}
export const SLAB = { x0: 3.65, x1: 4.95, y0: 6.45, y1: 8.75, t: 0.05 }; // concrete only under the perches, where most droppings fall
export function concrete() { // 1 cement : 2 sand : 4 gravel takes about 9 bags of 40 kg for each cubic metre
  const m3 = 4 * 0.3 * 0.3 * 0.6 + 4 * 0.2 * 0.2 * 0.2 + rect(SLAB) * SLAB.t;
  return { m3, bags: Math.ceil(m3 * 9 * 1.05), sand: Math.ceil(m3 * 0.5 * 20) / 20, gravel: Math.ceil(m3 * 20) / 20 };
}
const mix = concrete(), inPoles = poles(CUTS.house), outPoles = poles(CUTS.outside), penPoles = poles(CUTS.breeding);

// What the family already grows. These lines of the bamboo build cost nothing but work.
export const OWN = {
  'Bamboo poles for the house, 6 m, 8 to 10 cm thick': 'our bamboo',
  'Bamboo poles for outside, 6 m': 'our bamboo',
  'Bamboo poles for the breeding corner, 6 m': 'our bamboo',
  'Coconut fronds for shade': 'our coconut trees',
  'Rice hull bedding': 'dried coconut husk dust and dry banana leaves instead',
};
export const CULMS = Math.ceil((inPoles + outPoles + penPoles) / 2); // one full-grown stem gives about two good 6 m poles
export const BANANAS = [[0.8, 0.8, 2.1], [2.45, 0.85, 1.7], [1.6, 1.75, 1.9], [0.75, 5.65, 2.0], [1.95, 5.6, 1.6]]; // [x, y, height], all in paddock A
export const COCONUTS = [[-6.2, 6.2, 4.4], [12.4, 15.7, 4.8]]; // [x, y, height], drawn as an example of a safe distance
export const CLEAR = 6; // a crown reaches about 4.5 m from the trunk, plus room for a nut that bounces

// Colours of the bamboo build, used by the model and by the legend on the page.
export const LOOK = { bamboo: '#d9b25f', net: '#2fa36b', wire: '#cfd6da', cement: '#b9b4aa', roof: '#a9826a', frond: '#8f9a4c', banana: '#5fa03c' };
export const MADE_OF = [
  ['bamboo', 'Our bamboo', 'frame, perches, gates, low fence strips'], ['frond', 'Our coconut fronds', 'shade frames, small roofs, a heat mat on the house'], ['banana', 'Our bananas', 'shade and greens in paddock A'], ['net', 'Plastic net', 'boundary and paddocks, day use only'], ['wire', 'Metal wire', 'all walls of the night house, and a skirt on the ground'],
  ['cement', 'Cement', 'four footings and a slab under the perches'], ['roof', 'Used roof sheets', 'ten good second-hand sheets'],
];

// ---- The breeding plan ----
// One pure breed, so chicks grow up like their parents. Two unrelated lines at the start, so the first rooster is no brother of the hens.
export const BREED = 'Rhode Island Red';
export const PLAN = {
  chicks: 28, arrive: 4, // bought once, in month 4, after the empty test
  breeders: 9, hens: 20, roosters: 1, most: OPTS.lean.birds, // most = 27 on the house perches plus 10 in the night box
  live: 0.8, // share of chicks alive at 2 months, in a warm brooder and vaccinated. Our estimate
  layAge: 6, table: 3, // months of age: first egg, and young roosters for the table (week 13 to 16)
  lay: 0.55, // share of hens laying on a given day, averaged over the year. Our estimate for a pure breed on range
  loss: 0.01, // grown hens lost each month
  firstSet: 12, tray: 40, hatch: 0.55, // first eggs in the incubator, eggs a batch, chicks from each egg set
  fill: 4, gap: 6, // months between batches while filling the house, and after
};
export const MONTHS = 36;
// Average result month by month, so numbers are not whole birds. Month 1 is the start of building.
export function flock(o = {}, months = MONTHS) {
  const p = { ...PLAN, ...o }, rows = [];
  let hens = 0, young = [], next = p.firstSet; // young: groups of { age in months, n }
  for (let m = 1; m <= months; m++) {
    const r = { m, cocks: 0, oldHens: 0, hatched: 0, set: 0 };
    young.forEach(g => { g.age++; });
    if (m === p.arrive) young.push({ age: 0, n: p.chicks });
    hens *= 1 - p.loss;
    for (const g of young) {
      if (g.age === 0 && m !== p.arrive) r.hatched = g.n;
      if (g.age === 1) g.n *= (1 + p.live) / 2; // half of the losses in each of the first two months
      if (g.age === 2) { // they join the flock, so the oldest hens make room first
        g.n *= p.live / ((1 + p.live) / 2);
        const room = p.most - p.roosters - young.reduce((n, x) => n + (x.age >= 2 ? x.n : 0), 0), out = Math.max(0, hens - room);
        r.oldHens += out; hens -= out;
      }
      if (g.age === p.table) { r.cocks = g.n / 2 - (hens ? 0 : p.roosters); g.n /= 2; }
      if (g.age === p.layAge) { const out = Math.max(0, hens + g.n - p.hens); r.oldHens += out; hens += g.n - out; g.n = 0; } // young hens push out the oldest
    }
    young = young.filter(g => g.n > 0);
    if (m === next) { // eggs set this month are chicks next month
      r.set = p.tray; young.push({ age: -1, n: p.tray * p.hatch });
      const coming = young.reduce((n, g) => n + (g.age < p.table ? g.n * (g.age < 0 ? p.live : 1) / 2 : g.n), 0);
      next += hens + coming >= p.hens ? p.gap : p.fill;
    }
    const count = (a, b) => young.filter(g => g.age >= a && g.age < b).reduce((n, g) => n + g.n, 0);
    Object.assign(r, { hens, roosters: m >= p.arrive + p.table ? p.roosters : 0, chicks: count(0, 2), growing: count(2, 9), ages: young.filter(g => g.age >= 0).map(g => [g.age, g.n]) });
    r.grown = r.hens + r.roosters + r.growing;
    r.eggs = hens * p.lay * 30.4 - r.set; // to eat or sell
    rows.push(r);
  }
  return rows;
}
export const FLOCK = flock();
export const FULL = FLOCK.find(r => r.hens >= 0.95 * PLAN.hens)?.m;
export const steady = (rows = FLOCK) => { const y = rows.slice(-12); return Object.fromEntries(['hens', 'eggs', 'cocks', 'oldHens', 'set', 'hatched', 'growing', 'chicks', 'grown'].map(n => [n, y.reduce((t, r) => t + r[n], 0) / y.length])); }; // average of the last year

export const PHASES = [
  { n: 0, t: 'Build and test it empty', when: 'Months 1 to 3', d: 'Build the house, fence, water and brooder. Then leave it empty for 2 to 4 weeks and try to break it. No bird is bought until it passes.' },
  { n: 1, t: 'Raise the first chicks', when: 'Months 4 to 9', d: `Buy ${PLAN.chicks} ${BREED} chicks from two breeders. Test the incubator while they grow. Raise them in the brooder, then in the big house. Eat or sell the young roosters at 13 to 16 weeks and keep the best one.` },
  { n: 2, t: 'Eggs, then hatch our own', when: `Months 10 to ${PLAN.firstSet + 3}`, d: `First eggs in month ${PLAN.arrive + PLAN.layAge}. Eat them for two months while they grow to full size. Then put the ${PLAN.breeders} best hens with the rooster and hatch our first ${PLAN.tray} eggs, and ${PLAN.tray} more four months later.` },
  { n: 3, t: 'Fill the house', when: `Months ${PLAN.firstSet + 4} to ${FULL}`, d: `The home-hatched young hens start to lay. By about month ${FULL} the farm holds ${PLAN.hens} hens, all ours.` },
  { n: 4, t: 'Keep it going', when: `Month ${FULL + 1} on`, d: `One batch every ${PLAN.gap} months. Young roosters go to the table, young hens replace the oldest ones. Every year swap the rooster for one that is not related.` },
];
// What to try while the farm is empty. [test, how, passes when]
export const TESTS = [
  ['Rain', 'Wait for one night of hard rain, or run a hose on the roof for 20 minutes. Look again at the lowest corner a day later.', 'Bedding is dry, the drum fills, no water stands in the house or the brooder'],
  ['Predators', 'Spread fine sand 1 m wide around the house. Leave a little cooked fish inside for seven nights, doors shut. Read the prints each morning.', 'Prints outside, none inside, and the fish is still there'],
  ['Gaps', 'At night, put a bright light inside and walk around. Push a pencil at every joint of the fine mesh.', 'No gap a finger can enter, none at all in the brooder'],
  ['Wind', 'Pull hard on each rope and post. Shake the roof edge from a ladder.', 'Nothing moves on its own'],
  ['Heat', 'Read a thermometer under the roof at 2 in the afternoon for three days.', 'Not hotter inside than in the shade outside'],
  ['Brooder', 'Run the lamp for a full day and night before the chicks come.', '29 to 32 degrees where they will sit, and the cord stays cool'],
  ['Routine', 'Open, fill, check and lock up every day as if hens were there.', 'Two weeks without a missed evening'],
];

// The life cycle, as the page shows it. from and to are weeks of age. tag is the part of the 3D plan to look at.
export const LIFE = [
  { t: 'Egg', from: -3, to: 0, when: '21 days', tag: '5', d: `${PLAN.tray} clean eggs, none older than 7 days, go in the incubator at 37.5 degrees and 50 to 55% humidity. Day 7 and 14: hold each to a light. Veins mean a chick, clear means take it out. Day 18 is lockdown: stop the turner, raise humidity to 65%, keep the lid shut. Day 21: they hatch. Plan on about ${Math.round(PLAN.tray * PLAN.hatch)} chicks.` },
  { t: 'Chick', from: 0, to: 4, when: 'Week 0 to 4', tag: '1', d: 'Warm, dry and shut in the brooder. Start near 32 degrees and go down 3 each week. Huddled means cold, panting means hot. Chick feed only. Newcastle vaccine at 7 to 10 days and again at 4 to 5 weeks.' },
  { t: 'Halfway', from: 4, to: 8, when: 'Week 4 to 8', tag: '2', d: 'Feathers are in, so no more lamp. They live in the halfway pen behind fine mesh and learn to eat greens. They still fit through net, so no free range yet.' },
  { t: 'Growing', from: 8, to: 13, when: 'Week 8 to 13', tag: 'B', d: 'Out on the range by day, on the perches at night. Now you can see who is a rooster: bigger comb, thicker legs. Give the roosters all they can eat.' },
  { t: 'Table age', from: 13, to: 16, when: 'Roosters, week 13 to 16', tag: 'A', d: 'The best time for tender meat. The younger the softer, the older the heavier. After 16 weeks they fight, eat a lot and turn tough. Rest the meat in the fridge for a day before cooking.' },
  { t: 'First eggs', from: 16, to: 26, when: 'Hens, week 21 to 26', tag: 'N', d: 'Change to layer feed at the first egg. Add oyster shell in its own dish. The first eggs are small. Eat them, do not hatch them.' },
  { t: 'Laying', from: 26, to: 34, when: 'About a year and a half', tag: 'H', d: `A good red hen lays about 4 eggs a week, near ${Math.round(PLAN.lay * 365 / 10) * 10} a year. She seldom sits on them, which is why we use an incubator. Every year she lays fewer.` },
  { t: 'Breeding', from: 34, to: 37, when: 'From month 8 of age', tag: '3', d: `Pick the ${PLAN.breeders} hens that grew well, lay well and stay calm. Put them with one unrelated rooster for two weeks, then save the eggs of the next 7 days. The circle starts again.` },
];

// Three pure breeds that lay well and give meat. Points are facts first, then our reading.
export const BREEDS = [
  { name: 'Rhode Island Red', pick: true, eggs: '176 by 50 weeks of age in a cage trial. Guides here say 250 to 270 a year', meat: 'Young rooster about 1.0 kg at 12 weeks, 1.4 kg at 16', sits: 'Seldom. Needs an incubator', find: 'The most common free-range breed in the country, so easiest to buy and to sell', catch: 'More deaths from disease than Australorp in one village study, so do not skip vaccines' },
  { name: 'Black Australorp', eggs: '63% a day up to 60 weeks in one well-kept flock. Guides here say 260 to 280 a year', meat: 'Similar size. Dark pin feathers show on the skin', sits: 'Sometimes', find: 'Fewer sellers', catch: 'Calm and good in heat. Lost more birds to predators in the same village study' },
  { name: 'Barred Plymouth Rock', eggs: '165 by 50 weeks in the same cage trial. Guides here say 200 to 250 a year', meat: 'Similar size, a good meaty bird', sits: 'Most likely of the three', find: 'Fewer sellers', catch: 'Fewest eggs of the three' },
];

// Materials: [name, unit, lean, standard, note]. Prices live outside this repository.
// Tools for layout day and digging. how: 'buy', 'have' (ours or borrowed) or 'make'. Prices are private.
export const TOOLS = [ // [how, name, what to ask for in Tagalog, used for, number to buy]
  ['buy', 'Fiberglass reel tape, 30 m', 'Metro na de-ikot, 30 metros', 'The 10 m sides and the 14.14 m diagonals. A short tape cannot do these in one pull.', 1],
  ['buy', 'Digging bar, 1.5 m', 'Bareta', 'The main tool for a deep, narrow hole. It breaks hard soil and small stones.', 1],
  ['buy', 'Marking spray paint, bright', 'Spray paint', 'Marks for the holes and the paddock lines. One can is for the house, one for the fence.', 2],
  ['have', 'Steel tape, 5 m', 'Metro', 'The house, the holes and every later cut.'],
  ['have', "Nylon mason's string", 'Tansi o pisi', 'All the straight lines, about 100 m. A bright colour is easier to see.'],
  ['have', 'Clear hose, 10 m', 'Hose na pang-level', 'Finds the same height at two far points.'],
  ['have', 'Plumb bob', 'Hulog', 'Drops a point from the string to the ground. A heavy nut on a string also works.'],
  ['have', 'Spirit level, 2 ft', 'Nibel o level bar', 'Tops of footings, posts and beams.'],
  ['have', "Carpenter's square", 'Eskuwala', 'Small corners: boards, footings, frame.'],
  ['have', 'Shovel', 'Pala', 'Lifting loose soil and mixing concrete.'],
  ['have', 'Grab hoe', 'Asarol', 'Clearing and the shallow drain.'],
  ['have', 'Pick', 'Piko', 'Only if the ground is hard or stony.'],
  ['have', 'Bolo and fine-tooth saw', 'Itak at lagari', 'Pointing stakes, cutting and splitting bamboo.'],
  ['have', 'Hammer and drill', 'Martilyo at barena', 'The hammer for stakes and boards. The drill waits for the bamboo frame.'],
  ['have', 'Rake', 'Kalaykay', 'Levels the loose soil on the pad.'],
  ['have', 'Post-hole digger, wheelbarrow', 'Panghukay ng poste, kartilya', 'Optional. Borrow them if a neighbour has one.'],
  ['make', '20 stakes, 50 to 60 cm', 'Tulos', 'Split bamboo, 2 x 2 wood or 10 mm rebar. 4 for the lot and 16 for the string boards.'],
  ['make', '8 crosspieces, 80 cm', 'Tabla o kawayan', 'Straight boards or split bamboo, one for each string board.'],
  ['make', 'Hand tamper', 'Pambayo ng lupa', 'This is the soil flattener. Fill a large milk can or a 4 litre pail with concrete and stand a bamboo pole in it. About 10 kg.'],
  ['make', 'Depth stick, 80 cm', 'Patpat na panukat', 'From the string to the bottom of the hole: 20 cm above the pad plus 60 cm below.'],
];
export const REEL = [
  '<b>What it is:</b> a long, flat, soft ribbon with numbers on it, wound on a reel with a crank. It is plastic with glass fibre inside. It bends like cloth, does not rust and does not stretch much.',
  '<b>How to use it:</b> hook the ring over the nail of the first stake, walk to the far point, pull it tight and level, read the number. Wind it back clean and dry.',
  '<b>Watch the zero.</b> On some tapes zero is at the outer edge of the ring, on others a little way in on the ribbon. Look before the first measurement.',
];
export const NO_TAPE = [
  'Cut a string about 15 m long. Tie a small loop at one end, for the nail.',
  'Lay it straight on flat ground. With the 5 m steel tape, measure from the loop in steps: 5.00, then 10.00, then 14.14 m. Put a small mark on the ground at each step, so the next one starts exactly there.',
  'Put a coloured thread or tape around the string at 6.00, 8.00, 10.00 and 14.14 m. Do not make a knot at the marks, because each knot shortens the string.',
  'If you like knots, tie them all first and measure after.',
  'Always pull with the same force. Nylon stretches, and that is the main error.',
  'Check it against the steel tape again at noon and before the diagonals. The two diagonals will still tell you if the lot is square, because they only have to be equal.',
];

export const MATERIALS = [
  { group: 'Tools still to buy', items: TOOLS.filter(x => x[0] === 'buy').map(([, name, tl, use, n]) => [name, 'pc', n, n, `${tl}. ${use}`]) },
  { group: 'Night house: footings, frame, roof', items: [
    ['Coco lumber, hard outer part, assorted', 'bd ft', 0, 290, '4x4 posts, 2x4 plates and ties, 2x3 rafters, 2x2 purlins and studs.'],
    ['Bamboo poles for the house, 6 m, 8 to 10 cm thick', 'pc', inPoles, 0, 'Kawayan tinik, 3 to 4 years old, cut in the dry months. Soak these.'],
    ['Bamboo poles for outside, 6 m', 'pc', outPoles, 8, 'Dividers, gates, shade frames, low fence strips. Not treated, so plan to replace them.'],
    ['Borax', 'kg', 6, 0, 'For 200 litres of soak at 5%.'],
    ['Boric acid', 'kg', 4, 0, 'Mixed with the borax. Keep it away from children, hens and the drinking drum.'],
    ['Threaded rod, 10 mm x 1 m, with nuts and washers', 'pc', 5, 0, 'About 18 bolts for the main joints.'],
    ['Nylon cord for lashing', 'roll', 1, 0, 'Over the bolts, and for all the light joints.'],
    ['Used GI roof sheets, 8 ft', 'sheet', 11, 0, 'Five on each slope, one to bend into the ridge. No holes, no old paint.'],
    ['Corrugated GI sheet, gauge 26, 8 ft', 'sheet', 0, 16, '8 per slope, no cutting.'],
    ['Ridge roll, 2.4 m', 'pc', 0, 3, 'Bend plain sheet to save.'],
    ['Umbrella nails or tek screws with washers', 'kg', 1, 3, 'Every second corrugation at eaves and ridge.'],
    ['Common nails, assorted', 'kg', 1, 4, ''],
    ['Cement, 40 kg', 'bag', mix.bags, 11, 'Bamboo build: post footings and the small slab only.'],
    ['Sand', 'm3', mix.sand, 1, ''],
    ['Gravel, 3/4 in', 'm3', mix.gravel, 1, ''],
    ['Hollow blocks, 4 in', 'pc', 0, 72, 'Curb around the floor, 2 courses.'],
    ['Deformed bar, 10 mm x 6 m', 'pc', 2, 3, 'Hooked anchors cast in the footings.'],
    ['GI tie wire, no. 16', 'kg', 3, 3, 'Double wraps from purlin to rafter to plate to post.'],
    ['Tie-down rope and ground stakes', 'lot', 1.5, 1.5, 'Two ropes over the roof to four buried anchors.'],
    ['GI hurricane straps', 'pc', 0, 16, 'Rafter to plate and post to plate.'],
  ] },
  { group: 'Night house: walls and fit-out', items: [
    ['Welded mesh, 1/2 in hole, 3 ft high', 'm', 10, 15, 'Stops rats. Bamboo build: 60 cm up the wall, 30 cm out on the ground as a skirt.'],
    ['Chicken wire, 1 in hole, 3 ft high', 'm', 21, 33, 'Upper walls and gables.'],
    ['Ordinary plywood, 6.5 mm', 'sheet', 1, 2, 'Nest boxes, 35 cm each way: 6 or 8 of them.'],
    ['Hinges, bolts, padlock', 'lot', 1, 1.5, 'Door, nest lid, popholes.'],
    ['Trapal storm curtain', 'pc', 1, 1, 'Rolls down on the rain side.'],
    ['Rice hull bedding', 'sack', 5, 9, '8 cm deep. Bamboo build: use sun-dried husk dust and chopped dry banana leaves.'],
  ] },
  { group: 'Fence, paddocks, shade', items: [
    ['Cyclone wire, 5 ft x 10 m, gauge 12', 'roll', 0, 4, '40 m around.'],
    ['Plastic poultry net (PE range net), 1 1/4 in hole, 7 ft x 50 m', 'roll', 2, 0, 'Boundary and dividers. The rest covers the shade frames.'],
    ['Rope for the top of the net, 6 mm', 'm', 65, 0, ''],
    ['Chicken wire, 4 ft x 27 m', 'roll', 0, 1, 'Paddock dividers.'],
    ['GI pipe, 1 1/2 in, schedule 20, 6 m', 'pc', 0, 6, 'Cut in 3: 1.5 m above ground, 0.5 m in concrete.'],
    ['Kakawate (madre de cacao) live posts', 'pc', 24, 0, 'Cut from neighbours. They root, shade and do not rot.'],
    ['Main gate and hurdle hardware', 'lot', 1, 1, ''],
    ['Coconut fronds for shade', 'lot', 1, 0, 'Fallen ones, woven. Over the leftover net on two bamboo frames, on the compost bay and sick pen, and as a mat on the north roof.'],
    ['Shade net, 8 ft x 30 m roll', 'roll', 0, 1, ''],
    ['Trees and cuttings', 'lot', 1, 1, 'Malunggay cuttings, banana suckers, one calamansi.'],
  ] },
  { group: 'Water', items: [
    ['Food-grade drum, 200 L, with lid', 'pc', 1, 1, ''],
    ['Gutter, gauge 24, 2.44 m', 'pc', 0, 3, ''],
    ['Split bamboo or PVC gutter', 'lot', 1, 0, ''],
    ['PVC pipe, 1/2 in, 3 m', 'pc', 3, 5, ''],
    ['Fittings, ball valve, first-flush cap', 'lot', 1, 1, ''],
    ['PVC pipe, 2 in, first-flush leg', 'pc', 0, 1, ''],
    ['Nipple drinker with cup', 'pc', 0, 6, '1 per 6 hens.'],
  ] },
  { group: 'Equipment', items: [
    ['Hanging round feeder, pan 30 cm or wider', 'pc', 2, 3, 'Gives about 80 mm of rim per hen, the standard asks 65.'],
    ['Drinker, 6 L, with stand', 'pc', 2, 2, ''],
    ['Lidded drum for feed, 120 L', 'pc', 1, 1, 'Rats must not reach the sack.'],
    ['Egg trays, 30s', 'pc', 6, 10, ''],
    ['Hanging scale', 'pc', 1, 1, ''],
    ['Hand sprayer, 2 L', 'pc', 1, 0, ''],
    ['Knapsack sprayer, 16 L', 'pc', 0, 1, ''],
    ['PPE: boots that stay on site, masks, gloves, goggles', 'set', 1, 1, 'Goggles and gloves are for live vaccines too.'],
    ['Footbath tray and disinfectant', 'set', 1, 1, ''],
    ['Buckets, brush, broom', 'set', 1, 1, 'The shovel and rake are in the layout tools.'],
    ['Solar light with motion sensor', 'pc', 0, 1, 'At the door. Scares dogs and people, not a laying light.'],
    ['Vitamins and electrolytes', 'lot', 1, 1, ''],
  ] },
  { group: 'Papers and health', items: [
    ['Vet visit, dropping test, dewormer if needed', 'lot', 1, 1, ''],
    ['Barangay and town papers', 'lot', 1, 1, 'Ask about a rooster too, because it crows.'],
  ] },
  { group: 'Ready-to-lay hens', items: [
    ['ISA Brown type pullets, 16 weeks, vaccinated', 'head', 0, 36, 'Standard build only. They lay well but cannot renew the flock.'],
    ['Pre-lay or layer mash, 50 kg', 'sack', 0, 3, 'About 3 to 4 weeks.'],
  ] },
  { group: 'Brooder', items: [
    ['Welded mesh for the brooder, 1/2 in hole, 3 ft high', 'm', 8, 0, 'Four sides and the lid. Chicks walk through anything wider, and rats walk in.'],
    ['Plywood for the brooder, 6.5 mm', 'sheet', 1, 0, 'Solid lower walls, against wind.'],
    ['Brooder lamp, 60 to 125 W, with holder, chain and thermometer', 'set', 1, 0, 'Not LED, it gives no heat. Needs a safe outdoor cord from the house.'],
    ['Bamboo poles for the breeding corner, 6 m', 'pc', penPoles, 0, 'Brooder, halfway pen, night box and breeding pen.'],
  ] },
  { group: 'First chicks', phase: 1, items: [
    ['Rhode Island Red chicks, day-old to 2 weeks, mixed sexes', 'head', PLAN.chicks, 0, '18 from one breeder and 10 from another that is not related.'],
    ['Chick booster crumble', 'kg', 20, 0, 'For the first month.'],
    ['Newcastle vaccine and ice box', 'lot', 1, 0, 'Vials are made for many birds. Share one with neighbours.'],
    ['Chick drinker and tray feeder', 'set', 2, 0, ''],
  ] },
  { group: 'Incubator', phase: 1, items: [
    ['Automatic incubator, about 40 eggs, with turner and fan', 'pc', 1, 0, 'One is enough. See what to check before you pay.'],
    ['Second thermometer with humidity meter', 'pc', 1, 0, 'The built-in readout of a cheap unit is often wrong. Trust two that agree.'],
    ['Candling light', 'pc', 1, 0, 'A phone light through a hole in a carton works too.'],
    ['Cable from our 12 V battery to the incubator', 'pc', 1, 0, 'Only if the unit has a 12 V socket. Match the plug size and the plus and minus.'],
  ] },
  { group: 'Breeding corner', phase: 2, items: [
    ['Welded mesh for the pens, 1/2 in hole, 3 ft high', 'm', 16, 0, 'Halfway pen, night box, and a strip 45 cm high around the breeding pen.'],
    ['Used GI sheets for the pen roofs, 8 ft', 'sheet', 3, 0, ''],
    ['Plywood for nests and box walls, 6.5 mm', 'sheet', 1, 0, ''],
    ['Small feeder and drinker', 'set', 2, 0, ''],
    ['Hinges and latches for the pens', 'lot', 1, 0, ''],
    ['Leg bands', 'set', 1, 0, 'One colour for each family line.'],
  ] },
  { group: 'Labour', items: [
    ['Carpenter plus helper', 'day', 0, 6, 'Bamboo build: family labour.'],
  ] },
];

export const MONTH = 30.4;
// Ready-to-lay commercial hens, for the standard build.
export const LAY = { alive: 0.97, rate: 0.75 }; // assumed share of hens alive, and laying on a given day
export const eggsMonth = o => (o.key === 'lean' ? steady().eggs : o.hens * LAY.alive * LAY.rate * MONTH);
// South roof slope only, 80% caught, in the driest month of the local average (mm).
export const DRIEST_MM = 68;
export function rain(o = OPTS.lean) {
  const roof = (o.roofX1 - o.roofX0) * roofRun;
  return { roof, driestPerDay: (DRIEST_MM * roof * 0.8) / MONTH, needLow: o.birds * 0.25, needHigh: o.birds * 0.4, drumDays: 200 / (o.birds * 0.4) };
}

// Storm check, rough. Wind pressure 0.613 v2 with a net lift factor of 1.0 on the whole roof, as kilograms of force.
export const uplift = (kph, o = OPTS.lean) => (0.613 * (kph / 3.6) ** 2 * (o.roofX1 - o.roofX0) * 2 * roofRun) / 9.81;
export const footingKg = (o = OPTS.lean) => (o.bays + 1) * 2 * 0.3 * 0.3 * 0.6 * 2300;

// d is one text for both builds, or [bamboo, standard].
const STAGE_TEXT = [
  { t: 'Survey', wk: 'Week 1', d: 'Clear the lot. Find north and the fall of the ground. Set the four corners, square them with 6-8-10 triangles and check that both diagonals read 14.14 m. The Layout day view shows every step. Look up as well: no coconut crown may hang over the house, the gate or the run. Run string lines for the house and the paddocks.' },
  { t: 'Site prep', wk: 'Week 2', d: 'Strip weeds and topsoil under the house and keep the topsoil for the range. Build the pad 20 cm above the ground around it. Cut the shallow drain along the south side. Sow grass now so it has weeks to root.' },
  { t: 'Posts', wk: 'Week 2 to 3', d: ['Four footings, 30 x 30 x 60 cm, each with a plinth 20 cm above the ground and a hooked bar sticking up. The bamboo post slides over the bar and its bottom joint is filled with mortar. Bamboo never touches soil. Pour the thin slab where the perches will be. Plant live kakawate fence posts every 1.7 m.', 'Dig six footings, 30 x 30 x 60 cm. Cast hooked bars in them so the posts sit on concrete, not in soil. Plumb each post both ways. Set GI fence pipes every 2.5 m.'] },
  { t: 'Frame', wk: 'Week 3', d: ['Treated bamboo. Cut a saddle in the top of each post so the plate sits in it, bolt it, then lash over the bolt. Cut every end just past a node. Drill first, never nail bare bamboo, or it splits. Then ties, ridge, rafters at 22 degrees, and a brace in every corner.', 'Top plates level at 2.4 m, cross ties, ridge, then rafters at 22 degrees. Strap every joint from rafter to plate to post to footing. In typhoon country this chain matters more than anything else in the house.'] },
  { t: 'Roof', wk: 'Week 3', d: ['Bamboo purlins, then ten used 8 ft sheets, five on each slope. Wash them and hold each one up to the sun to find holes. Wire every purlin down to its rafter. Hang the split bamboo gutter, set the drum, and bury the four rope anchors now.', 'Purlins, then 8 ft sheets, eight on each slope. Fix every second corrugation at the eaves and ridge. Leave a small gap under the ridge roll so hot air gets out. Hang the gutter and set the drum.'] },
  { t: 'Fence and walls', wk: 'Week 4', d: ['Night house first, all in metal: fine mesh 60 cm up and 30 cm out along the ground, chicken wire above it up to the roof. Then the 40 m of net on a rope between the live posts, with five split bamboo strips along the bottom. Dividers, hurdles and gate last.', 'Hollow block curb, fine mesh low, chicken wire high. Close the 40 m boundary before anything else goes in. Then the paddock dividers, hurdles and the main gate.'] },
  { t: 'Fit-out', wk: 'Week 5 to 6', d: ['Perches, nests, feeders, drinkers, bedding, dust bath, compost bay, shade and trees. Build the brooder now too, so it is tested with the rest. Wash and disinfect.', 'Perches, nests, feeders, drinkers, bedding, dust bath, compost bay, shade and trees. Wash and disinfect, then leave the house empty for a week.'] },
  { t: 'Birds', wk: 'Week 6 on', only: 'std', d: 'The pullets arrive at 16 weeks old. Keep them shut in the house for 14 days. Then open the apron, then two paddocks at a time while the third rests.' },
  { t: 'Empty test', wk: 'Month 3', only: 'lean', d: 'No birds yet, for 2 to 4 weeks. Wait for a night of hard rain. Spread sand around the house and read the footprints each morning. Run the incubator with no eggs for three days. Fix every leak and gap while nothing can die of it.' },
  { t: 'First chicks', wk: 'Month 4', only: 'lean', d: `${PLAN.chicks} ${BREED} chicks go in the warm brooder. At 4 weeks they move to the big house, which is still empty. The young roosters are ready to eat in month 7.` },
  { t: 'Our own flock', wk: `Month ${PLAN.firstSet} on`, only: 'lean', d: `Add the halfway pen and the breeding pen that opens to paddock C, and hatch our own eggs. Home-hatched hens fill the house by about month ${FULL}. This is the full farm: ${PLAN.hens} hens, one rooster and the young ones.` },
];

export const stages = (o = OPTS.lean) => STAGE_TEXT.filter(s => !s.only || s.only === o.key).map(s => ({ ...s, d: Array.isArray(s.d) ? s.d[o.key === 'lean' ? 0 : 1] : s.d }));

// Labelled parts. at = [x, height, y]. stage = when it appears.
export function parts(o = OPTS.lean) {
  const a = areas(o), r = rain(o), f = (v, n = 1) => v.toFixed(n), w = o.x1 - COOP.x0, mid = (COOP.x0 + o.x1) / 2;
  const nests = o.nests.cols * o.nests.rows, ro = o.roosts, lean = o.key === 'lean';
  return [
  { group: 'Night house', items: [
    { tag: 'H', name: 'Night house', at: [mid, 3.05, 7.6], stage: 3, r: 4, d: `${f(w)} x 2.4 m, ${f(a.coop)} sqm ${lean ? `for up to ${o.inside} birds` : `for ${o.hens} hens`}. ${lean ? 'Treated bamboo frame on concrete feet, metal wire on every wall. It is the west half of the full house, and a second bay can join it later.' : 'The long side runs east to west, so the low sun stays off the side walls.'} The north and south walls are open mesh, so both the northeast and southwest winds blow straight through.` },
    { tag: 'R', name: 'Roof', at: [o.roofX1 - 0.4, 2.5, 6.6], stage: 4, r: 4, d: `Gable at 22 degrees, ${o.sheets * 2} ${lean ? 'used' : 'new'} GI sheets of 8 ft with no cutting. ${lean ? 'Used sheets beat nipa here: they last longer, hold no rats, and give clean rainwater. In the hot months a frond mat on the north slope cools it, and the gutter side stays bare. Take the mat off before the rains.' : ''} The eaves reach ${f(overhang, 2)} m past the walls, which keeps rain off the bedding and shades the apron. Eave edge at ${f(eaveH, 2)} m, ridge at ${f(ridgeH, 2)} m.` },
    { tag: 'N', name: 'Nest boxes', at: [o.nests.x0 + (o.nests.cols * o.nests.size) / 2, 1.35, 9.1], stage: 6, r: 2.8, d: `${nests} boxes, 35 x 35 cm, two rows of ${o.nests.cols}. They hang outside the north wall with a lid, so you collect eggs from the back walk without going in.` },
    { tag: 'P', name: 'Perches', at: [ro.x0 + (ro.n - 1) * ro.step / 2, 0.95, 7.9], stage: 6, r: 2.8, d: `${ro.n} ${lean ? 'bamboo ' : ''}bars of 2.1 m, 60 cm up and 36 cm apart. That is ${f((ro.n * ro.len * 100) / o.inside, 0)} cm for each bird, and the standard asks 31.` },
    { tag: 'F', name: 'Feeders', at: [o.feeders[1][0], 0.8, o.feeders[1][1]], stage: 6, r: 2.4, d: `${o.feeders.length} hanging feeders. Set the rim at the height of the hens' backs so they spill less. Feed inside the house only, so wild birds and rats get none.` },
    { tag: 'D', name: 'Drinkers', at: [COOP.x0 + 0.2, 0.75, 6.95], stage: 6, r: 2.4, d: `${lean ? 'Two 6 L drinkers, filled from the drum. Nipples with cups can come later.' : 'Six nipples with cups on a low pipe fed by the drum, and two 6 L drinkers as a spare.'} ${lean ? 'All the birds together' : `${o.hens} hens`} drink about ${f(r.needLow, 0)} to ${f(r.needHigh, 0)} litres a day.` },
    { tag: 'S', name: 'Popholes', at: [o.popholes[o.popholes.length - 1] + 0.5, 0.85, 6.3], stage: 5, r: 2.8, d: `${o.popholes.length} low doors, 1.00 m wide and 0.46 m high, open to the apron. Shut them every evening. It costs nothing and is the best defence you have.` },
  ] },
  { group: 'Range', items: [
    { tag: 'V', name: 'Dry apron and dust bath', at: [4.0, 0.35, 5.75], stage: 6, r: 3, d: 'A 4.8 x 1.0 m strip of sand and gravel in front of the house, dry where the eaves cover it. Hens still get out when the paddocks are too wet, and one end is a dust bath of sand, soil and wood ash.' },
    { tag: 'A', name: lean ? 'Paddock A, the banana grove' : 'Paddock A', at: [1.5, 0.35, 2.4], stage: 5, r: 4.4, d: `${f(a.A)} sqm. ${lean ? 'Five banana plants drink up the manure and cool the ground. Put a ring of husks and split bamboo around each young one, or the hens dig it out. ' : ''}Two paddocks are open and one rests. Change every two weeks, or sooner when grass is shorter than your thumb.` },
    { tag: 'B', name: 'Paddock B', at: [5, 0.3, 2.6], stage: 5, r: 4.4, d: `${f(a.B)} sqm, straight out from the house.` },
    { tag: 'C', name: 'Paddock C', at: [8.7, 0.35, 5.9], stage: 5, r: 4.4, d: `${f(a.C)} sqm after the compost bay is taken out.${lean ? ' This is the side for the breeders and the young birds.' : ''}` },
    { tag: 'T', name: lean ? 'Shade' : 'Trees and shade net', at: [1.7, 2.15, 3.8], stage: 6, r: 4.5, d: 'Hens will not cross open ground if they fear hawks. ' + (lean ? 'Woven coconut fronds on bamboo frames' : 'Nets on bamboo poles') + ' give shade now. Malunggay, banana and calamansi take over later and feed the birds and you.' },
    ...(lean ? [{ tag: 'I', name: 'Coconut trees', at: [COCONUTS[0][0], 2.4, COCONUTS[0][1]], stage: 0, r: 7, d: `They give fronds for shade, husks for bedding and coconut waste for a small treat. They must not stand over the farm: a falling nut can kill. Keep the house, gate and run at least ${CLEAR} m from any trunk. The trees drawn here only show that distance. Never cut one without a permit from the Philippine Coconut Authority.` }] : []),
  ] },
  ...(lean ? [{ group: 'Breeding corner', items: [
    { tag: '1', name: 'Brooder', at: [9, 1.3, 9.1], stage: 6, r: 3, d: `${f(BROODER.x1 - BROODER.x0)} x ${f(BROODER.y1 - BROODER.y0)} m, room for 27 chicks up to 4 weeks. Solid low walls stop the wind, fine metal mesh stops rats, and the lid locks. The lamp hangs on a chain, 50 cm above dry bedding.` },
    { tag: '2', name: 'Halfway pen', at: [6.9, 1.35, 9.35], stage: 9, r: 2.8, d: `${f(HALFWAY.x1 - HALFWAY.x0)} x ${f(HALFWAY.y1 - HALFWAY.y0)} m for chicks of 4 to 8 weeks, too big for the brooder and too small for the range. Fine mesh all around, because they still fit through net. If a hen does want to sit on eggs, give her this quiet corner.` },
    { tag: '3', name: 'Breeding pen', at: [8.0, 1.5, 7.0], stage: 9, r: 3.6, d: `The ${PLAN.breeders} best hens and one rooster that is not related to them. Only their eggs go in the incubator. They go in about three weeks before each hatch. A small gate opens to paddock C. When C rests, bring them cut greens.` },
    { tag: '4', name: 'Night box', at: [9.1, 1.75, 7.6], stage: 9, r: 2.8, d: `The breeders sleep here, ${f(NIGHT_BOX.x1 - NIGHT_BOX.x0)} x ${f(NIGHT_BOX.y1 - NIGHT_BOX.y0)} m, raised off the ground with a slatted floor and metal wire on every side. Shut it at dusk, like the big house.` },
    { tag: '5', name: 'Incubator', at: [8.9, 1.35, 11.0], stage: 8, r: 2.6, d: `One small automatic machine for about ${PLAN.tray} eggs. It is drawn outside the fence because it does not live on the farm: keep it in a room of the family house, away from sun and wind. It holds 37.5 degrees and turns the eggs. A brownout is the main risk, so keep a backup ready.` },
  ] }, { group: 'Bamboo, net and cement', items: [
    { tag: 'J', name: 'Bamboo joints', at: [o.x1, 2.4, COOP.y0], stage: 3, r: 1.9, d: 'The plate sits in a saddle cut in the post, held by a bolt, then lashed with cord. Tie wire runs on down to the bar in the footing, so wind cannot pull one piece off the next.' },
    { tag: 'X', name: 'Footings and slab', at: [o.x1 - 0.5, 0.3, 8.3], stage: 2, r: 2.4, d: `All the cement in the build: four footings and a 5 cm slab of ${f(rect(SLAB))} sqm under the perches, where most droppings land. About ${mix.bags} bags. The rest of the floor is tamped earth under rice hull.` },
    { tag: 'U', name: 'Wire skirt', at: [o.x1 + 0.25, 0.2, 8.75], stage: 5, r: 2.4, d: 'Fine metal mesh goes 60 cm up the wall, then bends out 30 cm along the ground under soil and stones. Rats and dogs dig at the wall and meet wire. No plastic net here: rats chew it.' },
    { tag: 'O', name: 'Plastic net', at: [6.6, 1.35, 0], stage: 5, r: 3.6, d: 'Poultry net on the boundary and the paddocks. It keeps hens in and hawks wary. It does not stop dogs, rats or musang, and the sun makes it brittle, so check it monthly. Do not use old fishing net low down: feet, necks and snakes get caught in it.' },
    { tag: 'Y', name: 'Storm ropes', at: [o.roofX1 - 0.25, 1.3, 4.95], stage: 4, r: 3.6, d: 'Two ropes over the roof to four anchors buried 60 cm deep. A light house lifts before it breaks, so the ropes matter as much as the frame. For a real typhoon, move the hens out.' },
  ] }] : []),
  { group: 'Boundary and hygiene', items: [
    { tag: 'E', name: 'Perimeter fence', at: [10, 1.65, 4.6], stage: 5, r: 5, d: lean ? '40 m around, 1.5 m high, on 24 live kakawate posts that root and do not rot. Five split bamboo strips close the bottom 60 cm, which is where a dog pushes and where net tears first. It holds hens by day. It is not what protects them at night.' : '40 m around, 1.5 m high. Cyclone wire on GI posts every 2.5 m, set in concrete. Pin or bury the bottom edge so dogs cannot push under.' },
    { tag: 'G', name: 'Gate and footbath', at: [0.25, 1.65, 7.9], stage: 5, r: 3, d: 'One way in, 1.2 m wide. Step in the footbath and change to the boots that stay here. No visitors who keep other birds.' },
    { tag: 'M', name: 'Feed drum', at: [1.5, 1.2, 9.35], stage: 6, r: 2.6, d: 'One sack at a time in a lidded drum, off the ground. Stale or wet feed stops laying, and spilled feed brings rats.' },
    { tag: 'Q', name: 'Sick pen', at: [1.15, 1.15, 6.85], stage: 6, r: 3, d: 'A small pen for a sick bird, or for a new one in its first 14 days. It stands by the gate, as far from the chicks as the yard allows. Look after it last.' },
    { tag: 'K', name: 'Compost bay', at: [8.9, 1.35, 1.2], stage: 6, r: 3, d: '2.0 x 1.2 m, roofed, at the low corner and far from the drinking water. Layer manure with dry leaves or husk. Turn it every two weeks and pick out fat white grubs, because the beetle that kills coconut trees breeds in heaps like this. Closed to the hens, because droppings carry worm eggs.' },
  ] },
  { group: 'Water and drainage', items: [
    { tag: 'W', name: 'Rain drum', at: [o.drumX, 1.75, 7.0], stage: 4, r: 2.8, d: `200 litres on a 60 cm stand, about ${f(r.drumDays, 0)} days of water in hot weather. The south slope alone catches about ${f(r.driestPerDay, 0)} litres a day in the driest average month. Lid on, first dirty rain dumped.` },
    { tag: 'L', name: 'Drain and soak pit', at: [2.0, 0.15, 0.25], stage: 1, r: 4, d: 'A shallow grass drain along the low side carries water west to a soak pit beside the bananas, away from the compost. The 2% fall to the south is our assumption. Level the real lot first.' },
  ] },
  { group: 'Power', items: [
    { tag: 'Z', name: 'Solar light', at: [2.4, 2.05, 6.6], stage: 6, r: 2.4, d: 'A small motion light at the door. No wiring. It is for safety, not for laying.' },
  ] },
  ];
}

export const dims = (o = OPTS.lean) => [ // [from, to, text], as [x, y]
  [[0, -0.7], [10, -0.7], '10.00 m'], [[10.7, 0], [10.7, 10], '10.00 m'],
  [[COOP.x0, 9.5], [o.x1, 9.5], (o.x1 - COOP.x0).toFixed(2)], [[o.x1 + 0.3, 6.4], [o.x1 + 0.3, 8.8], '2.40'],
  [[0, 3.6], [10 / 3, 3.6], '3.33'], [[10 / 3, 3.6], [20 / 3, 3.6], '3.33'], [[20 / 3, 3.6], [10, 3.6], '3.33'],
  [[-0.7, 0], [-0.7, 6.4], '6.40'], [[-0.7, 6.4], [-0.7, 10], '3.60'],
  [[2.35, 5.4], [2.35, 6.4], '1.00'], [[7.9, 2.05], [9.9, 2.05], '2.00'], [[7.65, 0.6], [7.65, 1.8], '1.20'],
  [[0.35, 7.3], [0.35, 8.5], '1.20'], [[0, 9.75], [2.6, 9.75], '2.60'],
];

// Month by month, for the bamboo build and the breeding plan.
export const TODO = [
  ['Before', 'Bamboo and papers', `Cut about ${CULMS} ripe stems from our own bamboo, 3 years or older. Soak the house poles for 2 weeks and dry them in the shade for 3 to 4. Collect fallen fronds and dry husks. Ask the barangay and the town hall if a small flock and one rooster are allowed there.`],
  ['1', 'Ground and frame', 'Level and square the lot. Pad, drain, footings, posts, frame, roof, gutter, storm ropes. Sow grass, move five banana suckers into paddock A, plant cuttings.'],
  ['2', 'Close it in', 'Metal wire and skirt on the night house, boundary, dividers, gate. Perches, nests, water, bedding, brooder.'],
  ['3', 'Empty test', 'Two to four weeks with no birds. Do every test in the list and fix what fails. Visit two breeders and look at the parent birds.'],
  ['4', 'Chicks arrive', `${PLAN.chicks} chicks go into the warm brooder, with a different leg band for each breeder. Look at them four times a day in the first week. Newcastle vaccine at 7 to 10 days.`],
  ['5', 'Out of the brooder', 'Vaccine again at 4 to 5 weeks. Lamp off when they no longer huddle. They move to the big house, doors shut.'],
  ['6', 'First range', 'Popholes open at 8 weeks. Teach them the perches at dusk. Paddocks by turns. Weigh five birds a month.'],
  ['7', 'Meat', 'Young roosters are 13 to 16 weeks old. Keep the best one from the smaller group. Eat or sell the rest.'],
  ['8 to 9', 'Wait and save', 'The young hens only eat now. Put money aside for the feed. Build the breeding pen and the halfway pen. Run the incubator empty for three days beside the second thermometer.'],
  ['10 to 11', 'First eggs', 'Layer feed at the first egg. Eat or sell all of them. Write down how many each day.'],
  [`${PLAN.firstSet}`, 'First hatch', `The ${PLAN.breeders} best hens and the rooster go in the breeding pen for two weeks. Then save their eggs for 7 days, up to ${PLAN.tray}, and start the incubator.`],
  [`${PLAN.firstSet + PLAN.fill}`, 'Second hatch', 'Same again. Write down eggs set, hatched and alive at two months. Those three numbers tell you if the plan works.'],
  [`${PLAN.firstSet + 4} on`, 'Meat and new hens', `Home-raised roosters for the table from month ${PLAN.firstSet + 4}. Home-raised hens start to lay in month ${PLAN.firstSet + 7}. The house is full at about month ${FULL}. After that, one batch every ${PLAN.gap} months.`],
];

// What to check before buying a low-cost incubator, and how to make one work.
export const INCUBATOR = {
  buy: [
    ['Turns the eggs by itself', 'Turning by hand five times a day for 18 days is where most people fail.'],
    ['Has a fan', 'Without one, the eggs at the edge are colder than those in the middle.'],
    ['Shows humidity, not only temperature', 'You still check it against a second meter.'],
    ['Works on 220 V, 60 Hz with a plug that fits here', 'Some cheap imports are 110 V and burn out.'],
    ['Has a 12 V socket too', 'Then our 12 V battery runs it directly in a brownout. This is worth a little more money.'],
    ['Water can be added from outside', 'Opening the lid on day 18 to 21 dries the chicks inside their shells.'],
    ['Holds 40 real chicken eggs', 'Some sellers count small eggs. Ask for a photo with the tray full.'],
    ['Has local reviews that show hatched chicks', 'Look for photos, a shop that answers, and a return period long enough for a three-day test.'],
  ],
  run: [
    '<b>Test it empty for three days.</b> Put the second meter at egg height in the middle. Set the machine so that meter reads 37.5 degrees.',
    `<b>Save eggs for 7 days at most.</b> Keep them in the coolest shaded room, pointed end down, and tilt them once a day. Do not wash them. About ${PLAN.breeders} good hens give ${PLAN.tray} eggs in that week when they lay well. If you have fewer, set fewer.`,
    '<b>Let them reach room temperature</b> for a few hours, then set them all at once.',
    '<b>Day 1 to 17:</b> 37.5 degrees, humidity 50 to 55%, turner on. Top up water every day.',
    '<b>Day 7 and day 14:</b> hold each egg to a light in a dark room. Take out clear eggs and any with a blood ring.',
    '<b>Day 18, lockdown:</b> turner off or eggs off the turner, humidity 65%, lid closed until the hatch is done.',
    '<b>Day 21:</b> chicks come out over about a day. Leave them in until they are dry and fluffy. They can go a day without food.',
    '<b>Write it down:</b> eggs set, clear, hatched, alive at two months.',
  ],
  power: [
    '<b>Read the label of the battery.</b> Energy in watt-hours is volts times amp-hours: 12 V x 12 Ah is 144 Wh, 12 V x 20 Ah is 240 Wh. If the label shows mAh, divide by 1,000, and check that the mAh is given at 12 V.',
    '<b>Take only the part you may use.</b> About half for a lead-acid or AGM battery, about 85% for a lithium (LiFePO4) one.',
    '<b>Divide by what the incubator draws.</b> Units for about 40 eggs are labelled 30 to 80 W. The heater goes on and off, so we count 40 W on average.',
    '<b>12 V socket or wall plug?</b> A straight 12 V cable is best. If the battery box has its own wall outlet, any 220 V unit works, but the box loses about 15% on the way.',
    '<b>Test it before the first eggs.</b> Run the empty incubator from the full battery, note the time until the box warns you, and write that number on it.',
    '<b>Keep the battery full</b> during the 21 days, and connect it by hand when the power goes. Do not leave a car battery charging in a closed room.',
    '<b>If the brownout lasts longer:</b> keep the lid shut, wrap a blanket around the machine without covering the air holes, and put bottles of warm water beside it. A few hours is usually survived. Past 12 hours expect to lose many.',
  ],
};
// Hours a battery carries the incubator: volts x amp-hours x usable share x losses / average watts.
export const batteryHours = (ah, share, { volts = 12, watts = 40, ac = false } = {}) => (volts * ah * share * (ac ? 0.85 : 1)) / watts;
export const BATTERIES = [['12 V, 12 Ah, lead-acid or AGM', 12, 0.5], ['12 V, 20 Ah, lead-acid or AGM', 20, 0.5], ['12 V, 50 Ah, lead-acid or AGM', 50, 0.5], ['12 V, 20 Ah, lithium', 20, 0.85], ['12 V, 50 Ah, lithium', 50, 0.85]];

// Layout day, step by step. One list feeds the 3D view, the drawings on the how-to page and the text.
// kind: peg, line, board, paint, hole, foot, hose, bob. from and to are step numbers, first and last to show it.
export const BOARD = 0.6; // string boards stand this far outside the house
export const HOLE = { w: 0.3, d: 0.6, up: 0.2 }; // hole width, depth, and height of the plinth above the pad
const LEVEL = HOLE.up + 0.04; // height of the string above the yard
export function layoutDay(o = OPTS.lean) {
  const { x0, y0, y1 } = COOP, x1 = o.x1, w = x1 - x0, n = o.bays + 1, m = v => v.toFixed(2) + ' m';
  const lot = Math.hypot(LOT.w, LOT.d), diag = Math.hypot(w, y1 - y0), posts = [...Array(n)].flatMap((_, k) => [[x0 + k * 2.4, y0], [x0 + k * 2.4, y1]]);
  const xs = [...new Set(posts.map(p => p[0]))], steps = [
    { t: 'Pick and clear the spot', tools: 'Bolo, grab hoe, phone', at: 'lot', d: `You need 10 x 10 m on the higher part of the land. Stand in the middle and look up: no coconut trunk within ${CLEAR} m. Cut the weeds, take out stones and roots, and move the cuttings outside. Ask where water pipes and wires are buried. Use the phone compass to find north.` },
    { t: 'Set the first corner', tools: 'Stake, hammer or stone', at: 'lot', d: 'Drive a stake at the southwest corner until it does not move. Put a small nail in its top. Every measurement starts at this nail, so never move it.' },
    { t: 'Run the base line', tools: '30 m tape, string', at: 'lot', d: 'Hook the tape on the nail and walk east along the front. Pull it tight and flat. Drive the second stake at 10.00 m, nail on top, and tie a tight string between the two nails.' },
    { t: 'Square the corner, 6-8-10', tools: '30 m tape, string, 3 people', at: 'lot', d: 'Mark the string at 8.00 m from the first nail. Hold a second string north from the same nail and mark it at 6.00 m. Swing that string left or right until the two marks are exactly 10.00 m apart. Now the corner is square. It is the 3-4-5 rule, doubled.' },
    { t: 'Finish the four sides', tools: '30 m tape, string', at: 'lot', d: 'Carry the second string on to 10.00 m and stake it. From the southeast stake, measure 10.00 m north the same way. The last side, along the north, must also read 10.00 m.' },
    { t: 'Check both diagonals', tools: '30 m tape', at: 'lot', d: `Measure corner to corner, both ways. Each must read ${m(lot)}. If one is longer, move the two north stakes sideways by the same small amount and measure again. Stop when they agree within 1 cm.` },
    { t: 'Set the string boards', tools: '5 m tape, stakes, crosspieces, hammer', at: 'board', d: `Mark the pad first, 30 cm bigger than the house on every side. Fill, tamp and flatten it. Now the string boards: two stakes and one crosspiece on top, like a small hurdle. Stand one 60 cm outside the house at each end of each wall line, ${(n + 2) * 2} in all. The string is tied to a nail on top of the crosspiece. Because the board stands away from the hole, it survives the digging.` },
    { t: 'String the house', tools: 'Tansi, both tapes', at: 'lot', d: `From the west side of the lot measure ${xs.map(v => m(v)).join(', ').replace(/, ([^,]*)$/, ' and $1')} east. From the south side measure ${m(y0)} and ${m(y1)} north. Put a nail in the crosspieces on those lines and tie the strings from board to board. Where two strings cross is the centre of a post.` },
    { t: 'Square the house, 3-4-5', tools: '5 m tape', at: 'house', d: `At one crossing, mark 1.80 m on the string that runs north and 2.40 m on the one that runs east. The marks must be 3.00 m apart. Then measure the house corner to corner: both must read ${m(diag)}. Move the nails along the crosspieces until they do.` },
    { t: 'Level the strings', tools: 'Clear hose, pencil', at: 'house', d: 'Fill the clear hose with water and tap out every bubble. Hold one end at the first board and the other at the next one. When the water stops moving, both ends stand at the same height. Mark it on each stake. Set all strings 20 cm above the finished pad, which is the top of the footings.' },
    { t: 'Paint the marks', tools: 'Plumb bob, spray paint', at: 'house', d: `Hang the plumb bob where the strings cross and paint a cross where its tip points. Paint a 30 x 30 cm square around each cross, ${posts.length} in all. Then paint a dot for each fence post, about every 1.7 m, and the paddock lines at 3.33 and 6.67 m from the west side.` },
    { t: 'Dig the holes', tools: 'Digging bar, shovel, depth stick', at: 'house', d: 'Take the strings off, the marks on the boards stay. Dig straight down, 30 x 30 cm and 60 cm deep. Loosen with the bar, lift with the shovel. Put the strings back and stand the 80 cm stick in the hole: its top must touch the string. Tamp the bottom hard. Cover open holes at night.' },
    { t: 'Set the footings', tools: 'Shovel, pail, spirit level, plumb bob', at: 'house', d: 'Mix 1 cement, 2 sand, 4 gravel, with just enough water. Fill each hole, then a 20 x 20 cm form on top up to the string. Push the hooked bar into the middle, straight under the crossing. Check the top with the spirit level. Keep it damp for a week before you load it.' },
  ];
  const corner = [[0, 0], [10, 0], [10, 10], [0, 10]], S = '#ff2f92', D = '#ff7a1a', B = '#1f7fe0', line = (a, b, from, x = {}) => ({ kind: 'line', a, b, from, c: S, ...x });
  const bx = [x0 - BOARD, x1 + BOARD], by = [y0 - BOARD, y1 + BOARD];
  const items = [
    { kind: 'peg', at: corner[0], from: 1 }, { kind: 'peg', at: corner[1], from: 2 }, { kind: 'peg', at: corner[3], from: 4 }, { kind: 'peg', at: corner[2], from: 4 },
    line(corner[0], corner[1], 2, { label: '10.00 m', to: 2 }), line(corner[0], corner[1], 3),
    line(corner[0], [8, 0], 3, { c: B, label: '8.00 m', to: 3 }), line(corner[0], [0, 6], 3, { c: B, label: '6.00 m', to: 3 }), line([8, 0], [0, 6], 3, { c: D, dash: true, label: '10.00 m', to: 3 }),
    line(corner[0], corner[3], 4, { label: '10.00 m', to: 4 }), line(corner[1], corner[2], 4, { label: '10.00 m', to: 4 }), line(corner[3], corner[2], 4, { label: '10.00 m', to: 4 }),
    line(corner[0], corner[3], 5), line(corner[1], corner[2], 5), line(corner[3], corner[2], 5),
    line(corner[0], corner[2], 5, { c: D, dash: true, label: m(lot), t: 0.3, to: 5 }), line(corner[1], corner[3], 5, { c: D, dash: true, label: m(lot), t: 0.3, to: 5 }),
    ...xs.flatMap((x, i) => by.map(y => ({ kind: 'board', at: [x, y], along: 'x', from: 6 }))), ...[y0, y1].flatMap(y => bx.map(x => ({ kind: 'board', at: [x, y], along: 'y', from: 6 }))),
    line([x0, by[0]], [x0, by[1]], 6, { hi: true, to: 6 }), { kind: 'paint', at: posts[0], from: 6, to: 6 },
    ...[['nail on top, string tied here', x0, 0.4, by[0]], ['crosspiece', x0 + 0.12, 0.19, by[0]], ['stake', x0 + 0.28, 0.06, by[0]], ['post hole, 60 cm away', x0 + 0.05, 0.02, y0 + 0.18]].map(([label, x, h, y]) => ({ kind: 'note', at: [x, y], h, label, from: 6, to: 6 })),
    ...xs.map(x => line([x, by[0]], [x, by[1]], 7, { hi: true })), ...[y0, y1].map(y => line([bx[0], y], [bx[1], y], 7, { hi: true })),
    ...xs.map((x, i) => line([0, 5 - i * 0.6], [x, 5 - i * 0.6], 7, { c: B, label: m(x), to: 7 })), ...[y0, y1].map((y, i) => line([1.6 - i * 0.7, 0], [1.6 - i * 0.7, y], 7, { c: B, label: m(y), t: 0.4, to: 7 })),
    line([x0, y0], [x0 + 2.4, y0], 8, { hi: true, c: B, label: '2.40 m', to: 8 }), line([x0, y0], [x0, y0 + 1.8], 8, { hi: true, c: B, label: '1.80 m', to: 8 }), line([x0 + 2.4, y0], [x0, y0 + 1.8], 8, { hi: true, c: D, dash: true, label: '3.00 m', to: 8 }),
    { kind: 'hose', a: [bx[0], y0], b: [bx[1], y0], from: 9, to: 9, label: 'same height' },
    ...posts.map(p => ({ kind: 'paint', at: p, from: 10, to: 10 })), { kind: 'bob', at: posts[0], from: 10, to: 10 }, { kind: 'note', at: [x0 + 1.2, y0 + 1.2], h: 0.1, label: `${posts.length} squares, 30 x 30 cm`, from: 10, to: 10 }, { kind: 'note', at: [x0 + 1.2, y0 + 1.2], h: 0.1, label: 'holes 60 cm deep', from: 11, to: 11 }, { kind: 'note', at: [x0 + 1.2, y0 + 1.2], h: 0.1, label: 'all tops at string height', from: 12 },
    ...corner.flatMap(([x, y], k) => { const [p, q] = corner[(k + 1) % 4]; return [1, 2, 3, 4, 5].map(i => ({ kind: 'dot', at: [x + ((p - x) * i) / 6, y + ((q - y) * i) / 6], from: 10 })); }),
    ...DIVIDERS.map(x => ({ kind: 'mark', a: [x, 0], b: [x, APRON.y0], from: 10 })),
    ...posts.map(p => ({ kind: 'hole', at: p, from: 11, to: 11 })), ...posts.map(p => ({ kind: 'foot', at: p, from: 12 })),
  ];
  return { steps, items: items.map((x, id) => ({ to: steps.length - 1, id, ...x })) };
}
