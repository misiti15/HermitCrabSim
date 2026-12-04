// Open-ended growth (engine v3). Nothing in here has a ceiling:
//  - Discoveries are techniques, customs and ideas with a real effect. They
//    spread by teaching, build on each other, and can be built on forever.
//  - Body features are new, heritable anatomy (beyond size) that appear through
//    use, mutation in offspring, or deliberate adaptation by a capable mind,
//    and keep strengthening with use.
// Both feed the same set of effects, which the engine applies to daily life.

// What a discovery or feature can do. Shown to Claude so its proposals map
// onto real mechanics.
export const KINDS = {
  food: 'food lasts longer / hunger rises more slowly',
  water: 'gills stay damp longer / less thirst',
  shelter: 'safer resting, less stress',
  build: 'building goes faster',
  travel: 'moving and crossing between places is easier',
  mind: 'learning and thinking come more easily',
  sense: 'sharper senses, more noticed while exploring',
  social: 'bonds grow faster, the group is closer',
  language: 'more talking, words and ideas spread faster',
  voice: 'a wider range of sounds',
  body: 'the body adapts more at each molt',
  reproduction: 'eggs and young survive; enough of it lets young be raised without a sea',
  structure: 'a new kind of structure the group can build',
  health: 'longer life',
};
export const KIND_LIST = Object.keys(KINDS);

const KIND_DESC = {
  food: 'makes food last and go further', water: 'keeps their gills damp for longer', shelter: 'makes resting places safer',
  build: 'makes building easier', travel: 'makes getting around easier', mind: 'helps them remember and think',
  sense: 'sharpens what they notice', social: 'brings the group closer', language: 'helps ideas pass between crabs',
  voice: 'widens the sounds they make', body: 'helps bodies change at molts', reproduction: 'helps eggs and young survive',
  structure: 'is the plan for a new kind of structure', health: 'helps them live longer',
};
const TECHNIQUES = ['stacking', 'weaving', 'soaking', 'burying', 'rolling', 'sorting', 'marking', 'wedging', 'carrying', 'sharing', 'layering', 'tapping', 'folding', 'scraping', 'packing', 'drying', 'warming', 'counting', 'circling', 'tending'];
const MATERIALS = ['moss', 'shells', 'sand', 'pellets', 'sponge fibres', 'coconut husk', 'water drops', 'pebbles', 'leaf bits', 'old exoskeletons', 'shell fragments', 'damp soil'];
const STRUCTURE_WORDS = [['moss', 'shell', 'sand', 'husk', 'pebble', 'sponge', 'fibre', 'exoskeleton'], ['dome', 'tower', 'ring', 'tunnel', 'shelf', 'bridge', 'wall', 'nest', 'pool', 'arch', 'maze', 'stair']];

// Body features: kind → parts and descriptors, plus which visible body trait
// it also nudges so the 3D view shows the change.
const FEATURE_PARTS = {
  travel: [['walking legs', 'leg joints', 'leg tips'], ['long-jointed', 'padded', 'hooked', 'spined', 'springy'], 'legLen'],
  water: [['gill chambers', 'abdomen skin', 'water pouch'], ['enlarged', 'sealed', 'folded', 'moisture-holding'], null],
  shelter: [['carapace', 'back plates', 'abdomen'], ['plated', 'ridged', 'spiny', 'thickened'], 'armor'],
  sense: [['eyestalks', 'antennules', 'antennae', 'leg hairs'], ['feathered', 'extra-long', 'branched', 'light-sensitive'], 'antenna'],
  build: [['small claw', 'mouthparts', 'claw tips'], ['toothed', 'spoon-shaped', 'pincer-fine', 'jointed'], 'clawR'],
  voice: [['stridulating ridges', 'throat chamber', 'mouthparts'], ['resonant', 'fluted', 'ridged', 'humming'], 'voice'],
  mind: [['head', 'eyestalk base'], ['domed', 'enlarged', 'swollen'], 'cranium'],
  social: [['body colouring', 'claw markings', 'back spots'], ['patterned', 'bright', 'colour-shifting', 'faintly glowing'], null],
  reproduction: [['brood pouch', 'egg-carrying limbs', 'abdomen'], ['sealed', 'enlarged', 'humid', 'nursery'], null],
  food: [['gut', 'mouthparts', 'stomach mill'], ['efficient', 'grinding', 'slow-burning'], null],
  health: [['carapace', 'organs', 'blood'], ['self-mending', 'resilient', 'long-lasting'], null],
  body: [['joints', 'skin'], ['flexible', 'fast-changing', 'adaptable'], 'posture'],
};
export const FEATURE_TRAIT = Object.fromEntries(Object.entries(FEATURE_PARTS).map(([k, v]) => [k, v[2]]));
const FEATURE_KINDS = Object.keys(FEATURE_PARTS);

const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const roman = (n) => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n);

