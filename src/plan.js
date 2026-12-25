// Single source for the farm: geometry, materials, building steps and labels.
// Everything here is public. No prices, no place names. scripts/check.mjs enforces that.
// Units: metres. x runs west to east, y runs south to north, both 0..10 on the lot.

export const LOT = { w: 10, d: 10 };
export const COOP = { x0: 2.6, y0: 6.4, y1: 8.8, curb: 0.2, plate: 2.4, pitch: 22, sheet: 2.44 };
// Same house, two sizes. 'lean' is the bamboo, net and cement build of the west bay. Standard is lumber and steel with a second bay.
export const OPTS = {
  lean: { key: 'lean', name: 'Bamboo and net', model: 'model.glb', bays: 1, hens: 24, x1: 5.0, roofX0: 1.9, roofX1: 5.7, sheets: 5, popholes: [2.7, 3.9],
    roosts: { n: 4, len: 2.1, x0: 3.75, step: 0.36, y0: 6.55, h: 0.6 }, nests: { cols: 3, rows: 2, size: 0.35, x0: 2.85, h: 0.5 },
    feeders: [[3.05, 7.9], [3.35, 7.1]], drumX: 5.95 },
  std: { key: 'std', name: 'Standard', model: 'model-standard.glb', bays: 2, hens: 36, x1: 7.4, roofX0: 1.96, roofX1: 8.04, sheets: 8, popholes: [3.1, 4.5, 5.9],
    roosts: { n: 6, len: 2.1, x0: 5.3, step: 0.36, y0: 6.55, h: 0.6 }, nests: { cols: 4, rows: 2, size: 0.35, x0: 3.2, h: 0.5 },
    feeders: [[3.4, 7.9], [4.1, 7.2], [4.8, 7.8]], drumX: 8.3 },
};
export const APRON = { x0: 2.6, x1: 7.4, y0: 5.4, y1: 6.4 };
export const COMPOST = { x0: 7.9, x1: 9.9, y0: 0.6, y1: 1.8 };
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
    ['Indoor density', 'max 6 hens per m2', o.hens / a.coop, 'hens per m2', v => v <= 6],
    ['Range density, all range counted', 'max 1 hen per m2', o.hens / a.range, 'hens per m2', v => v <= 1],
    ['Range density, one paddock resting', 'max 1 hen per m2', o.hens / minOpen, 'hens per m2', v => v <= 1],
    ['Perch length', 'min 0.31 m per hen', (o.roosts.n * o.roosts.len) / o.hens, 'm per hen', v => v >= 0.31],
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
const mix = concrete(), inPoles = poles(CUTS.house), outPoles = poles(CUTS.outside);

// What the family already grows. These lines of the bamboo build cost nothing but work.
export const OWN = {
  'Bamboo poles for the house, 6 m, 8 to 10 cm thick': 'our bamboo',
  'Bamboo poles for outside, 6 m': 'our bamboo',
  'Coconut fronds for shade': 'our coconut trees',
  'Rice hull bedding': 'dried coconut husk dust and dry banana leaves instead',
};
export const CULMS = Math.ceil((inPoles + outPoles) / 2); // one full-grown stem gives about two good 6 m poles
export const BANANAS = [[0.8, 0.8, 2.1], [2.45, 0.85, 1.7], [1.6, 1.75, 1.9], [0.75, 5.65, 2.0], [1.95, 5.6, 1.6]]; // [x, y, height], all in paddock A
export const COCONUTS = [[-6.2, 6.2, 4.4], [12.4, 15.7, 4.8]]; // [x, y, height], drawn as an example of a safe distance
export const CLEAR = 6; // a crown reaches about 4.5 m from the trunk, plus room for a nut that bounces

// Colours of the bamboo build, used by the model and by the legend on the page.
export const LOOK = { bamboo: '#d9b25f', net: '#2fa36b', wire: '#cfd6da', cement: '#b9b4aa', roof: '#a9826a', frond: '#8f9a4c', banana: '#5fa03c' };
export const MADE_OF = [
  ['bamboo', 'Our bamboo', 'frame, perches, gates, low fence strips'], ['frond', 'Our coconut fronds', 'shade frames, small roofs, a heat mat on the house'], ['banana', 'Our bananas', 'shade and greens in paddock A'], ['net', 'Plastic net', 'boundary and paddocks, day use only'], ['wire', 'Metal wire', 'all walls of the night house, and a skirt on the ground'],
  ['cement', 'Cement', 'four footings and a slab under the perches'], ['roof', 'Used roof sheets', 'ten good second-hand sheets'],
];

