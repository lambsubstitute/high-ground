import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, step, spawn, hotbox, resize, viewSize, aimAt, living, offer, accuracy, rng, groundY, centre, muzzle, multiplier, PLANTS } from '../js/sim.js';
import { LEVELS, UPGRADES } from '../js/content.js';
import { play } from './bot.js';
const quiet = (o = {}) => { const g = createGame({ W: 1280, H: 720, ...o }); g.queue = [{ t: 1e9, kind: 'para' }]; return g; };
const run = (g, s) => { for (let i = 0; i < s * 60; i++) step(g, 1 / 60); };
const SHAPES = [[1280, 720], [640, 1385], [1500, 693]];

test('the view fits every screen shape without stretching', () => {
  for (const [w, h] of [[390, 844], [844, 390], [1920, 1080], [768, 1024], [320, 568], [3440, 1440]]) { const v = viewSize(w, h); assert.ok(Math.abs(v.W / v.H - w / h) < 1e-9); assert.ok(v.W >= 640 && v.W <= 1500); }
});
test('plants all fit on screen and stay clear of the van', () => {
  for (const [W, H] of SHAPES) { const g = createGame({ W, H }); assert.equal(g.plants.length, PLANTS); for (const p of g.plants) { assert.ok(p.x > 30 && p.x < W - 30); assert.ok(Math.abs(p.x - W / 2) > 100); } }
});
test('same seed, same game', () => { const a = play(2, { seed: 5 }), b = play(2, { seed: 5 }); assert.equal(a.score, b.score); assert.equal(a.t, b.t); });
test('holding fire overheats the cannon, letting go cools it', () => { const g = quiet(); g.firing = true; run(g, 4); assert.ok(g.events.some(e => e.type === 'jam')); g.firing = false; run(g, 3); assert.equal(g.heat, 0); assert.ok(g.jam <= 0); });
test('an aimed shot chills a trooper, who then sits down and goes', () => {
  const g = quiet(), f = spawn(g, 'para', { x: 300, y: 300, vy: 1 }); g.firing = true;
  for (let i = 0; i < 90 && f.state !== 'chill'; i++) { const c = centre(f); aimAt(g, c.x, c.y); step(g, 1 / 60); }
  assert.equal(f.state, 'chill'); assert.ok(g.score >= 100); g.firing = false; run(g, 12); assert.equal(g.foes.length, 0); assert.equal(living(g), PLANTS);
});
test('troopers on the ground can be hit beside the van and at the edges', () => {
  for (const [W, H] of SHAPES) for (const x of [30, W / 2 - 130, W / 2 + 130, W - 30]) { const g = quiet({ W, H }), f = spawn(g, 'para', { x, y: groundY(g) - 1, vy: 60 }); g.firing = true; for (let i = 0; i < 150 && f.state !== 'chill'; i++) { const c = centre(f); aimAt(g, c.x, c.y); step(g, 1 / 60); } assert.equal(f.state, 'chill', `${W}x${H} at ${x}`); }
});
test('a riot shield takes three hits', () => { const g = quiet(), f = spawn(g, 'riot', { x: 300, y: 300, vy: 1 }); assert.equal(f.hp, 3); });
test('a drone steals a plant, and hitting it brings the plant back', () => {
  const g = quiet(), f = spawn(g, 'drone'); for (let i = 0; i < 900 && f.carry == null; i++) step(g, 1 / 60); assert.notEqual(f.carry, undefined); const p = g.plants[f.carry]; assert.equal(p.alive, false); assert.equal(living(g), PLANTS); g.charge = 1; hotbox(g); assert.ok(p.alive); assert.equal(p.held, null);
});
test('a drone that gets away keeps the plant', () => { const g = quiet(); spawn(g, 'drone'); run(g, 25); assert.equal(living(g), PLANTS - 1); });
test('hotbox needs a full charge and clears the field', () => { const g = quiet(); for (let i = 0; i < 5; i++) spawn(g, 'para', { y: 200 }); assert.equal(hotbox(g), false); g.charge = 1; assert.equal(hotbox(g), true); assert.ok(g.foes.every(f => f.state === 'chill')); });
test('losing every plant ends the level once', () => { const g = quiet(); for (const p of g.plants) { p.alive = false; p.hp = 0; } run(g, 2); assert.equal(g.state, 'lost'); assert.equal(g.events.filter(e => e.type === 'lost').length, 1); });
test('the combo builds the multiplier up to five and then runs out', () => { const g = quiet(); g.combo = 500; g.comboT = 1; assert.equal(multiplier(g), 5); run(g, 1.5); assert.equal(multiplier(g), 1); });
test('turning the phone mid-game keeps everything on screen', () => { const g = createGame({ W: 640, H: 1385, level: 6 }); run(g, 12); resize(g, 1500, 693); for (const f of g.foes) if (['para', 'riot'].includes(f.kind)) assert.ok(f.x >= 0 && f.x <= 1500 && f.y <= groundY(g) + 1); run(g, 5); });
test('upgrades offered are different and never past their limit', () => { const up = {}; for (let i = 0; i < 40; i++) { const o = offer(up, rng(i + 1)); assert.equal(new Set(o).size, o.length); if (!o.length) break; up[o[0]] = (up[o[0]] || 0) + 1; } for (const k in UPGRADES) assert.equal(up[k], UPGRADES[k].max); });
test('a decent player can win every level, on every screen shape', () => { for (const [W, H] of SHAPES) for (let l = 0; l < LEVELS.length; l++) assert.equal(play(l, { W, H, react: .5, wobble: 45, seed: 3 }).state, 'won', `level ${l + 1} at ${W}x${H}`); });
test('doing nothing loses every level', () => { for (let l = 0; l < LEVELS.length; l++) assert.equal(play(l, { idle: true }).state, 'lost', `level ${l + 1}`); });
test('levels always finish, even on a second lap', () => { for (let l = 0; l < LEVELS.length; l++) assert.notEqual(play(l, { loop: 2, up: { wide: 2, quick: 2, barrel: 2 } }).state, 'play'); });
test('accuracy counts each shot once, however many rings it sends', () => {
  const g = quiet({ up: { barrel: 2 } }); g.aim = -Math.PI / 2; g.firing = true; step(g, 1 / 60); g.firing = false;
  assert.equal(g.fired, 1); assert.equal(g.shots.length, 3); assert.equal(accuracy(g), 0);
  for (const s of g.shots) spawn(g, 'para', { x: s.x, y: s.y + 30, vy: 1 }); run(g, 2);
  assert.equal(g.onTarget, 1); assert.equal(accuracy(g), 1);
  g.foes = []; g.firing = true; step(g, 1 / 60); g.firing = false; assert.equal(accuracy(g), 1, 'a shot in the air is not a miss yet'); run(g, 2); assert.equal(accuracy(g), .5);
});
test('winning pays for plants and accuracy, and never firing pays no accuracy', () => {
  const g = quiet(); g.queue = []; step(g, 1 / 60); assert.equal(g.state, 'won'); assert.equal(g.accuracy, 0); assert.equal(g.aimBonus, 0); assert.equal(g.score, 2500);
  const w = play(0, { seed: 2 }); assert.ok(w.accuracy > 0 && w.accuracy <= 100); assert.equal(w.aimBonus, w.accuracy * 20); assert.equal(w.bonus, w.plantBonus + w.aimBonus);
});