// Sum of effects for one crab: discoveries it knows + its own body features.
export function effectsOf(c, world) {
  const fx = Object.fromEntries(KIND_LIST.map((k) => [k, 0]));
  const disc = world.culture.discoveries ?? [];
  for (const key of Object.keys(c.mind.caps)) {
    if (!key.startsWith('discovery:')) continue;
    const d = disc[Number(key.split(':')[1]) - 1];
    if (d) fx[d.kind ?? 'mind'] += d.strength ?? 0.1;
  }
  for (const f of Object.values(c.body.features ?? {})) fx[f.kind] = (fx[f.kind] ?? 0) + f.level;
  return fx;
}

// A crab works something out on its own (used when there is no Claude idea,
// and alongside them). Kind follows what its life is actually like.
export function inventDiscovery(c, world, rng, dayIndex) {
  const disc = (world.culture.discoveries = world.culture.discoveries ?? []);
  const u = c._day;
  const weights = [
    ['food', 0.5 + (u?.eaten ?? 0) * 0.2], ['water', 0.5 + (u?.drank ?? 0) * 0.2], ['shelter', 0.4 + c.mood.stress],
    ['build', 0.2 + (u?.built ?? 0) / 60], ['travel', 0.3 + (u?.explored ?? 0) / 800 + c.mind.restlessness], ['mind', 0.5],
    ['sense', 0.3 + (u?.newCells ?? 0) * 0.1], ['social', 0.3 + (u?.social ?? 0) * 0.03], ['language', 0.2 + (u?.talks ?? 0) * 0.05],
    ['voice', 0.15], ['body', 0.2 + (c.molt.stage !== 'none' ? 1 : 0)], ['reproduction', 0.15 + (world.larvae.length ? 0.5 : 0) + (c.gravid ? 1 : 0)],
    ['structure', c.mind.caps.construction !== undefined ? 0.6 : 0], ['health', 0.15],
  ];
  const kind = rng.weighted(weights);
  // Build on something it already knows, sometimes.
  const known = Object.keys(c.mind.caps).filter((k) => k.startsWith('discovery:')).map((k) => disc[Number(k.split(':')[1]) - 1]).filter(Boolean);
  const base = known.length && rng.chance(0.45) ? rng.pick(known) : null;
  let name, desc, root, tier = 1, k = kind;
  if (base) {
    root = base.root ?? base.name; tier = (base.tier ?? 1) + 1; k = base.kind ?? kind;
    name = `${root} ${roman(tier)}`;
    desc = `A better version of ${root.toLowerCase()}, worked out by building on what was already known.`;
  } else if (kind === 'structure') {
    name = cap1(`${rng.pick(STRUCTURE_WORDS[0])} ${rng.pick(STRUCTURE_WORDS[1])}`);
    root = name; desc = `The idea for a new kind of structure: a ${name.toLowerCase()}.`;
  } else {
    name = cap1(`${rng.pick(MATERIALS)} ${rng.pick(TECHNIQUES)}`);
    root = name; desc = `A way of ${name.toLowerCase().split(' ').slice(-1)[0]} ${name.toLowerCase().split(' ').slice(0, -1).join(' ')} that ${KIND_DESC[kind]}.`;
  }
  if (disc.some((d) => d.name === name)) return null;
  return addDiscovery(world, c, { name, desc, kind: k, root, tier, buildsOn: base ? disc.indexOf(base) + 1 : null, strength: round(rng.range(0.08, 0.2) * (1 + 0.25 * (tier - 1))) }, dayIndex);
}

export function addDiscovery(world, c, d, dayIndex) {
  const disc = (world.culture.discoveries = world.culture.discoveries ?? []);
  const entry = { name: d.name, desc: d.desc, kind: KINDS[d.kind] ? d.kind : 'mind', strength: d.strength ?? 0.12, by: c.id, day: dayIndex, neuro: round(c.mind.neuro * 0.8), root: d.root ?? d.name, tier: d.tier ?? 1, buildsOn: d.buildsOn ?? null };
  disc.push(entry);
  const n = disc.length;
  c.mind.caps[`discovery:${n}`] = dayIndex;
  return { entry, n };
}

// A new heritable body feature of a given kind.
export function newFeature(kind, rng, dayIndex, level) {
  const k = FEATURE_PARTS[kind] ? kind : rng.pick(FEATURE_KINDS);
  const [parts, adjs] = FEATURE_PARTS[k];
  return { name: `${rng.pick(adjs)} ${rng.pick(parts)}`, kind: k, level: round(level), since: dayIndex };
}
export function randomFeatureKind(rng) { return rng.pick(FEATURE_KINDS); }

// Soft, unbounded growth: full increments below 1, slowing (never stopping) above.
export function grow(v, inc) {
  return Math.max(0, v + (v > 1 && inc > 0 ? inc / v : inc));
}

const round = (v, d = 4) => Math.round(v * 10 ** d) / 10 ** d;