// Materials: [name, unit, lean, standard, note]. Prices live outside this repository.
export const MATERIALS = [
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
    ['Buckets, brush, rake, shovel', 'set', 0.5, 1, 'Bamboo build: borrow half.'],
    ['Solar light with motion sensor', 'pc', 0, 1, 'At the door. Scares dogs and people, not a laying light.'],
    ['Vitamins and electrolytes', 'lot', 1, 1, ''],
    ['Layout set: 50 m tape, string, 10 m clear hose, line level, plumb bob, lime', 'set', 0.5, 1, 'Bamboo build: borrow the tape and plumb bob.'],
  ] },
  { group: 'Birds and first month', items: [
    ['ISA Brown type pullets, 16 weeks, vaccinated', 'head', 24, 36, ''],
    ['Pre-lay or layer mash, 50 kg', 'sack', 2, 3, 'About 3 to 4 weeks.'],
    ['Vet visit, dropping test, dewormer if needed', 'lot', 1, 1, ''],
    ['Barangay and town papers', 'lot', 1, 1, ''],
  ] },
  { group: 'Labour', items: [
    ['Carpenter plus helper', 'day', 0, 6, 'Bamboo build: family labour.'],
  ] },
];

export const MONTH = 30.4;
export const LAY = { alive: 0.97, rate: 0.75 }; // assumed share of hens alive, and laying on a given day
export const eggsMonth = o => o.hens * LAY.alive * LAY.rate * MONTH;
// South roof slope only, 80% caught, in the driest month of the local average (mm).
export const DRIEST_MM = 68;
export function rain(o = OPTS.lean) {
  const roof = (o.roofX1 - o.roofX0) * roofRun;
  return { roof, driestPerDay: (DRIEST_MM * roof * 0.8) / MONTH, needLow: o.hens * 0.25, needHigh: o.hens * 0.4, drumDays: 200 / (o.hens * 0.4) };
}

// Storm check, rough. Wind pressure 0.613 v2 with a net lift factor of 1.0 on the whole roof, as kilograms of force.
export const uplift = (kph, o = OPTS.lean) => (0.613 * (kph / 3.6) ** 2 * (o.roofX1 - o.roofX0) * 2 * roofRun) / 9.81;
export const footingKg = (o = OPTS.lean) => (o.bays + 1) * 2 * 0.3 * 0.3 * 0.6 * 2300;

// d is one text for both builds, or [bamboo, standard].
const STAGE_TEXT = [
  { t: 'Survey', wk: 'Week 1', d: 'Clear the lot. Find north and the fall of the ground. Set the four corners, square them with 6-8-10 triangles and check that both diagonals read 14.14 m. Look up as well: no coconut crown may hang over the house, the gate or the run. Run string lines for the house and the paddocks.' },
  { t: 'Site prep', wk: 'Week 2', d: 'Strip weeds and topsoil under the house and keep the topsoil for the range. Build the pad 20 cm above the ground around it. Cut the shallow drain along the south side. Sow grass now so it has weeks to root.' },
  { t: 'Posts', wk: 'Week 2 to 3', d: ['Four footings, 30 x 30 x 60 cm, each with a plinth 20 cm above the ground and a hooked bar sticking up. The bamboo post slides over the bar and its bottom joint is filled with mortar. Bamboo never touches soil. Pour the thin slab where the perches will be. Plant live kakawate fence posts every 1.7 m.', 'Dig six footings, 30 x 30 x 60 cm. Cast hooked bars in them so the posts sit on concrete, not in soil. Plumb each post both ways. Set GI fence pipes every 2.5 m.'] },
  { t: 'Frame', wk: 'Week 3', d: ['Treated bamboo. Cut a saddle in the top of each post so the plate sits in it, bolt it, then lash over the bolt. Cut every end just past a node. Drill first, never nail bare bamboo, or it splits. Then ties, ridge, rafters at 22 degrees, and a brace in every corner.', 'Top plates level at 2.4 m, cross ties, ridge, then rafters at 22 degrees. Strap every joint from rafter to plate to post to footing. In typhoon country this chain matters more than anything else in the house.'] },
  { t: 'Roof', wk: 'Week 3', d: ['Bamboo purlins, then ten used 8 ft sheets, five on each slope. Wash them and hold each one up to the sun to find holes. Wire every purlin down to its rafter. Hang the split bamboo gutter, set the drum, and bury the four rope anchors now.', 'Purlins, then 8 ft sheets, eight on each slope. Fix every second corrugation at the eaves and ridge. Leave a small gap under the ridge roll so hot air gets out. Hang the gutter and set the drum.'] },
  { t: 'Fence and walls', wk: 'Week 4', d: ['Night house first, all in metal: fine mesh 60 cm up and 30 cm out along the ground, chicken wire above it up to the roof. Then the 40 m of net on a rope between the live posts, with five split bamboo strips along the bottom. Dividers, hurdles and gate last.', 'Hollow block curb, fine mesh low, chicken wire high. Close the 40 m boundary before anything else goes in. Then the paddock dividers, hurdles and the main gate.'] },
  { t: 'Fit-out', wk: 'Week 5', d: 'Perches, nests, feeders, drinkers, bedding, dust bath, compost bay, shade and trees. Wash and disinfect, then leave the house empty for a week.' },
  { t: 'Birds', wk: 'Week 6 on', d: 'The pullets arrive at 16 weeks old. Keep them shut in the house for 14 days. Then open the apron, then two paddocks at a time while the third rests.' },
];

