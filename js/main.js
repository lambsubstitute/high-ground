import { createGame, step, resize, viewSize, aimAt, setAim, hotbox, offer, multiplier, living, rng, muzzle } from './sim.js';
import { LEVELS, UPGRADES, FRIEND, friendName, CHILL_LINES, SPIRIT_LINES, LOSE_LINES } from './content.js';
import { render, spirit } from './draw.js';
import * as audio from './audio.js';

const $ = id => document.getElementById(id), cv = $('c'), c = cv.getContext('2d', { alpha: false }), Q = new URLSearchParams(location.search), KEY = 'highGround.v1';
let save = { best: 0, run: null, muted: false, won: false }; try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* private mode */ }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* private mode */ } };
const pick = a => a[Math.floor(Math.random() * a.length)];
const view = { px: 1, dpr: 1, top: 0, k: 1 }, fx = { parts: [], texts: [], shake: 0, fog: 0, slow: 0, aim: null };
let g, mode = 'title', run = { level: 0, up: {}, score: 0, loop: 0 }, clock = 0, touch = matchMedia('(pointer: coarse)').matches, lineT = 0, quality = 1;
const newGame = () => { const v = viewSize(innerWidth, innerHeight); return createGame({ ...v, ...run, up: run.up, seed: 1 + Math.floor(Math.random() * 1e9) }); };

function fit() {
  const w = innerWidth, h = innerHeight, v = viewSize(w, h); view.dpr = Math.min(devicePixelRatio || 1, 2) * quality; cv.width = Math.round(w * view.dpr); cv.height = Math.round(h * view.dpr); view.k = v.W / w; view.px = cv.width / v.W;
  view.top = (parseFloat(getComputedStyle($('hud')).paddingTop) || 0) * view.k; if (g) resize(g, v.W, v.H);
}
addEventListener('resize', fit);

