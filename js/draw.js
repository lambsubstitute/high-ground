// All the art, drawn in code. The backdrop is painted once per scene and size; only moving things are redrawn.
import { groundY, muzzle, centre, depth, ROOF, SIZE } from './sim.js';
import { FRIEND } from './content.js';

const TAU = Math.PI * 2;
// sky: top, middle, horizon. hills: far to near. light tints things in front.
export const SCENES = {
  dawn:   { sky: ['#3b3f7a', '#e08a8a', '#ffd9a0'], sun: ['#fff1c9', .78, .60, 46], hills: ['#a57a95', '#77648a', '#4a5277'], soil: ['#6a4a3c', '#33232b'], grass: '#6f9a4e', shade: 'rgba(80,40,90,.14)', mist: 'rgba(255,214,190,.42)' },
  noon:   { sky: ['#1b7fc9', '#62bdf0', '#d5f3f7'], sun: ['#fffbe0', .22, .20, 50], hills: ['#8cc4c9', '#63a889', '#3d8560'], soil: ['#85573a', '#472d27'], grass: '#7fbf4a', shade: 'rgba(0,0,0,0)', mist: 'rgba(255,255,255,.30)' },
  sunset: { sky: ['#432a6b', '#e2556a', '#ffbe5c'], sun: ['#fff0b0', .70, .66, 74], hills: ['#a8476c', '#702f61', '#421f50'], soil: ['#6e3b38', '#2c1728'], grass: '#8d8a3f', shade: 'rgba(120,20,60,.16)', mist: 'rgba(255,160,100,.36)' },
  dusk:   { sky: ['#141a42', '#4b3b80', '#d1708e'], sun: ['#ffe3ee', .18, .24, 32], hills: ['#584b88', '#383668', '#22254c'], soil: ['#4b3344', '#1c1526'], grass: '#4f7a5b', shade: 'rgba(30,20,80,.24)', mist: 'rgba(190,130,190,.28)', stars: 60 },
  night:  { sky: ['#050a20', '#0d2147', '#23507a'], sun: ['#eef4ff', .80, .20, 38], hills: ['#1c3f63', '#122c4a', '#0a1c33'], soil: ['#2c2b3a', '#0d0e19'], grass: '#2f6a58', shade: 'rgba(5,15,60,.32)', mist: 'rgba(110,160,210,.20)', stars: 170, beams: true },
  rain:   { sky: ['#2f3d4c', '#5a6f7d', '#a3b5b5'], sun: null, hills: ['#7b9095', '#566f73', '#385155'], soil: ['#4a3a34', '#211b1d'], grass: '#55835a', shade: 'rgba(30,50,70,.24)', mist: 'rgba(210,225,230,.32)', clouds: '#46545f' },
  snow:   { sky: ['#0d1738', '#2c4675', '#93a9cf'], sun: ['#fbfdff', .20, .20, 40], hills: ['#8ea5cc', '#b3c5e2', '#d3e0f2'], soil: ['#e9f1fb', '#8d9fc2'], grass: '#f6faff', shade: 'rgba(20,40,100,.18)', mist: 'rgba(220,235,255,.30)', stars: 90, snowy: true },
  aurora: { sky: ['#04061a', '#10204a', '#1b5a64'], sun: null, hills: ['#174a58', '#0f3143', '#081c2c'], soil: ['#2a2540', '#0b0a18'], grass: '#2f7a63', shade: 'rgba(5,10,50,.26)', mist: 'rgba(90,230,190,.18)', stars: 220, aurora: true },
};
export const HERO = FRIEND.look;

const make = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
const circ = (c, x, y, r) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, TAU); };
const oval = (c, x, y, a, b, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU); };
const lin = (c, x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach((s, i) => g.addColorStop(st.length > 1 ? i / (st.length - 1) : 0, s)); return g; };
function shadeHex(hex, k) { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; }

