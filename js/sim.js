// Game rules only: no drawing, no sound, no DOM. The same seed plays the same way, so tests can run it.
import { LEVELS, UPGRADES } from './content.js';

export const ROOF = 128, PLANTS = 10;
export const POINTS = { para: 100, riot: 200, drone: 150, bomber: 500, heli: 500, blimp: 5000, ufo: 10000, can: 50 };
export const HP = { para: 1, riot: 3, drone: 1, bomber: 5, heli: 7, blimp: 90, ufo: 260 };
export const SIZE = { para: 34, riot: 34, drone: 30, bomber: 52, heli: 54, blimp: 105, ufo: 88 };
const BOSS = { blimp: 1, ufo: 1 }, FOOT = { para: 1, riot: 1 };
export const HOTBOX_HITS = 24;

// Visible world: at least 640 wide (phone held upright), at most 1500 (phone on its side).
export function viewSize(pxW, pxH) {
  const a = pxW / pxH, W = Math.max(640, Math.min(1500, 720 * a));
  return { W, H: W / a };
}
export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function plantX(i, W) {
  const side = i < PLANTS / 2 ? -1 : 1, k = i < PLANTS / 2 ? PLANTS / 2 - 1 - i : i - PLANTS / 2;
  const inner = Math.min(140, W * 0.17), outer = W / 2 - 34;
  return W / 2 + side * (inner + (outer - inner) * (k / (PLANTS / 2 - 1)));
}

export function createGame({ W, H, level = 0, seed = 1, up = {}, score = 0, loop = 0 }) {
  const L = LEVELS[level], R = rng(seed + level * 977 + loop * 7919), queue = [];
  const more = 1 + loop * 0.35;
  for (const [kind, n] of Object.entries(L.mix)) {
    const count = Math.round(n * more);
    for (let i = 0; i < count; i++) {
      const u = (i + R() * 0.9) / count, waves = Math.round(L.time / 9), w = Math.min(waves - 1, Math.floor(u * waves)), into = u * waves - w;
      queue.push({ kind, t: kind === 'para' || kind === 'riot' ? 1.2 + (w + into * 0.5) / waves * L.time : 1.2 + L.time * (0.12 + u * 0.88) });
    }
  }
  for (let i = 0; i < L.crates; i++) queue.push({ kind: 'crate', t: L.time * (i + 0.6) / (L.crates + 0.3) });
  if (L.boss) queue.push({ kind: L.boss, t: L.time * 0.45 });
  queue.sort((a, b) => a.t - b.t);
  return {
    W, H, level, loop, L, R, queue, up: { ...up }, score, t: 0, state: 'play', endT: 0,
    plants: Array.from({ length: PLANTS }, (_, i) => ({ i, x: plantX(i, W), hp: 100, alive: true, held: null })),
    shots: [], foes: [], cans: [], crates: [], events: [], buffs: { triple: 0, big: 0, ice: 0 },
    aim: -Math.PI / 2, firing: false, cd: 0, heat: 0, jam: 0, combo: 0, comboT: 0, best: 0, charge: 0, hits: 0, fired: 0, onTarget: 0, chilled: 0, id: 1,
  };
}
// Deeper soil on an upright phone, so the Hotbox button sits below the plants.
export const depth = (W, H) => (H > W ? 176 : 96);
export const groundY = g => g.H - depth(g.W, g.H);
export const muzzle = g => ({ x: g.W / 2, y: groundY(g) - ROOF - 26 });
export const multiplier = g => Math.min(5, 1 + Math.floor(g.combo / 8));
export const living = g => g.plants.filter(p => p.alive || p.held).length;
const shotSpeed = g => Math.max(1050, g.H * 1.35);
const emit = (g, type, o = {}) => g.events.push({ type, ...o });
const lv = (g, k) => g.up[k] || 0;