// ---------- effects ----------
const part = o => { if (fx.parts.length < 420) fx.parts.push({ t: 0, vx: 0, vy: 0, rot: Math.random() * 6, spin: (Math.random() - .5) * 8, grav: 0, a: 1, ...o }); };
const say = (s, x, y, size = 20, col = '#fff') => fx.texts.push({ s, x, y, size, col, t: 0, life: 1.1 });
function burst(x, y, n, kind, cols, sp, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = sp * (.3 + Math.random()); part({ kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, col: pick(cols), life: .6 + Math.random() * .7, r: 5, ...o }); } }
const GREEN = ['120,220,100', '70,170,80', '180,235,120'], PARTY = ['255,90,90', '255,211,77', '110,230,140', '100,190,255', '255,143,179'];
const GIFTS = { triple: 'Three at once!', big: 'Massive rings!', ice: 'No overheating!', water: 'Plants watered!' };
function react(e) {
  audio.sfx(e.type, e);
  switch (e.type) {
    case 'fire': g.kick = 1; part({ kind: 'glow', x: e.x, y: e.y, col: '170,255,190', r: 34, life: .1 }); for (let i = 0; i < 2; i++) part({ kind: 'smoke', x: e.x, y: e.y, vx: Math.cos(e.a) * 80 + (Math.random() - .5) * 40, vy: Math.sin(e.a) * 80 - 30, col: '215,245,220', r: 12, grow: 2, life: .7, a: .55 }); break;
    case 'hit': burst(e.x, e.y, 4, 'smoke', ['220,255,225'], 60, { r: 14, grow: 1.2, life: .4, a: .7 }); break;
    case 'chill': {
      const big = ['heli', 'bomber', 'blimp', 'ufo'].includes(e.kind); burst(e.x, e.y, big ? 16 : 7, 'smoke', ['190,250,195', '225,250,215'], big ? 130 : 70, { r: big ? 38 : 24, grow: 1.5, life: 1.1, a: .8 }); part({ kind: 'ring', x: e.x, y: e.y, col: '190,255,190', r: 14, grow: big ? 9 : 4, life: .4 });
      if (big) burst(e.x, e.y, 26, 'bit', PARTY, 260, { r: 5, grav: 260, life: 1.4 }); say('+' + e.pts, e.x, e.y - 30, big ? 32 : 19, e.combo >= 8 ? '#ffd34d' : '#fff');
      if (e.combo && e.combo % 8 === 0 && e.combo <= 32) say(`x${multiplier(g)} MELLOW`, e.x, e.y - 62, 28, '#a6f07a');
      const f = g.foes.find(q => q.id === e.id); if (f && ['para', 'riot'].includes(f.kind) && clock > lineT) { f.line = pick(CHILL_LINES); lineT = clock + 1.6; } break;
    }
    case 'canHit': burst(e.x, e.y, 8, 'smoke', ['245,225,110'], 70, { r: 16, grow: 1, life: .5 }); say('+' + e.pts, e.x, e.y - 20, 16); break;
    case 'splat': fx.shake = .5; burst(e.x, e.y, 9, 'smoke', ['235,215,90'], 90, { r: 28, grow: 1.4, life: .9 }); break;
    case 'plantLost': fx.shake = .6; burst(e.x, e.y, 18, 'leaf', GREEN, 170, { r: 8, grav: 230, life: 1.3 }); say('Plant lost', e.x, e.y - 60, 22, '#ff9a8a'); break;
    case 'plantBack': burst(e.x, e.y, 12, 'leaf', GREEN, 110, { r: 7, life: 1 }); say('Saved!', e.x, e.y - 60, 22, '#a6f07a'); break;
    case 'land': burst(e.x, e.y, 3, 'smoke', ['200,180,150'], 40, { r: 9, grow: 1, life: .4, a: .6 }); break;
    case 'gift': burst(e.x, e.y, 18, 'bit', PARTY, 200, { r: 4, grav: 240 }); say(GIFTS[e.gift], e.x, e.y - 30, 25, '#ffd34d'); break;
    case 'jam': say('Too hot!', e.x, e.y - 105, 26, '#ff9a6a'); burst(e.x, e.y - 20, 7, 'smoke', ['235,235,235'], 60, { r: 18, grow: 1.5, life: 1 }); break;
    case 'hotbox': fx.fog = 1.7; fx.shake = 1; say('HOTBOX', g.W / 2, g.H * .4, 62, '#c9ff9f'); break;
    case 'bossDown': fx.slow = 1.1; fx.shake = 1.3; for (let i = 0; i < 5; i++) burst(e.x + (Math.random() - .5) * 160, e.y + (Math.random() - .5) * 60, 14, 'bit', PARTY, 320, { r: 6, grav: 200, life: 2 }); say(e.kind === 'ufo' ? 'They only wanted a bit!' : 'BUZZ RESTORED', e.x, e.y - 90, 32, '#ffd34d'); break;
  }
}
function tickFx(dt) {
  for (const p of fx.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.grav * dt; const d = Math.exp(-dt * (p.kind === 'smoke' ? 2.2 : .9)); p.vx *= d; p.vy *= d; if (p.kind === 'smoke') p.y -= 22 * dt; }
  fx.parts = fx.parts.filter(p => p.t < p.life); for (const p of fx.texts) p.t += dt; fx.texts = fx.texts.filter(p => p.t < p.life); fx.shake = Math.max(0, fx.shake - dt * 2.4); fx.fog = Math.max(0, fx.fog - dt * .75); fx.slow = Math.max(0, fx.slow - dt); if (g) g.kick = Math.max(0, (g.kick || 0) - dt * 9);
}

