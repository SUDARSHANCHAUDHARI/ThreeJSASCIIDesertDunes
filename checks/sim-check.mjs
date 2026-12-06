// Known-answer check for the desert dunes simulation in ../index.html. It cuts the block between `// SIM-START` and
// `// SIM-END` out of the page itself, so it tests the code the page runs. Hand-worked answers:
// 1. rng(1) is deterministic and stays in 0..1; two deserts built from the same seed are identical after 20 s.
// 2. Dunes: every ridge stays between its base and base + 1.25 × its height; the ridge tables match ridge() to within
//    0.05; there are at least 4 crests, each a local high point that no nearer dune hides.
// 3. Time of day: the weights always add up to 1; switching to sunset settles within 0.02 of it in 15 s; at night the
//    sun is below the horizon and the moon above it; the day sun is higher than the sunset sun; unknown times are ignored.
// 4. Wind: a sandstorm brings the wind above 9, the haze above 0.8 and hundreds of flying grains, with more sand
//    blown off the crests than in a calm, all of it moving right on average; calm brings the wind below 1.6 and no
//    flying grains; an unknown mode is ignored.
// 5. A click is a gust: at least GUST_GRAINS grains appear near the click and spread out; a click by the crests lifts
//    extra plumes; after GUST_T s the gust is gone, and a few seconds later so are its grains.
// 6. The caravan: the first one is due in 6-12 s. Sent, it sets off at once from the left, only ever moves right,
//    crosses in (Wu + CAR_LEN + 4) / CAR_SPEED s and the next is due in 40-60 s. Sending it while it is crossing
//    changes nothing.
// 7. Drawing: every point, a fresh gust's grains included, is finite, has a size and fits the page's LAYER_MAX buffers; a crossing caravan, a night sky
//    and a sandstorm all draw; the status line reads like "desert dunes · day · breeze · caravan in N s · N grains in the air".
// Usage: node sim-check.mjs           (checks the page)
//        control: node control-sim.mjs (same check with the caravan button broken so it never sends one; must fail)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const page = () => readFileSync(here('../index.html'), 'utf8');
export const pageSim = () => {
  const m = page().match(/\/\/ SIM-START[\s\S]*?\/\/ SIM-END/);
  assert.ok(m, 'SIM-START ... SIM-END block not found in index.html');
  return m[0];
};
const layerMax = () => {
  const m = page().match(/const LAYER_MAX = \[([\d,\s]+)\]/);
  assert.ok(m, 'LAYER_MAX not found in index.html');
  return m[1].split(',').map(Number);
};

const NAMES = ['rng', 'makeSim', 'stepSim', 'poke', 'sendCaravan', 'setTime', 'setWind', 'emitDynamic', 'statusText',
               'ridge', 'rAt', 'todW', 'skyBodies', 'LAYERS', 'WORLD_H', 'HORIZON', 'GUST_GRAINS', 'GUST_T', 'CAR_LEN',
               'CAR_SPEED', 'MAX_GRAINS'];
const load = (code) => new Function(`${code}\nreturn { ${NAMES.join(', ')} };`)();
const run = (S, sim, seconds, each) => {
  for (let i = 0; i < Math.round(seconds * 30); i++) { S.stepSim(sim, 1 / 30); if (each) each(sim); }
};
const ASPECT = 16 / 9;