export function resize(g, W, H) {
  const oldGround = groundY(g), fx = W / g.W; g.W = W; g.H = H;
  const fy = groundY(g) / oldGround;
  for (const list of [g.shots, g.foes, g.cans, g.crates]) for (const o of list) { o.x *= fx; o.y *= fy; if (o.tx != null) o.tx *= fx; }
  for (const p of g.plants) p.x = plantX(p.i, W);
}

// Angles run from about 55 degrees below level on the left, over the top, to the same on the right.
export function setAim(g, angle) {
  let a = angle; const lim = 0.96;
  while (a > Math.PI / 2) a -= Math.PI * 2;
  while (a <= -Math.PI * 1.5) a += Math.PI * 2;
  g.aim = Math.max(-Math.PI - lim, Math.min(lim, a));
}
export function centre(f) { return { x: f.x, y: FOOT[f.kind] ? f.y - 30 : f.y }; }
export function aimAt(g, x, y, assist = 0) {
  const m = muzzle(g);
  if (assist) {
    let best = null, bd = assist;
    for (const f of [...g.foes, ...g.cans, ...g.crates]) {
      const c = f.kind ? centre(f) : f; if (f.state === 'chill' || c.y < 0) continue;
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bd) { bd = d; best = f; }
    }
    if (best) {
      const c = best.kind ? centre(best) : best, T = Math.hypot(c.x - m.x, c.y - m.y) / shotSpeed(g);
      x = c.x + (best.vx || 0) * T; y = c.y + (best.vy || 0) * T;
    }
  }
  setAim(g, Math.atan2(y - m.y, x - m.x));
}

function nearestPlant(g, x) {
  let best = null, bd = 1e9;
  for (const p of g.plants) if (p.alive && Math.abs(p.x - x) < bd) { bd = Math.abs(p.x - x); best = p; }
  return best;
}
function hurtPlant(g, p, dmg) {
  if (!p.alive) return;
  p.hp -= dmg * (1 - 0.25 * lv(g, 'roots') * 0.8);
  p.hurt = 0.3;
  if (p.hp <= 0) { p.hp = 0; p.alive = false; emit(g, 'plantLost', { x: p.x, y: groundY(g) - 40 }); }
}

export function spawn(g, kind, o = {}) {
  const { R, W, H } = g, f = { id: g.id++, kind, hp: HP[kind], x: 60 + R() * (W - 120), y: -60, vx: 0, vy: 0, t: 0, state: 'in', flash: 0, seed: R(), ...o };
  if (BOSS[kind]) f.hp = Math.round(f.hp * (1 + g.loop * 0.4));
  f.max = f.hp;
  if (FOOT[kind]) { f.vy = o.vy || groundY(g) / g.L.fall * (kind === 'riot' ? 0.85 : 0.88 + R() * 0.3); f.state = 'fall'; }
  if (kind === 'drone') { f.vy = groundY(g) / (g.L.fall * 0.62); const t = g.plants.filter(p => p.alive && !p.held); f.target = t.length ? t[Math.floor(R() * t.length)].i : 0; }
  if (kind === 'bomber') { const d = R() < 0.5 ? 1 : -1; f.dir = d; f.x = d > 0 ? -90 : W + 90; f.y = H * (0.12 + R() * 0.1); f.vx = d * W / 6.5; f.next = 0.9; }
  if (kind === 'heli') { const d = R() < 0.5 ? 1 : -1; f.dir = d; f.x = d > 0 ? -100 : W + 100; f.y = H * (0.18 + R() * 0.12); f.tx = W * (d > 0 ? 0.15 + R() * 0.25 : 0.6 + R() * 0.25); f.drops = 3; f.next = 0.7; }
  if (kind === 'blimp') { f.x = -160; f.y = H * 0.18; f.next = 2.5; f.dir = 1; }
  if (kind === 'ufo') { f.x = W / 2; f.y = -120; f.next = 1; f.tx = W / 2; f.mode = 'move'; }
  g.foes.push(f); emit(g, 'spawn', { kind, x: f.x, y: f.y });
  return f;
}
function dropCan(g, x, y) { g.cans.push({ x, y, vx: 0, vy: groundY(g) / 3.6, t: 0 }); emit(g, 'drop', { x, y }); }
function release(g, f, back) {
  if (f.carry == null) return;
  const p = g.plants[f.carry]; f.carry = null; p.held = null;
  if (back) { p.alive = true; p.hp = Math.max(45, p.hp); emit(g, 'plantBack', { x: p.x, y: groundY(g) - 40 }); }
  else { p.alive = false; p.hp = 0; emit(g, 'plantLost', { x: f.x, y: 20 }); }
}
function damage(g, f, n, quiet) {
  if (f.state === 'chill') return;
  f.hp -= n; f.flash = 0.12;
  const c = centre(f);
  if (f.hp > 0) { emit(g, 'hit', { ...c, kind: f.kind, hp: f.hp }); return; }
  release(g, f, true);
  f.state = 'chill'; f.t = 0; g.chilled++;
  if (!quiet) { g.combo++; g.comboT = 2.6; g.best = Math.max(g.best, g.combo); }
  const pts = POINTS[f.kind] * multiplier(g); g.score += pts;
  emit(g, 'chill', { ...c, kind: f.kind, pts, combo: g.combo, id: f.id });
  if (BOSS[f.kind]) emit(g, 'bossDown', { ...c, kind: f.kind });
}
export function hotbox(g) {
  if (g.charge < 1 || g.state !== 'play') return false;
  g.charge = 0; emit(g, 'hotbox');
  for (const f of g.foes) if (f.state !== 'chill') damage(g, f, BOSS[f.kind] ? 18 : 10, true);
  g.cans.length = 0;
  return true;
}