// ---------- screens ----------
function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; $('hud').hidden = !(mode === 'play' || mode === 'pause' || mode === 'between'); $('hot').hidden = $('banner').hidden = mode !== 'play'; document.body.classList.toggle('playing', mode === 'play'); const f = id && $(id).querySelector('button'); if (f && !touch) f.focus({ preventScroll: true }); }
function title() { mode = 'title'; run = { level: 0, up: {}, score: 0, loop: 0 }; g = newGame(); g.queue = []; $('cont').hidden = !save.run; if (save.run) $('cont').textContent = `Carry on from level ${save.run.level + 1}`; $('best').textContent = save.best ? `Best score ${save.best.toLocaleString('en-GB')}` : ''; show('title'); }
function startLevel() {
  g = newGame(); fx.parts = []; fx.texts = []; fx.fog = 0; keys.clear(); held.clear(); mode = 'play'; save.run = run.level || run.loop ? { ...run } : null; store(); show(null); const L = LEVELS[run.level]; audio.setIntensity(L.boss ? 1 : 0); $('banner').innerHTML = ''; const b = document.createElement('b'), s = document.createElement('span'); b.textContent = `${run.level + 1}. ${L.name}`; s.textContent = L.intro; $('banner').append(b, s); $('banner').classList.remove('go'); void $('banner').offsetWidth; $('banner').classList.add('go');
}
function record() { if (g.score > save.best) save.best = g.score; store(); }
function levelDone() {
  record(); mode = 'between'; audio.setIntensity(0); run.score = g.score; const num = v => v.toLocaleString('en-GB');
  for (const id of ['upBonus', 'endBonus']) $(id).replaceChildren(...[`${living(g)} plants saved: +${num(g.plantBonus)}`, `${g.accuracy}% accuracy: +${num(g.aimBonus)}`].map(s => { const e = document.createElement('span'); e.textContent = s; return e; }));
  if (run.level === LEVELS.length - 1) { save.won = true; save.run = null; store(); $('endScore').textContent = `Final score ${g.score.toLocaleString('en-GB')}`; mode = 'end'; show('end'); return; }
  run.level++; save.run = { ...run }; store();
  $('upTitle').textContent = `${living(g)} of ${g.plants.length} plants safe`; $('upLine').textContent = `“${pick(SPIRIT_LINES)}”`; const box = $('picks'); box.replaceChildren();
  for (const k of offer(run.up, rng(Math.random() * 1e9))) { const u = UPGRADES[k], b = document.createElement('button'), n = run.up[k] || 0; b.className = 'pick'; b.innerHTML = '<i></i><b></b><span></span><em></em>'; b.children[0].textContent = u.icon; b.children[1].textContent = u.name; b.children[2].textContent = u.text; b.children[3].textContent = '●'.repeat(n) + '○'.repeat(u.max - n); b.onclick = () => { if (clock < armed) return; audio.sfx('click'); run.up = { ...run.up, [k]: n + 1 }; startLevel(); }; box.append(b); }
  armed = clock + .5; show('upgrade');
}
let armed = 0; // a finger still firing must not pick an upgrade by accident
function lost() { record(); mode = 'between'; armed = clock + .5; $('loseLine').textContent = pick(LOSE_LINES); $('loseScore').textContent = `Score ${g.score.toLocaleString('en-GB')} · Best ${save.best.toLocaleString('en-GB')}`; show('lose'); }
function pause(on) { if (on && mode === 'play') { mode = 'pause'; g.firing = false; held.clear(); keys.clear(); audio.suspend(true); show('paused'); } else if (!on && mode === 'pause') { mode = 'play'; audio.suspend(false); show(null); } }
function mute(m) { save.muted = m; store(); audio.setMuted(m); $('mute').textContent = m ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', m); }
const click = (id, f) => { $(id).onclick = () => { if (clock < armed) return; audio.start(); audio.suspend(false); audio.sfx('click'); f(); }; };
click('play', () => { run = { level: 0, up: {}, score: 0, loop: 0 }; startLevel(); }); click('cont', () => { run = { ...save.run }; startLevel(); }); click('retry', startLevel); click('quit', title); click('quit2', title); click('resume', () => { pause(false); }); click('again', title); click('more', () => { run = { ...run, level: 0, loop: run.loop + 1 }; startLevel(); });
$('pause').onclick = () => pause(mode === 'play'); $('mute').onclick = () => { mute(!save.muted); }; $('hot').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (mode === 'play') hotbox(g); });

