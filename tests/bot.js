// Plays a level without a screen. skill: seconds between looking for a new target (lower is better).
import { createGame, step, aimAt, centre, hotbox, muzzle, offer, rng } from '../js/sim.js';
export function play(level, { W = 1280, H = 720, seed = 1, up = {}, react = 0.35, wobble = 30, idle = false, loop = 0, lead = 1 } = {}) {
  const g = createGame({ W, H, level, seed, up, loop }), R = rng(seed * 31 + 7), dt = 1 / 60; let next = 0, target = null, rest = false, ox = 0, oy = 0;
  while (g.state === 'play' && g.t < 400) {
    if (!idle) {
      if (g.t > next || !target || target.gone || target.dead || target.state === 'chill') {
        if (g.t > next) {
          next = g.t + react; ox = (R() - .5) * 2 * wobble; oy = (R() - .5) * 2 * wobble;
          const all = [...g.foes.filter(f => f.state !== 'chill' && f.y > 0), ...g.cans, ...g.crates];
          target = all.sort((a, b) => b.y - a.y)[0] || null;
        } else target = null;
      }
      if (g.heat > .85) rest = true; if (g.heat < .3) rest = false;
      g.firing = !!target && !rest;
      if (target) { const c = target.kind ? centre(target) : target; aimAt(g, c.x + ox, c.y + oy, 0); const m = muzzle(g), T = lead * Math.hypot(c.x - m.x, c.y - m.y) / Math.max(1050, g.H * 1.35); aimAt(g, c.x + ox + (target.vx || 0) * T, c.y + oy + (target.vy || 0) * T); }
      if (g.charge >= 1 && g.foes.length > 5) hotbox(g);
    }
    step(g, dt); g.events.length = 0;
  }
  return g;
}
export function campaign(o = {}) {
  let up = {}; const out = [];
  for (let l = 0; l < 8; l++) { const g = play(l, { ...o, up }); out.push(`${l + 1}:${g.state === 'won' ? g.plants.filter(p => p.alive).length : 'LOST'}@${g.t.toFixed(0)}s`); const c = offer(up, rng(l + (o.seed || 1) * 9)); if (c[0]) up = { ...up, [c[0]]: (up[c[0]] || 0) + 1 }; }
  return out.join(' ');
}
if (process.argv[1].endsWith('bot.js')) for (const [n, o] of Object.entries({ good: { react: .3, wobble: 25 }, ok: { react: .55, wobble: 50 }, poor: { react: .9, wobble: 80, lead: 0 }, clumsy: { react: 1.3, wobble: 120, lead: 0 } })) for (const v of [[1280, 720], [640, 1385]]) for (const seed of [1, 2]) console.log(n.padEnd(5), v.join('x').padEnd(9), campaign({ ...o, W: v[0], H: v[1], seed }));