// Share of shots that hit something, from 0 to 1. Shots still in the air at the end are not counted as misses.
export function accuracy(g) {
  const flying = new Set(g.shots.filter(s => !s.volley.hit).map(s => s.volley)).size, n = g.fired - flying;
  return n > 0 ? g.onTarget / n : 0;
}
function fire(g) {
  const m = muzzle(g), volley = { hit: false }, n = 1 + lv(g, 'barrel') + (g.buffs.triple > 0 ? 2 : 0), sp = shotSpeed(g), r = 13 * (1 + 0.25 * lv(g, 'wide')) * (g.buffs.big > 0 ? 2.1 : 1);
  for (let i = 0; i < n; i++) {
    const a = g.aim + (i - (n - 1) / 2) * 0.085;
    g.shots.push({ x: m.x + Math.cos(a) * 66, y: m.y + Math.sin(a) * 66, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r, t: 0, volley });
  }
  g.fired++; g.cd = 0.16 / (1 + 0.18 * lv(g, 'quick'));
  if (!(g.buffs.ice > 0)) g.heat += 0.062 * Math.pow(0.78, lv(g, 'cool'));
  if (g.heat >= 1) { g.heat = 1; g.jam = 1.3; emit(g, 'jam', m); }
  emit(g, 'fire', { x: m.x + Math.cos(g.aim) * 70, y: m.y + Math.sin(g.aim) * 70, a: g.aim });
}