// ---------- controls: point and hold. Two thumbs work too: the newest touch aims. ----------
const held = new Map(), keys = new Set();
function point(e) { const x = e.clientX * view.k, y = e.clientY * view.k; touch = e.pointerType === 'touch'; fx.aim = touch ? null : { x, y }; g.point = { x, y }; }
cv.addEventListener('pointerdown', e => { e.preventDefault(); if (mode !== 'play') return; try { cv.setPointerCapture(e.pointerId); } catch { /* gone already */ } point(e); held.set(e.pointerId, 1); g.firing = true; });
cv.addEventListener('pointermove', e => { if (mode === 'play' && (e.pointerType !== 'touch' || held.has(e.pointerId))) point(e); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { held.delete(e.pointerId); if (g && !held.size && !keys.has(' ')) g.firing = false; if (e.pointerType === 'touch' && g && !held.size) g.point = null; });
addEventListener('contextmenu', e => { e.preventDefault(); if (mode === 'play' && !touch) hotbox(g); });
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); if ((k === 'escape' || k === 'p') && !e.repeat) return pause(mode === 'play'); if (k === 'm' && !e.repeat) return mute(!save.muted); if (mode !== 'play') return;
  if ([' ', 'arrowleft', 'arrowright', 'a', 'd', 'e'].includes(k)) { e.preventDefault(); keys.add(k); if (k === ' ') g.firing = true; if (k === 'e' && !e.repeat) hotbox(g); if (k !== ' ' && k !== 'e') { g.point = null; fx.aim = null; } }
});
addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); if (k === ' ' && g && !held.size) g.firing = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && !Q.has('mute')) pause(true); }); addEventListener('blur', () => { if (!Q.has('mute')) pause(true); });

// ---------- loop ----------
const hud = {}; const put = (id, v) => { if (hud[id] !== v) { hud[id] = v; $(id).textContent = v; } };
let last = 0, slowFrames = 0;
function update(dt) {
  clock += dt; tickFx(dt);
  if (mode === 'pause') return;
  if (mode === 'play') {
    const turn = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0); if (turn) setAim(g, g.aim + turn * 2.5 * dt); else if (g.point) aimAt(g, g.point.x, g.point.y, touch ? 74 : 0);
  } else if (mode === 'title') setAim(g, -Math.PI / 2 + Math.sin(clock * .5) * .9);
  const n = fx.slow > 0 ? .35 : 1; if (mode !== 'title' || true) step(g, dt * n);
  for (const e of g.events) if (mode !== 'title') react(e); g.events.length = 0;
  if (mode === 'title') g.state = 'play';
  if (mode === 'play' && g.state === 'won' && g.endT > 1.6) levelDone(); else if (mode === 'play' && g.state === 'lost' && g.endT > 1.3) lost();
  put('score', g.score.toLocaleString('en-GB')); put('mult', multiplier(g) > 1 ? 'x' + multiplier(g) : ''); put('left', `${living(g)}/${g.plants.length}`); put('lvl', `Level ${run.level + 1}`);
  const ch = Math.floor(g.charge * 100); if (hud.ch !== ch) { hud.ch = ch; $('hot').style.setProperty('--c', ch + '%'); $('hot').classList.toggle('ready', ch >= 100); $('hot').setAttribute('aria-label', ch >= 100 ? 'Hotbox ready' : `Hotbox ${ch} percent`); }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(.05, raw || 0);
  // If a phone cannot keep up, draw fewer pixels rather than drop frames.
  if (mode === 'play' && raw > .026 && raw < .2) { if (++slowFrames > 90 && quality > .6) { quality -= .2; slowFrames = 0; fit(); } } else slowFrames = Math.max(0, slowFrames - 1);
  let left = dt; while (left > 0) { const s = Math.min(left, 1 / 60); update(s); left -= s + 1e-6; }
  render(c, g, fx, clock, view); if (!$('upgrade').hidden) { const s = $('spirit'); spirit(s.getContext('2d'), s.width, s.height, clock); }
}
$('for').textContent = `Made for ${friendName()}, Christmas 2026`; $('endMsg').textContent = FRIEND.message; $('endTo').textContent = FRIEND.name ? `Merry Christmas, ${FRIEND.name}` : 'Merry Christmas'; $('endFrom').textContent = FRIEND.from ? `Love from ${FRIEND.from}` : '';
$('how').textContent = touch ? 'Touch the sky to aim. Hold to fire. Let go to cool down.' : 'Aim with the mouse. Hold to fire. Let go to cool down. E for Hotbox.';
if (Q.has('mute')) save.muted = true; mute(save.muted); fit(); title(); fit();
if (Q.has('level')) { run.level = Math.max(0, Math.min(LEVELS.length - 1, Q.get('level') - 1)); startLevel(); }
if (Q.has('mute')) window.__hg = { get g() { return g; }, get mode() { return mode; }, update, fx, levelDone, lost, view, draw: () => render(c, g, fx, clock, view) }; // for testing only
requestAnimationFrame(t => { last = t; frame(t); });