export const stages = (o = OPTS.lean) => STAGE_TEXT.map(s => ({ ...s, d: Array.isArray(s.d) ? s.d[o.key === 'lean' ? 0 : 1] : s.d }));

// Labelled parts. at = [x, height, y]. stage = when it appears.
export function parts(o = OPTS.lean) {
  const a = areas(o), r = rain(o), f = (v, n = 1) => v.toFixed(n), w = o.x1 - COOP.x0, mid = (COOP.x0 + o.x1) / 2;
  const nests = o.nests.cols * o.nests.rows, ro = o.roosts, lean = o.key === 'lean';
  return [
  { group: 'Night house', items: [
    { tag: 'H', name: 'Night house', at: [mid, 3.05, 7.6], stage: 3, r: 4, d: `${f(w)} x 2.4 m, ${f(a.coop)} sqm for ${o.hens} hens. ${lean ? 'Treated bamboo frame on concrete feet, metal wire on every wall. It is the west half of the full house, and a second bay can join it later.' : 'The long side runs east to west, so the low sun stays off the side walls.'} The north and south walls are open mesh, so both the northeast and southwest winds blow straight through.` },
    { tag: 'R', name: 'Roof', at: [o.roofX1 - 0.4, 2.5, 6.6], stage: 4, r: 4, d: `Gable at 22 degrees, ${o.sheets * 2} ${lean ? 'used' : 'new'} GI sheets of 8 ft with no cutting. ${lean ? 'Used sheets beat nipa here: they last longer, hold no rats, and give clean rainwater. In the hot months a frond mat on the north slope cools it, and the gutter side stays bare. Take the mat off before the rains.' : ''} The eaves reach ${f(overhang, 2)} m past the walls, which keeps rain off the bedding and shades the apron. Eave edge at ${f(eaveH, 2)} m, ridge at ${f(ridgeH, 2)} m.` },
    { tag: 'N', name: 'Nest boxes', at: [o.nests.x0 + (o.nests.cols * o.nests.size) / 2, 1.35, 9.1], stage: 6, r: 2.8, d: `${nests} boxes, 35 x 35 cm, two rows of ${o.nests.cols}. They hang outside the north wall with a lid, so you collect eggs from the back walk without going in.` },
    { tag: 'P', name: 'Perches', at: [ro.x0 + (ro.n - 1) * ro.step / 2, 0.95, 7.9], stage: 6, r: 2.8, d: `${ro.n} ${lean ? 'bamboo ' : ''}bars of 2.1 m, 60 cm up and 36 cm apart. That is ${f((ro.n * ro.len * 100) / o.hens, 0)} cm for each hen, and the standard asks 31.` },
    { tag: 'F', name: 'Feeders', at: [o.feeders[1][0], 0.8, o.feeders[1][1]], stage: 6, r: 2.4, d: `${o.feeders.length} hanging feeders. Set the rim at the height of the hens' backs so they spill less. Feed inside the house only, so wild birds and rats get none.` },
    { tag: 'D', name: 'Drinkers', at: [COOP.x0 + 0.2, 0.75, 6.95], stage: 6, r: 2.4, d: `${lean ? 'Two 6 L drinkers, filled from the drum. Nipples with cups can come later.' : 'Six nipples with cups on a low pipe fed by the drum, and two 6 L drinkers as a spare.'} ${o.hens} hens drink about ${f(r.needLow, 0)} to ${f(r.needHigh, 0)} litres a day.` },
    { tag: 'S', name: 'Popholes', at: [o.popholes[o.popholes.length - 1] + 0.5, 0.85, 6.3], stage: 5, r: 2.8, d: `${o.popholes.length} low doors, 1.00 m wide and 0.46 m high, open to the apron. Shut them every evening. It costs nothing and is the best defence you have.` },
  ] },
  { group: 'Range', items: [
    { tag: 'V', name: 'Dry apron and dust bath', at: [4.0, 0.35, 5.75], stage: 6, r: 3, d: 'A 4.8 x 1.0 m strip of sand and gravel in front of the house, dry where the eaves cover it. Hens still get out when the paddocks are too wet, and one end is a dust bath of sand, soil and wood ash.' },
    { tag: 'A', name: lean ? 'Paddock A, the banana grove' : 'Paddock A', at: [1.5, 0.35, 2.4], stage: 5, r: 4.4, d: `${f(a.A)} sqm. ${lean ? 'Five banana plants drink up the manure and cool the ground. Put a ring of husks and split bamboo around each young one, or the hens dig it out. ' : ''}Two paddocks are open and one rests. Move every two weeks, or sooner when grass is shorter than your thumb.` },
    { tag: 'B', name: 'Paddock B', at: [5, 0.3, 2.6], stage: 5, r: 4.4, d: `${f(a.B)} sqm, straight out from the house.` },
    { tag: 'C', name: 'Paddock C', at: [8.7, 0.35, 5.9], stage: 5, r: 4.4, d: `${f(a.C)} sqm after the compost bay is taken out.` },
    { tag: 'T', name: lean ? 'Shade' : 'Trees and shade net', at: [1.7, 2.15, 3.8], stage: 6, r: 4.5, d: 'Hens will not cross open ground if they fear hawks. ' + (lean ? 'Woven coconut fronds on bamboo frames' : 'Nets on bamboo poles') + ' give shade now. Malunggay, banana and calamansi take over later and feed the birds and you.' },
    ...(lean ? [{ tag: 'I', name: 'Coconut trees', at: [COCONUTS[0][0], 2.4, COCONUTS[0][1]], stage: 0, r: 7, d: `They give fronds for shade, husks for bedding and coconut waste for a small treat. They must not stand over the farm: a falling nut can kill. Keep the house, gate and run at least ${CLEAR} m from any trunk. The trees drawn here only show that distance. Never cut one without a permit from the Philippine Coconut Authority.` }] : []),
  ] },
  ...(lean ? [{ group: 'Bamboo, net and cement', items: [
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
    { tag: 'Q', name: 'Sick pen', at: [9.05, 1.25, 9.1], stage: 6, r: 3, d: 'A small separate pen for a sick bird. If you ever raise chicks, this is the brooder too.' },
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
  [[0.35, 7.3], [0.35, 8.5], '1.20'], [[0, 6.75], [2.6, 6.75], '2.60'],
];

export const WEEKS = [
  ['6 weeks before', 'Bamboo', `Cut about ${CULMS} ripe stems from our own bamboo, 3 years or older. Mark them first. Soak them for 2 weeks and dry them in the shade for 3 to 4. Start collecting fallen fronds and drying husks.`],
  ['1', 'Paper and pegs', 'Ask the barangay and the town hall if the flock is allowed there. Ask 10 neighbours and 2 stores how many eggs they will take and at what price. Level and square the lot.'],
  ['2', 'Order and dig', 'Get two written pullet quotes and place a deposit for delivery in week 6. Buy materials. Pad, drain, footings. Sow grass, move five banana suckers into paddock A, plant cuttings.'],
  ['3', 'Frame and roof', 'Posts, plates, rafters, ties, roof, gutter, storm anchors. Do it in one dry spell.'],
  ['4', 'Close it in', 'Metal wire on the night house, skirt, door, popholes. Then boundary, dividers, gate.'],
  ['5', 'Fit out and rest', 'Nests, perches, feeders, water, bedding. Wash, disinfect, leave empty seven days. Buy the same feed the seller uses.'],
  ['6', 'Pullets arrive (16 weeks old)', 'Check the hatch date, weight and vaccine record first. Unload in the cool of the evening. Vitamins in the water for 3 days. House only.'],
  ['7', 'Settle', 'Still shut in. Check droppings, breathing and appetite daily. Put them on the perches at dusk until they go up alone.'],
  ['8', 'First outing, first eggs', 'Day 15: open the apron, then paddocks A and B, afternoons first. Change to layer feed at the first egg or 18 weeks. Few eggs yet.'],
  ['9', 'Train the nests', 'Pick up floor eggs at once, leave a dummy egg in the boxes. Collect twice a day. Start the egg and feed notebook.'],
  ['10', 'About half are laying', 'First rotation: C opens, A rests. First steady sales. Send a dropping sample for a worm check.'],
  ['11', 'Build the round', 'Fix delivery days with your regular buyers. Weigh ten hens. Top up bedding, clean the nests.'],
  ['12', 'Near full lay, first review', 'Expect about 17 eggs a day from 24 hens, or 26 from 36. Compare the notebook with the plan. Then decide on the second bay.'],
];
// Share of hens laying at each age in weeks. Breeder curve points 18, 20, 22 cut by 15% for a backyard.
export const CURVE = { 16: 0, 17: 0, 18: 0.06, 19: 0.2, 20: 0.44, 21: 0.6, 22: 0.75 };