const SECTION = { para: footman, riot: footman, drone, bomber, heli, blimp, ufo };
function footman(g, f, dt) {
  const gy = groundY(g);
  if (f.state === 'fall') { f.y += f.vy * dt; f.vx = Math.sin(f.t * 1.3 + f.seed * 6) * 18; f.x = Math.max(24, Math.min(g.W - 24, f.x + f.vx * dt)); if (f.y >= gy) { f.y = gy; f.vy = 0; f.vx = 0; f.state = 'walk'; f.t = 0; emit(g, 'land', { x: f.x, y: gy }); } return; }
  const p = nearestPlant(g, f.x); if (!p) { f.vx = 0; return; }
  const d = p.x - f.x;
  if (Math.abs(d) > 20) { f.state = 'walk'; f.vx = Math.sign(d) * (f.kind === 'riot' ? 48 : 62); f.x += f.vx * dt; }
  else { f.vx = 0; f.state = 'pull'; f.face = Math.sign(d) || 1; hurtPlant(g, p, 34 * dt); }
}
function drone(g, f, dt) {
  const gy = groundY(g);
  if (f.state === 'in') {
    let p = g.plants[f.target];
    if (!p.alive || (p.held && p.held !== f.id)) { p = nearestPlant(g, f.x); if (!p) { f.state = 'out'; return; } f.target = p.i; }
    f.y += f.vy * dt; const k = Math.min(1, dt * 1.6); f.vx = (p.x + Math.sin(f.t * 3) * 60 * Math.max(0, 1 - f.y / (gy - 90)) - f.x) * 1.6; f.x += f.vx / 1.6 * k;
    if (f.y >= gy - 92) { f.y = gy - 92; f.vy = 0; f.vx = 0; f.state = 'grab'; f.t = 0; }
  } else if (f.state === 'grab') {
    const p = g.plants[f.target]; f.x += (p.x - f.x) * Math.min(1, dt * 8);
    if (!p.alive) { f.state = 'in'; return; }
    if (f.t > 1.1) { p.alive = false; p.held = f.id; f.carry = p.i; f.state = 'out'; f.vy = -gy / 5; emit(g, 'grab', { x: f.x, y: f.y }); }
  } else { f.vy = f.vy || -gy / 5; f.y += f.vy * dt; if (f.y < -110) { release(g, f, false); f.gone = true; } }
}
function bomber(g, f, dt) {
  f.x += f.vx * dt; f.next -= dt;
  if (f.next <= 0 && f.x > 40 && f.x < g.W - 40 && Math.abs(f.x - g.W / 2) > 70) { dropCan(g, f.x, f.y + 24); f.next = 1.25; }
  if ((f.dir > 0 && f.x > g.W + 110) || (f.dir < 0 && f.x < -110)) f.gone = true;
}
function heli(g, f, dt) {
  if (f.state === 'in') { f.vx = (f.tx - f.x) * 1.3 + f.dir * 30; f.x += f.vx * dt; if ((f.tx - f.x) * f.dir <= 4) { f.state = 'hover'; f.vx = 0; } }
  else if (f.state === 'hover') { f.y += Math.sin(f.t * 2.4) * 10 * dt; f.next -= dt; if (f.next <= 0) { if (f.drops-- > 0) { spawn(g, 'para', { x: f.x + (g.R() - 0.5) * 50, y: f.y + 60, vy: groundY(g) / 5 }); f.next = 1.3; } else f.state = 'out'; } }
  else { f.vx = Math.max(-g.W / 4, Math.min(g.W / 4, f.vx + f.dir * g.W / 5 * dt)); f.x += f.vx * dt; if (f.x < -130 || f.x > g.W + 130) f.gone = true; }
}
function blimp(g, f, dt) {
  const edge = Math.min(150, g.W * 0.2); f.vx = f.dir * g.W / 11; f.x += f.vx * dt; f.y = g.H * 0.18 + Math.sin(f.t * 0.8) * 16;
  if (f.x > g.W - edge) f.dir = -1; if (f.x < edge) f.dir = 1;
  f.next -= dt; if (f.next > 0 || f.x < 40) return;
  f.n = (f.n || 0) + 1; const angry = f.hp < f.max * 0.45;
  if (f.n % 3 === 0) { spawn(g, angry ? 'riot' : 'para', { x: Math.max(40, Math.min(g.W - 40, f.x - 40)), y: f.y + 70 }); spawn(g, 'para', { x: Math.max(40, Math.min(g.W - 40, f.x + 40)), y: f.y + 70 }); }
  else if (Math.abs(f.x - g.W / 2) > 60) dropCan(g, f.x, f.y + 70);
  f.next = angry ? 1.35 : 1.9;
}
function ufo(g, f, dt) {
  f.next -= dt; const y = g.H * 0.27;
  f.y += (y + Math.sin(f.t * 1.7) * 14 - f.y) * Math.min(1, dt * 2);
  if (f.mode === 'move') {
    f.vx = (f.tx - f.x) * 3; f.x += f.vx * dt;
    if (f.next <= 0) { f.mode = 'beam'; f.beam = 0; f.next = 2.8; const p = nearestPlant(g, f.x); f.target = p ? p.i : null; emit(g, 'beam', { x: f.x, y: f.y }); }
  } else {
    const p = f.target == null ? null : g.plants[f.target]; f.beam += dt; f.vx = 0;
    if (p) { f.x += (p.x - f.x) * Math.min(1, dt * 5); if (p.alive) hurtPlant(g, p, 30 * dt); }
    if (f.next <= 0) { f.mode = 'move'; const alive = g.plants.filter(q => q.alive); f.tx = alive.length ? alive[Math.floor(g.R() * alive.length)].x : g.W / 2; f.next = f.hp < f.max * 0.4 ? 1.1 : 1.8; if (f.hp < f.max * 0.6) spawn(g, 'drone', { x: f.x, y: f.y + 40 }); }
  }
}