// ---------- sprites painted once ----------
const cache = {};
export function glow(col) {
  if (cache[col]) return cache[col];
  const s = make(128, 128), c = s.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.35, `rgba(${col},.42)`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(0, 0, 128, 128); return cache[col] = s;
}
export function puff(col) {
  const k = 'p' + col; if (cache[k]) return cache[k];
  const s = make(128, 128), c = s.getContext('2d'), R = seeded(col.length * 97 + 11);
  for (let i = 0; i < 16; i++) { const a = R() * TAU, d = R() * 30, r = 18 + R() * 16, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, g = c.createRadialGradient(x, y - 4, 0, x, y, r); g.addColorStop(0, `rgba(${col},.30)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  return cache[k] = s;
}
function leaf(c, x, y, size, rot, col, dark) {
  c.save(); c.translate(x, y); c.rotate(rot);
  for (const [a, l] of [[-2.2, .40], [2.2, .40], [-1.5, .70], [1.5, .70], [-.76, .93], [.76, .93], [0, 1.12]]) {
    c.save(); c.rotate(a); const L = size * l, w = Math.max(2.2, L * .125);
    c.fillStyle = lin(c, 0, 0, 0, -L, dark, col); c.beginPath(); c.moveTo(0, 0);
    for (let i = 1; i <= 5; i++) { const t = i / 6; c.lineTo(-w * Math.sin(Math.PI * Math.pow(t, .8)) - 1, -L * t); c.lineTo(-w * .72 * Math.sin(Math.PI * Math.pow(t, .8)), -L * (t + .015)); }
    c.lineTo(0, -L);
    for (let i = 5; i >= 1; i--) { const t = i / 6; c.lineTo(w * .72 * Math.sin(Math.PI * Math.pow(t, .8)), -L * (t + .015)); c.lineTo(w * Math.sin(Math.PI * Math.pow(t, .8)) + 1, -L * t); }
    c.closePath(); c.fill(); c.strokeStyle = 'rgba(8,48,34,.55)'; c.lineWidth = .7; c.stroke(); c.strokeStyle = 'rgba(255,255,220,.38)'; c.lineWidth = .8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L * .85); c.stroke(); c.restore();
  }
  c.restore();
}
function plantSprite(v, dry) {
  const k = `plant${v}${dry}`; if (cache[k]) return cache[k];
  const S = 2, s = make(130 * S, 150 * S), c = s.getContext('2d'), R = seeded(v * 131 + 17); c.scale(S, S); c.translate(65, 148);
  const g = dry ? [['#a88b4a', '#6b5230'], ['#8f7440', '#59432a']] : [['#7fd45a', '#1f7a45'], ['#4fb552', '#125a3b'], ['#a4e36a', '#2c8a4a']];
  c.strokeStyle = dry ? '#6b5230' : '#3d7a3a'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(R() * 10 - 5, -60, 0, -112); c.stroke();
  // back leaves dark, front leaves bright, with gaps so the stem and the leaf shape show
  const back = dry ? ['#7d6538', '#4d3a24'] : ['#2f8a4c', '#0f4a35'];
  for (const [x, y, z, r] of [[-20, -30, 34, -1.25], [20, -34, 34, 1.25], [-15, -72, 30, -.95], [15, -76, 30, .95]]) leaf(c, x * .6, y, z, r, back[0], back[1]);
  const front = [[-25, -20, 37, -1.5], [25, -23, 37, 1.5], [-24, -52, 38, -1.0], [24, -56, 38, 1.0], [-16, -86, 30, -.8], [16, -89, 30, .8], [0, -40, 34, (R() - .5) * .5]];
  for (const [x, y, z, r] of front) { const q = g[Math.floor(R() * g.length)]; c.strokeStyle = dry ? '#7a5d38' : '#5aa04a'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, y + 13); c.quadraticCurveTo(x * .5, y + 9, x, y); c.stroke(); leaf(c, x, y, z * (.94 + R() * .12), r + (R() - .5) * .16, q[0], q[1]); }
  for (let i = 0; i < 34; i++) { const t = i / 34, w = 8.5 * (1 - t) + 2, x = (R() - .5) * 2 * w, y = -92 - t * 44; oval(c, x, y, 4.4, 5.6, R() * 3); c.fillStyle = dry ? '#8f7440' : ['#93d96b', '#6cc25a', '#b6e58a'][i % 3]; c.fill(); if (!dry && i % 3 === 0) { c.strokeStyle = '#ff9d4d'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (R() - .5) * 11, y - 7); c.stroke(); } }
  return cache[k] = s;
}

// ---------- backdrop ----------
let bg = null, bgKey = '';
export function backdrop(name, W, H, px) {
  const key = [name, W | 0, H | 0, px.toFixed(3)].join(); if (key === bgKey) return bg;
  bgKey = key; const P = SCENES[name], c0 = make(W * px, H * px), c = c0.getContext('2d'), R = seeded(name.length * 733 + 5), gy = H - depth(W, H); c.scale(px, px);
  c.fillStyle = lin(c, 0, 0, 0, gy, ...P.sky); c.fillRect(0, 0, W, H);
  for (let i = 0; i < (P.stars || 0); i++) { circ(c, R() * W, R() * gy * .75, .5 + R() * 1.4); c.fillStyle = `rgba(255,255,255,${.25 + R() * .7})`; c.fill(); }
  if (P.sun) {
    const [col, fx, fy, r] = P.sun, x = W * fx, y = gy * fy; c.globalCompositeOperation = 'screen';
    for (const [m, a] of [[9, .35], [4, .5], [2, .6]]) { const g = c.createRadialGradient(x, y, 0, x, y, r * m); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(0, 0, W, H); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; circ(c, x, y, r); c.fillStyle = col; c.fill();
    if (P.stars) { c.fillStyle = 'rgba(120,130,170,.22)'; for (const [a, b, q] of [[-.3, -.2, .24], [.3, .1, .16], [-.05, .42, .2], [.2, -.45, .1]]) { circ(c, x + a * r, y + b * r, q * r); c.fill(); } }
  }
  // clouds
  const cloudCol = P.clouds || (P.stars ? 'rgba(150,170,220,.10)' : 'rgba(255,255,255,.34)');
  for (let i = 0; i < (P.clouds ? 16 : 7); i++) {
    const x = R() * W, y = (P.clouds ? R() * .22 : .07 + R() * .42) * gy, s = (P.clouds ? 1.8 : .7) + R() * .9; c.fillStyle = P.clouds ? cloudCol : lin(c, 0, y - 50 * s, 0, y + 28 * s, cloudCol, 'rgba(255,255,255,.03)'); c.globalAlpha = P.clouds ? .32 : 1;
    c.beginPath(); for (const [dx, dy, r] of [[-62, 8, 20], [-34, -4, 30], [2, -14, 38], [38, -3, 28], [64, 9, 18]]) { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, TAU); } c.rect(x - 62 * s, y + 8 * s, 126 * s, 20 * s); c.fill(); c.globalAlpha = 1;
  }
  // hills with hedges, trees and a far-off village
  P.hills.forEach((col, i) => {
    const base = gy - 118 + i * 42, amp = 46 - i * 9, f = 1.5 + i * .8, ph = R() * 9, hy = x => base - Math.sin(x / 640 * f + ph) * amp - Math.sin(x / 640 * f * 2.7 + ph * 2) * amp * .35;
    c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, hy(x)); c.lineTo(W, H); c.closePath(); c.fillStyle = lin(c, 0, base - 60, 0, gy, shadeHex(col, .10), shadeHex(col, -.18)); c.fill();
    c.fillStyle = shadeHex(col, -.24);
    for (let n = 0; n < W / (70 - i * 12); n++) { const x = R() * W, y = hy(x) + 3, s = (5 + R() * 6) * (1 + i * .55); if (P.snowy && R() < .6 || R() < .22) { c.beginPath(); c.moveTo(x - s * .7, y); c.lineTo(x, y - s * 3); c.lineTo(x + s * .7, y); c.fill(); } else { oval(c, x, y - s, s, s * 1.15); c.fill(); c.fillRect(x - 1, y - s, 2, s + 2); } }
    if (i === 1) { const x0 = W * .16; for (let n = 0; n < 6; n++) { const x = x0 + n * 17, y = hy(x), h = 9 + R() * 6; c.fillStyle = shadeHex(col, -.4); c.fillRect(x, y - h, 13, h + 5); c.beginPath(); c.moveTo(x - 2, y - h); c.lineTo(x + 6.5, y - h - 7); c.lineTo(x + 15, y - h); c.fill(); c.fillStyle = '#ffd98a'; c.fillRect(x + 4, y - h + 3, 3.5, 3.5); } }
    c.fillStyle = lin(c, 0, base - 20, 0, base + 74, 'rgba(0,0,0,0)', P.mist, 'rgba(0,0,0,0)'); c.fillRect(0, base - 20, W, 94);
  });
  // polytunnel and fence behind the crop
  const tx = W * .82, tw = 150; c.globalAlpha = .75; c.fillStyle = lin(c, 0, gy - 66, 0, gy, 'rgba(255,255,255,.72)', 'rgba(190,225,205,.32)'); c.beginPath(); c.moveTo(tx - tw / 2, gy + 2); c.bezierCurveTo(tx - tw / 2, gy - 84, tx + tw / 2, gy - 84, tx + tw / 2, gy + 2); c.fill(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; for (const k of [1, .72, .4]) { c.beginPath(); c.moveTo(tx - tw / 2 * k, gy); c.bezierCurveTo(tx - tw / 2 * k, gy - 84, tx + tw / 2 * k, gy - 84, tx + tw / 2 * k, gy); c.stroke(); } c.globalAlpha = 1;
  c.strokeStyle = c.fillStyle = shadeHex(P.hills[2], -.45); c.lineWidth = 2; for (const y of [gy - 27, gy - 15]) { c.beginPath(); c.moveTo(0, y); for (let x = 0; x <= W; x += 60) c.quadraticCurveTo(x + 30, y + 3, x + 60, y); c.stroke(); } for (let x = 12; x < W; x += 60) c.fillRect(x, gy - 34, 5, 38);
  // field
  c.fillStyle = lin(c, 0, gy, 0, H, ...P.soil); c.fillRect(0, gy - 2, W, H);
  for (let i = 0; i < 8; i++) { const y = gy + 12 + i * i * 3.4 + i * 3; c.strokeStyle = `rgba(0,0,0,${.10 + i * .015})`; c.lineWidth = 3 + i; c.beginPath(); for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x / 47 + i * 2) * 2); c.stroke(); }
  for (let i = 0; i < W / 9; i++) { oval(c, R() * W, gy + 8 + R() * (H - gy - 10), 1 + R() * 4, 1 + R() * 2); c.fillStyle = R() < .5 ? 'rgba(0,0,0,.18)' : 'rgba(255,235,210,.14)'; c.fill(); }
  c.fillStyle = P.grass; c.beginPath(); c.moveTo(0, gy + 5); for (let x = 0; x <= W; x += 5) { c.lineTo(x, gy - 3 - R() * (P.snowy ? 3 : 9)); c.lineTo(x + 2.5, gy + 1); } c.lineTo(W, gy + 5); c.fill();
  if (P.snowy) { c.fillStyle = 'rgba(255,255,255,.9)'; for (let x = -10; x < W; x += 46) { oval(c, x + R() * 20, gy + 2, 34, 6 + R() * 4); c.fill(); } }
  return bg = c0;
}

// ---------- people and machines ----------
function sway(c, x, y, k) { c.translate(x, y); c.transform(1, 0, k, 1, 0, 0); }
function plant(c, g, p, t, x, y, scale = 1) {
  const k = .72 + .28 * p.hp / 100, w = 130 * .74 * k * scale, h = 150 * .74 * k * scale; c.save();
  sway(c, x + (p.hurt ? Math.sin(t * 60) * 2.5 : 0), y, Math.sin(t * 1.3 + p.i * 1.7) * .05 + Math.sin(t * 2.9 + p.i) * .018);
  c.drawImage(plantSprite(p.i % 3, false), -w / 2, -h, w, h);
  if (p.hp < 96) { c.globalAlpha = Math.min(1, (100 - p.hp) / 80); c.drawImage(plantSprite(p.i % 3, true), -w / 2, -h, w, h); }
  c.restore();
}
function chute(c, col, swing) {
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 1; for (const x of [-34, -17, 0, 17, 34]) { c.beginPath(); c.moveTo(x, -92); c.lineTo(x > 0 ? 7 : -7, -44); c.stroke(); }
  c.save(); c.translate(0, -92); c.rotate(swing * .3);
  for (let i = 0; i < 4; i++) { const a = -40 + i * 20; c.fillStyle = i % 2 ? '#f4f1e6' : col; c.beginPath(); c.moveTo(a, 2); c.bezierCurveTo(a * .95, -26, a * .5, -40, 0, -41); c.bezierCurveTo((a + 20) * .5, -40, (a + 20) * .95, -26, a + 20, 2); c.quadraticCurveTo(a + 10, -6, a, 2); c.fill(); }
  c.fillStyle = lin(c, -40, 0, 40, 0, 'rgba(255,255,255,.25)', 'rgba(0,0,0,0)', 'rgba(0,0,30,.30)'); c.beginPath(); c.moveTo(-40, 2); c.bezierCurveTo(-38, -55, 38, -55, 40, 2); c.fill(); c.restore();
}
function officer(c, f, t, mode) { // feet at 0,0
  const riot = f.kind === 'riot', col = riot ? '#28324a' : '#33508f', hi = riot ? '#3b4966' : '#4868ad', walk = mode === 'walk' ? Math.sin(t * 11 + f.seed * 6) : 0, skin = ['#f0c29c', '#c98d63', '#8a5a3c', '#e8b088'][Math.floor(f.seed * 4)], sit = mode === 'sit', happy = f.state === 'chill';
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); if (sit) c.translate(0, 13);
  c.strokeStyle = '#1e2740'; c.lineWidth = 8;
  if (sit) { c.beginPath(); c.moveTo(-6, -18); c.lineTo(-19, -14); c.lineTo(2, -13); c.moveTo(6, -18); c.lineTo(19, -14); c.lineTo(-2, -13); c.stroke(); }
  else { const s = mode === 'fall' ? 3 : 0; c.beginPath(); c.moveTo(-5, -20); c.lineTo(-6 - walk * 8 - s, -4); c.moveTo(5, -20); c.lineTo(6 + walk * 8 + s, -4); c.stroke(); c.strokeStyle = '#0d1120'; c.lineWidth = 7; c.beginPath(); c.moveTo(-7 - walk * 8 - s, -3); c.lineTo(-10 - walk * 8 - s, -3); c.moveTo(7 + walk * 8 + s, -3); c.lineTo(10 + walk * 8 + s, -3); c.stroke(); }
  c.fillStyle = lin(c, -12, 0, 12, 0, hi, col); rr(c, -12, -43, 24, 26, 8); c.fill();
  c.fillStyle = '#d8f23c'; c.fillRect(-12, -32, 24, 4.5); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-12, -26, 24, 2.2);
  c.strokeStyle = col; c.lineWidth = 7; c.beginPath();
  if (mode === 'fall') { c.moveTo(-10, -38); c.lineTo(-11, -52); c.moveTo(10, -38); c.lineTo(11, -52); }
  else if (mode === 'pull') { const u = Math.sin(t * 16) * 4; c.moveTo(-8, -37); c.lineTo(f.face * 17, -28 + u); c.moveTo(8, -37); c.lineTo(f.face * 20, -23 + u); }
  else if (sit) { c.moveTo(-10, -37); c.lineTo(-14, -25); c.lineTo(-3, -24); c.moveTo(10, -37); c.lineTo(15, -28); c.lineTo(8, -40 + Math.sin(t * 5 + f.seed * 9) * 7); }
  else { c.moveTo(-10, -37); c.lineTo(-14 + walk * 6, -24); c.moveTo(10, -37); c.lineTo(14 + walk * 6, -24); } c.stroke();
  if (sit) { c.fillStyle = '#ffcf33'; rr(c, -11, -32, 13, 15, 2); c.fill(); c.fillStyle = '#e4442e'; c.fillRect(-11, -27, 13, 5); }
  // head
  c.fillStyle = skin; circ(c, 0, -52, 10.5); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.arc(0, -52, 10.5, -.6, 1.5); c.fill();
  if (happy) { c.strokeStyle = '#2b1a18'; c.lineWidth = 1.7; for (const x of [-4, 4]) { c.beginPath(); c.arc(x, -51, 2.4, Math.PI, 0); c.stroke(); } c.fillStyle = 'rgba(255,90,90,.42)'; circ(c, -6.5, -47.5, 2.4); c.fill(); circ(c, 6.5, -47.5, 2.4); c.fill(); c.beginPath(); c.arc(0, -48, 3.6, 0, Math.PI); c.fillStyle = '#6b1f2a'; c.fill(); }
  else { c.fillStyle = '#1d1a24'; circ(c, -3.6, -51, 1.5); c.fill(); circ(c, 3.6, -51, 1.5); c.fill(); c.strokeStyle = '#2b1a18'; c.lineWidth = 2; c.beginPath(); c.moveTo(-7, -56); c.lineTo(-2, -54); c.moveTo(7, -56); c.lineTo(2, -54); c.moveTo(-3, -45.5); c.lineTo(3, -45.5); c.stroke(); }
  if (riot) { c.fillStyle = '#141b2d'; c.beginPath(); c.arc(0, -53, 12.5, Math.PI, 0); c.lineTo(12.5, -53); c.lineTo(-12.5, -53); c.fill(); if (!happy) { c.fillStyle = 'rgba(170,215,255,.32)'; rr(c, -11, -54, 22, 12, 4); c.fill(); } }
  else { c.fillStyle = '#1a2340'; rr(c, -11.5, -61, 23, 5, 2); c.fill(); c.beginPath(); c.moveTo(-13, -60); c.quadraticCurveTo(0, -73, 13, -60); c.fill(); c.fillStyle = '#f4f1e6'; c.fillRect(-11.5, -60, 23, 2); c.fillStyle = '#ffd34d'; circ(c, 0, -63.5, 2.2); c.fill(); }
  if (riot && !happy && f.hp > 1) { c.fillStyle = lin(c, -16, -44, 16, -6, 'rgba(210,235,255,.62)', 'rgba(110,160,210,.40)'); rr(c, -17, -45, 34, 40, 6); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#fff'; c.font = '800 7px system-ui'; c.textAlign = 'center'; c.fillText('NO FUN', 0, -22); if (f.hp < 3) { c.beginPath(); c.moveTo(-9, -44); c.lineTo(-2, -32); c.lineTo(-8, -26); c.lineTo(5, -12); c.stroke(); } }
  c.restore();
}
function droneArt(c, f, t) {
  c.strokeStyle = '#20263a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-26, -9); c.lineTo(26, -9); c.stroke();
  for (const x of [-26, 26]) { c.fillStyle = 'rgba(220,235,255,.42)'; oval(c, x, -15, 17 * Math.abs(Math.cos(t * 40 + x)) + 5, 2.6); c.fill(); c.fillStyle = '#20263a'; c.fillRect(x - 2, -15, 4, 8); }
  c.fillStyle = lin(c, 0, -16, 0, 11, '#566182', '#232a42'); rr(c, -16, -15, 32, 25, 9); c.fill();
  const happy = f.state === 'chill'; c.fillStyle = happy ? '#7dff9c' : '#ff4757'; circ(c, 0, -3, 6.5); c.fill(); c.fillStyle = 'rgba(255,255,255,.85)'; circ(c, -2, -5, 2); c.fill();
  c.strokeStyle = '#8d99bd'; c.lineWidth = 3; const o = f.state === 'in' ? 13 : 7; c.beginPath(); c.moveTo(-7, 10); c.lineTo(-o, 20); c.lineTo(-o + 6, 27); c.moveTo(7, 10); c.lineTo(o, 20); c.lineTo(o - 6, 27); c.stroke();
}
function bomberArt(c, f, t) {
  c.scale(f.dir, 1); c.fillStyle = '#7d2f3c'; c.beginPath(); c.moveTo(-62, -4); c.lineTo(-78, -31); c.lineTo(-58, -31); c.lineTo(-38, -8); c.fill();
  c.fillStyle = lin(c, 0, -20, 0, 20, '#f2ead5', '#c9b998', '#8c7b66'); c.beginPath(); c.moveTo(-72, -5); c.quadraticCurveTo(-20, -25, 36, -19); c.quadraticCurveTo(64, -15, 66, 0); c.quadraticCurveTo(60, 17, 20, 18); c.quadraticCurveTo(-30, 16, -72, -5); c.fill();
  c.fillStyle = '#b8394a'; c.beginPath(); c.moveTo(-40, 5); c.quadraticCurveTo(10, 12, 63, 7); c.lineTo(60, 10); c.quadraticCurveTo(20, 19, -18, 13); c.fill();
  c.fillStyle = lin(c, 18, -20, 46, -4, '#d3f3ff', '#4d8fb5'); c.beginPath(); c.moveTo(16, -19); c.quadraticCurveTo(40, -21, 50, -8); c.lineTo(18, -7); c.fill();
  c.fillStyle = '#a2917a'; c.beginPath(); c.moveTo(-10, 1); c.lineTo(22, 1); c.lineTo(-4, 26); c.lineTo(-24, 26); c.fill(); c.fillStyle = '#3a3040'; c.font = '800 10px system-ui'; c.textAlign = 'center'; c.save(); c.scale(f.dir, 1); c.fillText('WEEDKILLER', f.dir * -14, -3); c.restore();
  c.fillStyle = 'rgba(240,245,255,.42)'; oval(c, 69, 0, 3, 25 * Math.abs(Math.sin(t * 45)) + 5); c.fill(); c.fillStyle = '#2d2533'; circ(c, 67, 0, 5); c.fill();
}
function heliArt(c, f, t) {
  c.scale(f.dir, 1); c.rotate(.05); c.fillStyle = '#1d2744'; c.beginPath(); c.moveTo(-20, -10); c.lineTo(-86, -14); c.lineTo(-86, -6); c.lineTo(-20, 8); c.fill(); c.beginPath(); c.moveTo(-80, -10); c.lineTo(-94, -32); c.lineTo(-84, -32); c.lineTo(-70, -10); c.fill();
  c.fillStyle = 'rgba(230,240,255,.42)'; oval(c, -88, -14, 13 * Math.abs(Math.cos(t * 33)) + 2, 13); c.fill();
  c.fillStyle = lin(c, 0, -30, 0, 26, '#4b62a0', '#1f2b52'); c.beginPath(); c.ellipse(4, -2, 42, 27, 0, 0, TAU); c.fill(); c.fillStyle = lin(c, 14, -22, 44, 8, '#dff6ff', '#5b9cc4'); c.beginPath(); c.moveTo(16, -25); c.quadraticCurveTo(45, -18, 45, 1); c.lineTo(18, 3); c.fill();
  for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#d8f23c' : '#2f7bd6'; c.fillRect(-30 + i * 9, 5, 9, 7); } c.strokeStyle = '#141a2e'; c.lineWidth = 4; c.beginPath(); c.moveTo(-26, 34); c.lineTo(36, 34); c.moveTo(-10, 22); c.lineTo(-13, 34); c.moveTo(18, 22); c.lineTo(21, 34); c.stroke();
  c.fillStyle = '#141a2e'; c.fillRect(0, -40, 5, 14); c.fillStyle = 'rgba(230,240,255,.38)'; oval(c, 2, -41, 78 * Math.abs(Math.cos(t * 26)) + 12, 4); c.fill();
  c.fillStyle = Math.sin(t * 14) > 0 ? '#4aa8ff' : '#fff'; circ(c, -12, -29, 4); c.fill();
}
function blimpArt(c, f, t) {
  c.fillStyle = '#4a2140'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(-88 * f.dir, s * 8); c.lineTo(-134 * f.dir, s * 40); c.lineTo(-138 * f.dir, s * 5); c.fill(); }
  c.fillStyle = lin(c, 0, -56, 0, 56, '#ffb3a1', '#d6455e', '#6b1f48'); oval(c, 0, 0, 126, 54); c.fill(); c.strokeStyle = 'rgba(60,10,40,.28)'; c.lineWidth = 2; for (const k of [.72, .36]) { oval(c, 0, 0, 126, 54 * k); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.28)'; oval(c, -26, -31, 66, 10, -.05); c.fill();
  c.fillStyle = '#fff4e2'; c.font = '900 25px system-ui'; c.textAlign = 'center'; c.fillText('THE BUZZKILL', 0, 5, 200); c.font = '700 10px system-ui'; c.fillText('NO SMILING BENEATH THIS BALLOON', 0, 22, 190);
  c.fillStyle = '#33203a'; rr(c, -38, 52, 76, 23, 8); c.fill(); for (let i = 0; i < 4; i++) { c.fillStyle = '#ffe08a'; rr(c, -31 + i * 17, 57, 11, 9, 2); c.fill(); }
}
function ufoArt(c, f, t, g) {
  if (f.mode === 'beam' && f.state !== 'chill') { const len = groundY(g) - f.y, w = 60 + Math.sin(t * 20) * 5; c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = lin(c, 0, 0, 0, len, 'rgba(130,255,200,.75)', 'rgba(90,255,180,.18)'); c.beginPath(); c.moveTo(-26, 14); c.lineTo(26, 14); c.lineTo(w, len); c.lineTo(-w, len); c.fill(); c.strokeStyle = 'rgba(200,255,230,.6)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { const k = (t * .9 + i / 4) % 1; oval(c, 0, len * (1 - k), 26 + (w - 26) * (1 - k), 7); c.stroke(); } c.restore(); }
  c.fillStyle = lin(c, 0, -58, 0, -8, 'rgba(210,255,245,.92)', 'rgba(90,190,200,.5)'); c.beginPath(); c.arc(0, -13, 42, Math.PI, 0); c.fill();
  c.fillStyle = '#74d66b'; oval(c, 0, -26, 14, 17); c.fill(); c.fillStyle = f.state === 'chill' ? '#d8324a' : '#0d1a22'; oval(c, -5.5, -29, 4.2, f.state === 'chill' ? 2 : 6.5, .3); c.fill(); oval(c, 5.5, -29, 4.2, f.state === 'chill' ? 2 : 6.5, -.3); c.fill(); c.strokeStyle = '#174a2a'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, -19, 4, .2, Math.PI - .2); c.stroke();
  c.fillStyle = lin(c, 0, -24, 0, 26, '#f0f4ff', '#8f9bc9', '#3b3f70'); oval(c, 0, 0, 104, 26); c.fill(); c.fillStyle = '#2a2d55'; oval(c, 0, 13, 58, 12); c.fill();
  for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; c.fillStyle = `hsl(${(t * 160 + i * 40) % 360} 95% 68%)`; circ(c, -Math.cos(a) * 88, 2 + Math.sin(a) * 13, 4.6); c.fill(); }
}
export function van(c, g, t, look = HERO) {
  const W = g.W, gy = groundY(g), snow = SCENES[g.L.scene].snowy; c.save(); c.translate(W / 2, gy + 9);
  c.fillStyle = 'rgba(0,0,0,.34)'; oval(c, 0, 2, 122, 10); c.fill();
  // body: cream top, teal bottom
  c.fillStyle = lin(c, 0, -132, 0, -60, '#fffaf0', '#ecdcbf'); c.beginPath(); c.moveTo(-104, -60); c.lineTo(-101, -112); c.quadraticCurveTo(-98, -131, -78, -132); c.lineTo(74, -132); c.quadraticCurveTo(94, -131, 101, -106); c.lineTo(108, -62); c.fill();
  c.fillStyle = lin(c, 0, -70, 0, -10, '#2fc4b2', '#12806f'); c.beginPath(); c.moveTo(-105, -68); c.lineTo(108, -68); c.quadraticCurveTo(116, -50, 113, -20); c.quadraticCurveTo(112, -12, 102, -12); c.lineTo(-98, -12); c.quadraticCurveTo(-108, -14, -107, -30); c.fill();
  c.fillStyle = '#fffaf0'; c.fillRect(-105, -70, 214, 4);
  const lit = !['noon', 'dawn'].includes(g.L.scene), pane = (x, w) => { c.fillStyle = lit ? lin(c, 0, -118, 0, -80, '#ffe7a0', '#ffb648') : lin(c, x, -118, x + w, -80, '#cfeffd', '#5fa9c9'); rr(c, x, -118, w, 39, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.34)'; c.beginPath(); c.moveTo(x + w * .2, -118); c.lineTo(x + w * .46, -118); c.lineTo(x + w * .2, -79); c.lineTo(x + 2, -79); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2.5; rr(c, x, -118, w, 39, 7); c.stroke(); };
  pane(-90, 44); pane(-38, 44); pane(14, 40); pane(62, 34);
  c.fillStyle = '#e4572e'; for (const x of [-90, -58, -38, -6]) { c.beginPath(); c.moveTo(x, -118); c.lineTo(x + 12, -118); c.quadraticCurveTo(x + 9, -98, x + (x % 4 ? 11 : 1), -80); c.lineTo(x, -80); c.fill(); }
  // painted flowers and door line
  c.strokeStyle = 'rgba(0,40,40,.28)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(58, -66); c.lineTo(58, -14); c.moveTo(10, -66); c.lineTo(10, -14); c.stroke();
  for (const [x, y, r, col] of [[-44, -42, 13, '#ffd34d'], [-14, -30, 8, '#ff8fb3'], [34, -44, 9, '#fff3d6'], [82, -36, 8, '#ffd34d']]) { c.fillStyle = col; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; oval(c, x + Math.cos(a) * r * .62, y + Math.sin(a) * r * .62, r * .46, r * .3, a); c.fill(); } c.fillStyle = '#e4572e'; circ(c, x, y, r * .3); c.fill(); }
  c.fillStyle = '#fff6c4'; circ(c, 109, -45, 7); c.fill(); c.strokeStyle = '#d9dde6'; c.lineWidth = 3; c.stroke(); c.fillStyle = '#d9dde6'; rr(c, -112, -20, 228, 8, 4); c.fill();
  for (const x of [-64, 66]) { c.fillStyle = '#16131c'; circ(c, x, -12, 21); c.fill(); c.fillStyle = '#e9e4d8'; circ(c, x, -12, 12); c.fill(); c.fillStyle = '#e4572e'; circ(c, x, -12, 4.5); c.fill(); }
  // roof rack, snow, fairy lights
  c.strokeStyle = '#6b4a35'; c.lineWidth = 4; c.beginPath(); c.moveTo(-78, -137); c.lineTo(76, -137); c.stroke(); if (snow) { c.fillStyle = '#fff'; for (let x = -88; x < 88; x += 22) { oval(c, x + 6, -133, 16, 5); c.fill(); } }
  for (let i = 0; i <= 12; i++) { const x = -100 + i * 17, y = -126 + Math.sin(i / 12 * Math.PI * 3) ** 2 * 8, on = Math.sin(t * 3 + i * 2) > -.3, col = ['255,90,90', '255,211,77', '110,230,140', '100,190,255'][i % 4]; if (on) { c.globalAlpha = .7; c.drawImage(glow(col), x - 11, y - 11, 22, 22); c.globalAlpha = 1; } c.fillStyle = `rgb(${col})`; circ(c, x, y, 2.8); c.fill(); }
  c.restore(); hero(c, g, t, look);
}
function hero(c, g, t, L) {
  const m = muzzle(g), a = g.aim, left = Math.cos(a) < 0, kick = Math.max(0, g.kick || 0), roof = groundY(g) - ROOF; c.save(); c.translate(m.x, m.y); const d = left ? -1 : 1, bx = -d * 17;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // legs, body
  c.strokeStyle = '#31456e'; c.lineWidth = 11; c.beginPath(); c.moveTo(bx - 5, 10); c.lineTo(bx - 9, 24); c.moveTo(bx + 5, 10); c.lineTo(bx + 11, 24); c.stroke();
  c.fillStyle = lin(c, bx - 15, 0, bx + 15, 0, shadeHex(L.shirt, .18), shadeHex(L.shirt, -.2)); rr(c, bx - 15, -24, 30, 38, 11); c.fill(); c.fillStyle = 'rgba(255,240,190,.75)'; for (const [x, y] of [[-7, -12], [5, -5], [-4, 4], [8, 7]]) { circ(c, bx + x, y, 2.4); c.fill(); }
  // head
  const hx = bx + d * 2, hy = -40 + Math.sin(t * 2) * .8; c.save(); c.translate(hx, hy); c.scale(d, 1); c.rotate(Math.max(-.35, Math.min(.35, (Math.atan2(Math.sin(a), Math.abs(Math.cos(a))) + .5) * .3)));
  c.fillStyle = L.hair; circ(c, -3, -2, 16); c.fill(); if (L.hat !== 'santa') { c.beginPath(); c.arc(0, -4, 16.5, Math.PI, 0); c.fill(); }
  c.fillStyle = L.skin; circ(c, 1, 0, 14); c.fill(); if (L.beard) { c.fillStyle = L.hair; c.beginPath(); c.moveTo(-12, 1); c.quadraticCurveTo(-10, 20, 4, 19); c.quadraticCurveTo(17, 17, 15, 3); c.quadraticCurveTo(8, 6, 4, 5); c.quadraticCurveTo(-6, 7, -12, 1); c.fill(); }
  c.strokeStyle = '#5b2430'; c.lineWidth = 2; c.beginPath(); c.arc(7, 7, 4, .1, 2.6); c.stroke(); c.fillStyle = L.skin; circ(c, 13, 2, 3.4); c.fill();
  if (L.glasses) { c.fillStyle = '#17151f'; rr(c, -1, -6, 9, 7, 3); c.fill(); rr(c, 9, -6, 7, 7, 3); c.fill(); c.strokeStyle = '#17151f'; c.lineWidth = 2; c.beginPath(); c.moveTo(-11, -4); c.lineTo(15, -4); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(1, -5, 3, 2); } else { c.fillStyle = '#1c1820'; circ(c, 5, -3, 1.8); c.fill(); circ(c, 12, -3, 1.8); c.fill(); }
  if (L.hat === 'santa') { c.fillStyle = lin(c, 0, -34, 0, -8, '#ff5a52', '#c3202f'); c.beginPath(); c.moveTo(-15, -9); c.quadraticCurveTo(-10, -32, 4, -31); c.quadraticCurveTo(-14, -34, -26, -14 + Math.sin(t * 4) * 2); c.quadraticCurveTo(-14, -26, 16, -9); c.fill(); c.beginPath(); c.moveTo(-15, -9); c.quadraticCurveTo(0, -38, 16, -9); c.fill(); c.fillStyle = '#fff'; rr(c, -17, -13, 34, 8, 4); c.fill(); circ(c, -26, -13 + Math.sin(t * 4) * 2, 5.5); c.fill(); }
  if (L.hat === 'bucket') { c.fillStyle = '#4f8f4a'; c.beginPath(); c.moveTo(-12, -24); c.lineTo(12, -24); c.lineTo(19, -7); c.lineTo(-19, -7); c.fill(); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(-15, -14, 31, 3); }
  c.restore();
  // the glass cannon
  c.rotate(a); c.translate(-kick * 9, 0); const hot = g.heat; if (left) c.scale(1, -1);
  c.fillStyle = lin(c, 0, -13, 0, 13, 'rgba(210,255,225,.95)', 'rgba(70,200,140,.78)', 'rgba(20,110,90,.92)'); rr(c, -20, -12, 34, 24, 12); c.fill(); rr(c, 8, -8.5, 54, 17, 5); c.fill();
  if (hot > .05) { c.fillStyle = `rgba(255,${120 - hot * 70 | 0},40,${hot * .8})`; rr(c, 8, -8.5, 54, 17, 5); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,.6)'; rr(c, -10, -8, 66, 3, 2); c.fill(); c.fillStyle = '#e3b23c'; for (const x of [10, 34, 58]) { rr(c, x, -10.5, 5, 21, 2); c.fill(); }
  c.strokeStyle = '#e3b23c'; c.lineWidth = 5; c.beginPath(); c.moveTo(-6, -10); c.lineTo(-11, -20); c.stroke(); c.fillStyle = '#6b4a35'; rr(c, -19, -28, 16, 9, 3); c.fill(); c.globalAlpha = .7; c.drawImage(glow('255,150,60'), -21, -38, 20, 20); c.globalAlpha = 1;
  c.fillStyle = 'rgba(120,220,255,.55)'; rr(c, -17, 1, 27, 8, 5); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 3; i++) { circ(c, -11 + i * 8, 6 - ((t * 2 + i * .4) % 1) * 7, 1.4); c.fill(); }
  c.strokeStyle = shadeHex(L.shirt, -.1); c.lineWidth = 8; c.beginPath(); c.moveTo(-19, 8); c.lineTo(5, 14); c.lineTo(18, 10); c.stroke(); c.fillStyle = L.skin; circ(c, 20, 9, 5.5); c.fill();
  c.restore();
}
function bubble(c, x, y, text, W) {
  c.font = '700 14px ui-rounded, system-ui, sans-serif'; const w = c.measureText(text).width + 20, X = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x)); c.fillStyle = 'rgba(255,255,255,.95)'; rr(c, X - w / 2, y - 26, w, 26, 13); c.fill(); c.beginPath(); c.moveTo(x - 5, y - 2); c.lineTo(x + 5, y - 2); c.lineTo(x, y + 7); c.fill(); c.fillStyle = '#26203a'; c.textAlign = 'center'; c.fillText(text, X, y - 8);
}
function weather(c, g, t) {
  const P = g.L.scene, gy = groundY(g), W = g.W, H = g.H;
  if (P === 'rain') { c.strokeStyle = 'rgba(210,230,245,.36)'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 110; i++) { const x = (i * 137.5 + t * -160) % (W + 60), X = x < 0 ? x + W + 60 : x, y = (i * 71.3 + t * 1050) % H; c.moveTo(X, y); c.lineTo(X - 4, y + 22); } c.stroke(); }
  if (P === 'snow') { c.fillStyle = 'rgba(255,255,255,.88)'; c.beginPath(); for (let i = 0; i < 100; i++) { const r = 1 + i % 4 * .8, x = (i * 97.3 + Math.sin(t * .7 + i) * 30 + W) % W, y = (i * 53.7 + t * (34 + i % 5 * 13)) % H; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); }
  if (P === 'dawn' || P === 'sunset' || P === 'dusk' || P === 'noon') for (let i = 0; i < 16; i++) { c.globalAlpha = .25 + .3 * Math.sin(t * 2 + i * 3); const x = (i * 131 + t * 14 + Math.sin(t + i) * 24) % W, y = gy - 20 - (i * 37 % 190) + Math.sin(t * .8 + i) * 14; c.drawImage(glow('255,240,170'), x - 7, y - 7, 14, 14); } c.globalAlpha = 1;
}
function skyShow(c, g, t) {
  const P = SCENES[g.L.scene], gy = groundY(g), W = g.W;
  if (P.aurora) { c.globalCompositeOperation = 'screen'; for (let b = 0; b < 3; b++) { for (let x = 0; x < W; x += 26) { const y = gy * (.16 + b * .09) + Math.sin(x / 190 + t * .35 + b * 2) * 44, h = 150 + Math.sin(x / 70 + t * .8 + b) * 46; c.globalAlpha = .22 + .10 * Math.sin(x / 90 + t + b); c.drawImage(glow(b === 1 ? '170,100,255' : '70,255,170'), x - 40, y - h * .5, 106, h * 1.7); } } c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (P.beams) { c.globalCompositeOperation = 'screen'; for (let i = 0; i < 2; i++) { const x = W * (.12 + i * .76), a = Math.sin(t * .4 + i * 2.4) * .5; c.save(); c.translate(x, gy - 10); c.rotate(a); c.fillStyle = lin(c, 0, 0, 0, -g.H * .95, 'rgba(190,220,255,.30)', 'rgba(190,220,255,0)'); c.beginPath(); c.moveTo(-5, 0); c.lineTo(-64, -g.H * .95); c.lineTo(64, -g.H * .95); c.lineTo(5, 0); c.fill(); c.restore(); } c.globalCompositeOperation = 'source-over'; }
}
const GIFT = { triple: ['⁂', '#ffd34d'], big: ['◎', '#ff8fb3'], ice: ['❄', '#8fdcff'], water: ['♣', '#8ff0a0'] };
const ART = { drone: droneArt, bomber: bomberArt, heli: heliArt, blimp: blimpArt, ufo: ufoArt };

export function render(c, g, fx, t, view) {
  const { px, dpr } = view, W = g.W, H = g.H, gy = groundY(g), P = SCENES[g.L.scene];
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(backdrop(g.L.scene, W, H, px), 0, 0);
  const sh = fx.shake > 0 ? fx.shake * 9 : 0; c.setTransform(px, 0, 0, px, (Math.random() - .5) * sh * px, (Math.random() - .5) * sh * px);
  skyShow(c, g, t);
  for (const f of g.foes) if (!['para', 'riot'].includes(f.kind)) foe(c, g, f, t, fx);
  for (const p of g.plants) {
    if (p.alive) { c.fillStyle = 'rgba(0,0,0,.28)'; oval(c, p.x, gy + 5, 30, 5); c.fill(); plant(c, g, p, t, p.x, gy + 6, W < 800 ? .8 : 1); if (p.hp < 90) { c.fillStyle = 'rgba(0,0,0,.45)'; rr(c, p.x - 20, gy + 14, 40, 6, 3); c.fill(); c.fillStyle = p.hp > 45 ? '#9be86b' : '#ff7a59'; rr(c, p.x - 20, gy + 14, 40 * p.hp / 100, 6, 3); c.fill(); } }
    else if (!p.held) { c.fillStyle = 'rgba(0,0,0,.38)'; oval(c, p.x, gy + 5, 19, 6); c.fill(); c.strokeStyle = '#7a5b3c'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, gy + 5); c.lineTo(p.x + 3, gy - 8); c.stroke(); }
  }
  van(c, g, t);
  for (const f of g.foes) if (['para', 'riot'].includes(f.kind)) foe(c, g, f, t, fx);
  for (const k of g.crates) { c.save(); c.translate(k.x, k.y + 30); c.rotate(Math.sin(k.t * 1.4) * .12); chute(c, '#43b36b', 0); c.translate(0, -30); c.globalAlpha = .55; c.drawImage(glow('255,230,130'), -52, -52, 104, 104); c.globalAlpha = 1; c.fillStyle = lin(c, 0, -20, 0, 20, '#d69a5c', '#94602f'); rr(c, -20, -20, 40, 40, 6); c.fill(); c.strokeStyle = '#6b431f'; c.lineWidth = 3; c.stroke(); const [ic, col] = GIFT[k.gift]; c.fillStyle = col; c.font = '800 25px system-ui'; c.textAlign = 'center'; c.fillText(ic, 0, 9); c.restore(); }
  for (const k of g.cans) { c.save(); c.translate(k.x, k.y); c.rotate(Math.sin(k.t * 5) * .3); c.fillStyle = lin(c, -10, 0, 10, 0, '#ffe25c', '#c99a16'); rr(c, -10, -16, 20, 30, 5); c.fill(); c.fillStyle = '#1d1a24'; c.fillRect(-10, -6, 20, 10); c.fillStyle = '#ffe25c'; c.font = '800 9px system-ui'; c.textAlign = 'center'; c.fillText('ICK', 0, 2); c.fillStyle = '#b23a3a'; c.fillRect(-5, -20, 10, 5); c.restore(); }
  // smoke rings
  for (const s of g.shots) { const a = Math.atan2(s.vy, s.vx), r = s.r; c.save(); c.translate(s.x, s.y); c.globalCompositeOperation = 'screen'; c.globalAlpha = .8; c.drawImage(glow('130,255,170'), -r * 2.4, -r * 2.4, r * 4.8, r * 4.8); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.rotate(a); c.strokeStyle = 'rgba(240,255,245,.95)'; c.lineWidth = r * .42; oval(c, 0, 0, r * .55, r); c.stroke(); c.strokeStyle = 'rgba(120,240,160,.7)'; c.lineWidth = r * .16; oval(c, -2, 0, r * .55, r); c.stroke(); c.restore(); }
  // smoke and bits
  for (const p of fx.parts) {
    const k = p.t / p.life; c.globalAlpha = Math.max(0, (p.a || 1) * (1 - k) * Math.min(1, k * 8 + .2)); const r = p.r * (1 + k * (p.grow || 0));
    if (p.kind === 'smoke') c.drawImage(puff(p.col), p.x - r, p.y - r, r * 2, r * 2);
    else if (p.kind === 'glow') { c.globalCompositeOperation = 'screen'; c.drawImage(glow(p.col), p.x - r, p.y - r, r * 2, r * 2); c.globalCompositeOperation = 'source-over'; }
    else if (p.kind === 'ring') { c.strokeStyle = `rgb(${p.col})`; c.lineWidth = 5 * (1 - k) + .5; circ(c, p.x, p.y, r); c.stroke(); }
    else { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + p.t * p.spin); c.fillStyle = `rgb(${p.col})`; if (p.kind === 'leaf') { oval(c, 0, 0, r, r * .38); c.fill(); } else c.fillRect(-r, -r * .5, r * 2, r); c.restore(); }
  }
  c.globalAlpha = 1; weather(c, g, t);
  if (P.shade) { c.fillStyle = lin(c, 0, gy - 260, 0, gy, P.shade.replace(/[\d.]+\)$/, '0)'), P.shade); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .55; c.fillRect(-20, gy - 260, W + 40, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
  if (fx.fog > 0) { c.globalAlpha = Math.min(.85, fx.fog); for (let i = 0; i < 16; i++) { const x = (i / 15) * W + Math.sin(t * 1.4 + i * 2) * 46, y = gy - 70 - (i * 73 % Math.max(200, H * .62)), r = 190; c.drawImage(puff('200,255,205'), x - r, y - r, r * 2, r * 2); } c.globalAlpha = 1; }
  for (const f of g.foes) if (f.line && f.state === 'chill' && f.t < 3.6) { const b = centre(f); bubble(c, b.x, b.y - (f.sat != null && f.y >= gy ? 34 : 52), f.line, W); }
  for (const p of fx.texts) { const k = p.t / p.life; c.globalAlpha = 1 - k * k; c.font = `900 ${p.size}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeStyle = 'rgba(20,14,40,.65)'; const x = Math.max(60, Math.min(W - 60, p.x)); const y = Math.max(view.top + 60 + p.size, p.y) - k * 40; c.strokeText(p.s, x, y); c.fillStyle = p.col; c.fillText(p.s, x, y); } c.globalAlpha = 1;
  // heat arc around the cannon
  if (g.state === 'play' && g.heat > .04) { const m = muzzle(g); c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = 'rgba(10,10,30,.42)'; c.beginPath(); c.arc(m.x, m.y, 92, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); c.strokeStyle = g.jam > 0 ? (Math.sin(t * 20) > 0 ? '#ff4d4d' : '#ffd0c0') : g.heat > .7 ? '#ff8a3d' : '#a6f07a'; c.beginPath(); c.arc(m.x, m.y, 92, Math.PI * 1.25, Math.PI * (1.25 + .5 * Math.min(1, g.heat))); c.stroke(); }
  if (fx.aim && g.state === 'play') { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 2; circ(c, fx.aim.x, fx.aim.y, 13); c.stroke(); c.fillStyle = '#fff'; circ(c, fx.aim.x, fx.aim.y, 2); c.fill(); }
  const boss = g.foes.find(f => (f.kind === 'blimp' || f.kind === 'ufo') && f.state !== 'chill');
  if (boss) { const w = Math.min(420, W * .6), y = W > H ? view.top + 8 : view.top + 58 * view.k; c.fillStyle = 'rgba(15,10,35,.6)'; rr(c, W / 2 - w / 2 - 3, y - 3, w + 6, 16, 8); c.fill(); c.fillStyle = lin(c, W / 2 - w / 2, 0, W / 2 + w / 2, 0, '#ff5d7a', '#ffc14d'); rr(c, W / 2 - w / 2, y, w * Math.max(0, boss.hp / boss.max), 10, 5); c.fill(); }
  // vignette
  c.setTransform(1, 0, 0, 1, 0, 0); const cw = c.canvas.width, ch = c.canvas.height; if (fx.vigKey !== cw + ',' + ch) { fx.vigKey = cw + ',' + ch; const v = c.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * .45, cw / 2, ch / 2, Math.max(cw, ch) * .72); v.addColorStop(0, 'rgba(10,5,30,0)'); v.addColorStop(1, 'rgba(10,5,30,.36)'); fx.vig = v; } c.fillStyle = fx.vig; c.fillRect(0, 0, cw, ch);
}
function foe(c, g, f, t, fx) {
  c.save(); c.translate(f.x, f.y); const happy = f.state === 'chill', foot = f.kind === 'para' || f.kind === 'riot';
  if (happy && (foot ? f.sat > 2.7 : f.t > 1.9)) c.globalAlpha = Math.max(0, foot ? (3.4 - f.sat) / .7 : (f.kind === 'blimp' || f.kind === 'ufo' ? 1 - Math.max(0, f.t - 3) : (2.6 - f.t) / .7));
  if (f.flash > 0) { c.save(); c.globalCompositeOperation = 'screen'; c.drawImage(glow('255,255,255'), -SIZE[f.kind] * 1.7, -SIZE[f.kind] * 1.7 - (foot ? 30 : 0), SIZE[f.kind] * 3.4, SIZE[f.kind] * 3.4); c.restore(); c.translate((Math.random() - .5) * 5, 0); }
  if (foot) {
    const air = f.y < groundY(g) - 1;
    if (air) { const s = Math.sin(f.t * (happy ? 2.4 : 1.6) + f.seed * 6) * (happy ? .22 : .09); c.translate(0, -90); c.rotate(s); c.translate(0, 90); chute(c, happy ? '#63d97e' : f.kind === 'riot' ? '#222c44' : '#d8483f', s); officer(c, f, t, 'fall'); }
    else { c.fillStyle = 'rgba(0,0,0,.28)'; oval(c, 0, 1, 18, 4); c.fill(); officer(c, f, t, happy ? 'sit' : f.state); }
  } else {
    if (f.carry != null) plant(c, g, { ...g.plants[f.carry], hp: 90, hurt: 0 }, t, 0, 108, .82);
    if (happy) c.rotate(Math.sin(f.t * 4) * .22); else if (f.kind === 'drone') c.rotate(Math.max(-.3, Math.min(.3, (f.vx || 0) / 600)));
    ART[f.kind](c, f, t, g);
  }
  c.restore();
}
// The talking plant between levels.
export function spirit(c, w, h, t) {
  c.clearRect(0, 0, w, h); c.save(); c.translate(w / 2, h * .98); const s = h / 175; c.scale(s, s); c.globalCompositeOperation = 'screen'; c.globalAlpha = .75; c.drawImage(glow('130,255,150'), -110, -185, 220, 220); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.save(); c.transform(1, 0, Math.sin(t * 1.5) * .05, 1, 0, Math.sin(t * 2) * 3 - 3); c.drawImage(plantSprite(0, false), -70, -161, 140, 161);
  c.fillStyle = '#17151f'; rr(c, -27, -94, 24, 16, 6); c.fill(); rr(c, 3, -94, 24, 16, 6); c.fill(); c.fillRect(-5, -91, 10, 4); c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-23, -91, 7, 3); c.fillRect(7, -91, 7, 3); c.strokeStyle = '#17351f'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(0, -73, 12, .3, Math.PI - .3); c.stroke(); c.restore(); c.restore();
}