export function check(code) {
  const S = load(code);

  // 1. determinism
  const r1 = S.rng(1), r2 = S.rng(1);
  for (let i = 0; i < 1000; i++) { const v = r1(); assert.ok(v >= 0 && v < 1, `rng value ${v} outside 0..1`); assert.equal(v, r2()); }
  const d1 = S.makeSim(ASPECT, 3), d2 = S.makeSim(ASPECT, 3);
  for (const d of [d1, d2]) { S.poke(d, 40, 20); S.sendCaravan(d); }
  run(S, d1, 20); run(S, d2, 20);
  const snap = (d) => [d.car, d.grains, d.gusts, d.dust.slice(0, 50), d.stars, d.wind, d.haze, d.tod, d.crests];
  assert.deepEqual(snap(d1), snap(d2), 'same seed gave different deserts');

  // 2. dunes
  const g = S.makeSim(ASPECT, 1);
  for (let i = 0; i < S.LAYERS.length; i++) {
    const [base, amp] = S.LAYERS[i];
    for (let x = -10; x < g.Wu + 10; x += 0.37) {
      const h = S.ridge(i, x);
      assert.ok(h >= base - 1e-9 && h <= base + 1.25 * amp + 1e-9, `layer ${i} ridge ${h.toFixed(2)} at ${x.toFixed(2)} outside ${base}..${base + 1.25 * amp}`);
      assert.ok(Math.abs(S.rAt(g, i, x) - h) < 0.05, `layer ${i} ridge table is off by ${Math.abs(S.rAt(g, i, x) - h).toFixed(3)} at ${x.toFixed(2)}`);
    }
  }
  assert.ok(g.crests.length >= 4, `only ${g.crests.length} crests`);
  for (const [i, x, h] of g.crests) {
    assert.ok(S.rAt(g, i, x - 0.3) <= h && S.rAt(g, i, x + 0.3) <= h, `crest at ${x.toFixed(2)} on layer ${i} is not a high point`);
    for (let j = i + 1; j < S.LAYERS.length; j++) assert.ok(S.rAt(g, j, x) < h, `crest at ${x.toFixed(2)} on layer ${i} is hidden by layer ${j}`);
  }

  // 3. time of day
  const t = S.makeSim(ASPECT, 1);
  const sumW = (w) => w[0] + w[1] + w[2];
  for (let a = 0; a <= 2; a += 0.05) assert.ok(Math.abs(sumW(S.todW(a)) - 1) < 1e-12, `weights at ${a} add up to ${sumW(S.todW(a))}`);
  const daySun = S.skyBodies(t).sun[1];
  S.setTime(t, 'sunset');
  run(S, t, 15, (s) => assert.ok(Math.abs(sumW(s.w) - 1) < 1e-12, 'weights stopped adding up to 1'));
  assert.ok(Math.abs(t.tod - 1) < 0.02, `sunset only reached ${t.tod.toFixed(3)}`);
  assert.ok(S.skyBodies(t).sun[1] < daySun - 10, 'the sunset sun is not lower than the day sun');
  S.setTime(t, 'night');
  run(S, t, 15);
  const sky = S.skyBodies(t);
  assert.ok(sky.sun[1] + sky.sun[2] < S.HORIZON, `the sun is still up at night (y ${sky.sun[1].toFixed(2)})`);
  assert.ok(sky.moon[1] > S.HORIZON + 10, `the moon is not up at night (y ${sky.moon[1].toFixed(2)})`);
  S.setTime(t, 'noon');
  assert.equal(t.time, 'night', 'an unknown time of day was accepted');

  // 4. wind
  const calm = S.makeSim(ASPECT, 1, 'day', 'calm'), storm = S.makeSim(ASPECT, 1, 'day', 'sandstorm');
  let calmGrains = 0, stormGrains = 0;
  run(S, calm, 10, (s) => { calmGrains += s.grains.length; });
  run(S, storm, 10, (s) => { stormGrains += s.grains.length; });
  assert.ok(stormGrains > 5 * calmGrains, `a sandstorm blew ${stormGrains} grain-frames off the crests, a calm ${calmGrains}`);
  assert.ok(storm.wind > 9, `sandstorm wind only ${storm.wind.toFixed(2)}`);
  assert.ok(storm.haze > 0.8, `sandstorm haze only ${storm.haze.toFixed(2)}`);
  assert.ok(Math.floor(storm.dustN) > 800, `only ${Math.floor(storm.dustN)} flying grains in a sandstorm`);
  const vx = storm.grains.reduce((a, b) => a + b.vx, 0) / storm.grains.length;
  assert.ok(vx > 0, `grains drift ${vx.toFixed(2)} on average, not to the right`);
  for (const d of storm.dust) assert.ok(Number.isFinite(d.x + d.y), 'a flying grain is not finite');
  assert.ok(calm.wind < 1.6, `calm wind still ${calm.wind.toFixed(2)}`);
  assert.equal(Math.floor(calm.dustN), 0, 'flying grains in a calm');
  S.setWind(calm, 'hurricane');
  assert.equal(calm.windMode, 'calm', 'an unknown wind was accepted');

  // 5. gusts
  const u = S.makeSim(ASPECT, 1, 'day', 'calm');
  run(S, u, 3);
  const before = u.grains.length, [ci, cx, cy] = u.crests[Math.floor(u.crests.length / 2)];
  assert.equal(S.poke(u, cx, cy - 2), 'a gust lifts sand off the crests');
  assert.ok(u.grains.length - before >= S.GUST_GRAINS, `a gust added only ${u.grains.length - before} grains`);
  const spread = (s) => { const gs = s.grains.slice(before, before + S.GUST_GRAINS); return gs.reduce((a, q) => a + Math.hypot(q.x - cx, q.y - cy + 2), 0) / gs.length; };
  const s0 = spread(u);
  run(S, u, 0.3);
  assert.ok(spread(u) > s0 + 1, `gust grains did not spread (${s0.toFixed(2)} to ${spread(u).toFixed(2)})`);
  let peak = 0;
  run(S, u, S.GUST_T, (s) => { peak = Math.max(peak, s.grains.length); });
  assert.equal(u.gusts.length, 0, 'the gust did not die down');
  run(S, u, 5);
  assert.ok(u.grains.length < 30, `${u.grains.length} grains still in the air 5 s after a gust in a calm`);
  assert.ok(peak <= S.MAX_GRAINS, `${peak} grains is more than MAX_GRAINS`);
  assert.equal(ci >= 0, true);
  assert.equal(S.poke(u, u.Wu / 2, 59), 'a gust sweeps the sand', 'a gust high in the sky reached a crest');

  // 6. the caravan
  const c = S.makeSim(ASPECT, 1);
  assert.equal(c.car.state, 'gone');
  assert.ok(c.car.timer >= 6 && c.car.timer <= 12, `first caravan due in ${c.car.timer} s`);
  assert.equal(S.sendCaravan(c), 'a caravan sets off');
  let lastX = -Infinity, steps = 0, started = false;
  for (let i = 1; i <= 200 * 30; i++) {
    S.stepSim(c, 1 / 30);
    if (i === 1) { assert.equal(c.car.state, 'cross', 'a sent caravan did not set off'); assert.ok(c.car.x < 0, 'the caravan did not start off the left edge'); started = true; }
    if (c.car.state === 'gone') break;
    assert.ok(c.car.x >= lastX, 'the caravan moved backwards');
    lastX = c.car.x; steps = i;
    if (i === 60) assert.equal(S.sendCaravan(c), 'the caravan is already crossing');
  }
  assert.ok(started && c.car.state === 'gone', 'the caravan never finished crossing');
  const want = (c.Wu + S.CAR_LEN + 4) / S.CAR_SPEED;
  assert.ok(Math.abs(steps / 30 - want) < 0.2, `the caravan took ${(steps / 30).toFixed(2)} s to cross, not ${want.toFixed(2)}`);
  assert.ok(c.car.timer >= 39.9 && c.car.timer <= 60, `next caravan due in ${c.car.timer} s`);

  // 7. drawing and status
  const max = layerMax();
  const ok = (x, y, r, gg, b, size) => assert.ok(size > 0 && Number.isFinite(x + y + r + gg + b + size), 'a point is not finite');
  for (const [time, wind] of [['day', 'sandstorm'], ['sunset', 'breeze'], ['night', 'calm']]) {
    const s7 = S.makeSim(ASPECT, 1, time, wind);
    S.sendCaravan(s7);
    S.poke(s7, s7.Wu / 2, 15);
    run(S, s7, 0.5);
    S.emitDynamic(s7, (x, y, r, gg, b, size) => ok(x, y, r, gg, b, size));   // the gust's own grains draw too
    run(S, s7, 13.5);
    const n = [0, 0, 0, 0, 0, 0];
    S.emitDynamic(s7, (x, y, r, gg, b, size, layer) => { n[layer]++; ok(x, y, r, gg, b, size); });
    assert.ok(n[1] > 300 && n[2] > 1500, `${time}: grass or caravan drew too little: ${n}`);
    if (time === 'night') assert.ok(n[0] > 80 && n[5] === 2, `night sky or lantern drew too little: ${n}`);
    if (wind === 'sandstorm') assert.ok(n[4] > 800 && n[3] > 100, `sandstorm drew too little: ${n}`);
    for (let i = 0; i < 6; i++) assert.ok(n[i] <= max[i], `${time}: layer ${i} needs ${n[i]} points but LAYER_MAX holds ${max[i]}`);
  }
  const s8 = S.makeSim(ASPECT, 1);
  assert.match(S.statusText(s8), /^desert dunes · day · breeze · caravan in \d+ s · \d+ grains in the air$/);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  check(pageSim());
  console.log('sim-check passed: determinism, dune ridges and crests, time of day, wind modes, gusts, caravan crossing, drawing and status');
}