const near = (ax, ay, bx, by, r) => (ax - bx) ** 2 + (ay - by) ** 2 < r * r;
export function step(g, dt) {
  g.t += dt;
  if (g.state !== 'play') { g.endT += dt; }
  const gy = groundY(g);
  while (g.state === 'play' && g.queue.length && g.queue[0].t <= g.t) {
    const q = g.queue.shift();
    if (q.kind === 'crate') g.crates.push({ x: g.W * (0.12 + g.R() * 0.76), y: -40, vx: 0, vy: gy / 8.5, t: 0, gift: ['triple', 'big', 'ice', 'water'][Math.floor(g.R() * 4)] });
    else spawn(g, q.kind);
  }
  // cannon
  g.cd -= dt; for (const k in g.buffs) g.buffs[k] = Math.max(0, g.buffs[k] - dt);
  if (g.jam > 0) { g.jam -= dt; g.heat = Math.max(0, g.jam / 1.3); }
  else if (g.firing && g.state === 'play') { if (g.cd <= 0) fire(g); }
  else g.heat = Math.max(0, g.heat - dt * 0.75);
  g.comboT -= dt; if (g.comboT <= 0) g.combo = 0;
  // smoke rings
  const homing = lv(g, 'drift');
  for (const s of g.shots) {
    s.t += dt;
    if (homing) {
      let best = null, bd = 110 + 50 * homing;
      for (const f of g.foes) if (f.state !== 'chill' && centre(f).y > 0) { const c = centre(f), d = Math.hypot(c.x - s.x, c.y - s.y); if (d < bd) { bd = d; best = c; } }
      if (best) { const sp = Math.hypot(s.vx, s.vy), k = homing * 5 * dt; let vx = s.vx / sp + (best.x - s.x) / bd * k, vy = s.vy / sp + (best.y - s.y) / bd * k; const n = Math.hypot(vx, vy); s.vx = vx / n * sp; s.vy = vy / n * sp; }
    }
    // Small steps, so a fast ring cannot jump over a small target.
    const n = Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy) * dt / 20));
    for (let i = 0; i < n && !s.dead; i++) {
      s.x += s.vx * dt / n; s.y += s.vy * dt / n;
      for (const f of g.foes) {
        const c = centre(f); if (f.state === 'chill' || c.y < 0) continue; // no hits on people nobody can see yet
        const hit = BOSS[f.kind] ? ((s.x - c.x) / (SIZE[f.kind] + s.r)) ** 2 + ((s.y - c.y) / (SIZE[f.kind] * 0.5 + s.r)) ** 2 < 1 : near(s.x, s.y, c.x, c.y, SIZE[f.kind] + s.r);
        if (hit) { s.dead = true; g.hits++; g.charge = Math.min(1, g.charge + (1 + 0.3 * lv(g, 'breath')) / HOTBOX_HITS); damage(g, f, 1); break; }
      }
      if (s.dead) break;
      for (const c of g.cans) if (!c.dead && near(s.x, s.y, c.x, c.y, 24 + s.r)) { c.dead = s.dead = true; g.score += POINTS.can * multiplier(g); g.combo++; g.comboT = 2.6; emit(g, 'canHit', { x: c.x, y: c.y, pts: POINTS.can * multiplier(g) }); break; }
      if (s.dead) break;
      for (const c of g.crates) if (!c.dead && near(s.x, s.y, c.x, c.y, 34 + s.r)) {
        c.dead = s.dead = true;
        if (c.gift === 'water') { for (const p of g.plants) if (p.alive) p.hp = Math.min(100, p.hp + 50); } else g.buffs[c.gift] = 9;
        emit(g, 'gift', { x: c.x, y: c.y, gift: c.gift }); break;
      }
    }
    if (s.dead && !s.volley.hit) { s.volley.hit = true; g.onTarget++; } // several rings from one shot count once
    if (s.x < -60 || s.x > g.W + 60 || s.y < -80 || s.y > gy + 10) s.dead = true;
  }
  // visitors
  for (const f of [...g.foes]) {
    f.t += dt; f.flash = Math.max(0, f.flash - dt);
    if (f.state === 'chill') {
      if (FOOT[f.kind]) { if (f.y < gy) { f.y = Math.min(gy, f.y + gy / 5 * dt); f.x += Math.sin(f.t * 2) * 26 * dt; f.sat = 0; } else { f.sat = (f.sat || 0) + dt; if (f.sat > 3.4) f.gone = true; } }
      else { f.y -= (40 + f.t * 90) * dt; f.x += Math.sin(f.t * 5) * 90 * dt; if (f.t > (BOSS[f.kind] ? 4 : 2.6)) f.gone = true; }
    } else SECTION[f.kind](g, f, dt);
  }
  for (const c of g.cans) { c.t += dt; c.y += c.vy * dt; if (c.y >= gy - 8 && !c.dead) { c.dead = true; for (const p of g.plants) if (p.alive && Math.abs(p.x - c.x) < 62) hurtPlant(g, p, 55); emit(g, 'splat', { x: c.x, y: gy }); } }
  for (const c of g.crates) { c.t += dt; c.y += c.vy * dt; c.x += Math.sin(c.t * 1.4) * 22 * dt; if (c.y > gy) c.dead = true; }
  for (const p of g.plants) { p.hurt = Math.max(0, (p.hurt || 0) - dt); if (p.alive && p.hp < 100 && !p.hurt) p.hp = Math.min(100, p.hp + (1.5 + 4 * lv(g, 'soil')) * dt); }
  g.shots = g.shots.filter(s => !s.dead); g.cans = g.cans.filter(c => !c.dead); g.crates = g.crates.filter(c => !c.dead); g.foes = g.foes.filter(f => !f.gone);
  // over?
  if (g.state === 'play') {
    if (!living(g)) { g.state = 'lost'; g.firing = false; emit(g, 'lost'); }
    else if (!g.queue.length && !g.cans.length && !g.foes.some(f => f.state !== 'chill')) { g.state = 'won'; g.firing = false; g.plantBonus = living(g) * 250; g.accuracy = Math.round(accuracy(g) * 100); g.aimBonus = g.accuracy * 20; g.bonus = g.plantBonus + g.aimBonus; g.score += g.bonus; emit(g, 'won'); }
  }
}

export function offer(up, R) {
  const pool = Object.keys(UPGRADES).filter(k => (up[k] || 0) < UPGRADES[k].max), out = [];
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
  return out;
}
