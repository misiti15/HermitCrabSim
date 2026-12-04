// Rewrites ONLY the headline/highlight text of past days, by replaying the
// colony from genesis with each day's stored minds and checking that every
// track, word, thought and event matches the stored day exactly. If anything
// differs, nothing is written. Crab history is never altered.
import { createWorld } from '../sim/genesis.js';
import { simulateDay } from '../sim/engine.js';
import { paths, readJSON, writeJSON, addDays } from './lib.js';

const write = process.argv.includes('--write');
const stored = readJSON(paths.world());
const index = readJSON(paths.index());
let world = createWorld({ seed: stored.seed, startDate: stored.genesisDate, timezone: stored.timezone });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const updates = [];
for (let date = stored.genesisDate; date <= stored.lastSimulatedDate; date = addDays(date, 1)) {
  const old = readJSON(paths.day(date));
  const m = readJSON(paths.minds(date));
  const { world: w2, day } = simulateDay(world, date, { ...m, source: m.source });
  world = w2;
  for (const k of ['tracks', 'speech', 'thoughts', 'events', 'narration']) {
    if (!same(old[k], day[k])) { console.error(`${date}: replay differs in "${k}". Nothing written.`); process.exit(1); }
  }
  updates.push({ date, old, headline: day.headline, highlights: day.highlights });
  console.log(`${date}  ${day.headline}`);
}
const strip = (w) => JSON.stringify({ ...w, crabs: w.crabs.map((c) => ({ ...c, mind: { ...c.mind, thoughts: undefined, focus: undefined } })) });
if (strip(world) !== strip(stored)) { console.error('Final world differs from world.json. Nothing written.'); process.exit(1); }
console.log('Replay matches stored history exactly.');
if (!write) { console.log('(dry run; pass --write to save)'); process.exit(0); }
for (const u of updates) {
  writeJSON(paths.day(u.date), { ...u.old, headline: u.headline, highlights: u.highlights, headlineRebuiltWithEngine: 2 });
  const e = index.days.find((d) => d.date === u.date);
  if (e) { e.headline = u.headline; e.highlights = u.highlights.filter((h) => !u.headline.includes(h)).slice(0, 3); }
}
writeJSON(paths.index(), index, true);
console.log(`Updated headlines for ${updates.length} days.`);
