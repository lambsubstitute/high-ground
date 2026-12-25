// Home-made dub: bass, off-beat chops, a lazy drum and a melodica. All synthesised, nothing sampled.
let ac = null, master, music, echo, noise, timer = null, step16 = 0, nextT = 0, muted = false, intensity = 0;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
export const isMuted = () => muted;
export function setMuted(m) { muted = m; if (ac) master.gain.setTargetAtTime(m ? 0 : .8, ac.currentTime, .02); }
export function start() { // must be called from a tap or key press
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : .8; const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
  music = ac.createGain(); music.gain.value = .5; music.connect(master);
  echo = ac.createDelay(1); echo.delayTime.value = 60 / 78 * .75; const fb = ac.createGain(), lp = ac.createBiquadFilter(); fb.gain.value = .42; lp.frequency.value = 1700; echo.connect(lp).connect(fb).connect(echo); lp.connect(music);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  nextT = ac.currentTime + .1; timer = setInterval(schedule, 60);
}
export function suspend(on) { if (ac) on ? ac.suspend() : ac.resume(); }
export function setIntensity(v) { intensity = v; }
function tone(t, f, len, type, vol, { to, dest = music, cut, wet = 0, attack = .005 } = {}) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); let out = g;
  if (cut) { const l = ac.createBiquadFilter(); l.frequency.value = cut; g.connect(l); out = l; } o.connect(g); out.connect(dest); if (wet) { const w = ac.createGain(); w.gain.value = wet; out.connect(w).connect(echo); } o.start(t); o.stop(t + len + .03);
}
function hiss(t, len, vol, type, freq, { to, dest = music, wet = 0 } = {}) {
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g).connect(dest); if (wet) { const w = ac.createGain(); w.gain.value = wet; g.connect(w).connect(echo); } s.start(t, Math.random() * .5); s.stop(t + len + .03);
}
const CH = [[57, 60, 64], [57, 60, 64], [62, 65, 69], [55, 59, 62]], ROOT = [33, 33, 38, 31];
const BASS = { 0: 0, 3: 0, 4: 7, 6: 12, 10: 7, 11: 5, 14: 3 }, TUNE = [[2, 76], [5, 74], [6, 72], [10, 69], [18, 72], [21, 74], [22, 76], [34, 77], [37, 76], [38, 74], [42, 72], [50, 71], [53, 72], [54, 74], [58, 67]];
function schedule() {
  if (ac.state !== 'running') return; if (nextT < ac.currentTime - .3) nextT = ac.currentTime + .05; const s = 60 / 78 / 4;
  while (nextT < ac.currentTime + .22) {
    const b = Math.floor(step16 / 16) % 4, i = step16 % 16, loop = Math.floor(step16 / 64), t = nextT + (i % 2 ? s * .16 : 0);
    if (BASS[i] != null && !(loop % 4 === 3 && i > 10)) tone(t, hz(ROOT[b] + BASS[i]), .34, 'triangle', .62, { cut: 420 });
    if (i % 8 === 4 || (i % 8 === 6 && b === 3)) for (const n of CH[b]) tone(t, hz(n), .11, 'square', .07, { cut: 1500, wet: i === 12 && b % 2 ? .8 : .12 });
    if (i === 8) { tone(t, 120, .2, 'sine', .75, { to: 45 }); hiss(t, .1, .22, 'bandpass', 1700, { wet: loop % 2 ? .6 : .1 }); }
    if (i % 2 === 0) hiss(t, .035, i % 4 === 2 ? .10 : .05, 'highpass', 7500);
    if (intensity > .5 && i % 4 === 0) tone(t, 110, .15, 'sine', .5, { to: 45 });
    if (loop % 4 >= 2) for (const [q, n] of TUNE) if (q === step16 % 64) tone(t, hz(n), .42, 'sawtooth', .055, { cut: 1900, wet: .45, attack: .03 });
    step16++; nextT += s;
  }
}
let lastShot = 0;
export function sfx(type, o = {}) {
  if (!ac || muted || ac.state !== 'running') return; const t = ac.currentTime, D = { dest: master };
  switch (type) {
    case 'fire': if (t - lastShot < .05) return; lastShot = t; hiss(t, .11, .15, 'bandpass', 900, { to: 300, ...D }); tone(t, 230, .09, 'sine', .22, { to: 110, ...D }); break;
    case 'hit': tone(t, 340, .06, 'square', .07, { to: 200, cut: 1500, ...D }); break;
    case 'chill': { const n = [69, 72, 74, 76, 79, 81, 84][Math.min(6, (o.combo || 1) % 7)]; tone(t, hz(n), .2, 'triangle', .2, { wet: .3, ...D }); hiss(t, .3, .10, 'lowpass', 1400, { to: 300, ...D }); break; }
    case 'jam': hiss(t, .9, .22, 'highpass', 2500, D); tone(t, 200, .4, 'sawtooth', .10, { to: 70, cut: 900, ...D }); break;
    case 'grab': tone(t, 300, .3, 'square', .10, { to: 800, cut: 2000, ...D }); break;
    case 'plantLost': tone(t, 300, .5, 'triangle', .28, { to: 90, ...D }); break;
    case 'plantBack': case 'gift': [72, 76, 79, 84].forEach((n, i) => tone(t + i * .06, hz(n), .22, 'triangle', .18, D)); break;
    case 'splat': hiss(t, .3, .3, 'lowpass', 900, { to: 150, ...D }); break;
    case 'canHit': tone(t, 700, .12, 'triangle', .2, { to: 1200, ...D }); break;
    case 'hotbox': hiss(t, 1.6, .4, 'lowpass', 300, { to: 3500, ...D }); tone(t, 55, 1.2, 'sine', .6, { to: 34, ...D }); break;
    case 'beam': tone(t, 240, 1.6, 'sine', .14, { to: 720, wet: .4, ...D }); break;
    case 'bossDown': case 'won': [60, 64, 67, 72, 76].forEach((n, i) => tone(t + i * .1, hz(n), .6, 'triangle', .22, { wet: .5, ...D })); break;
    case 'lost': [64, 60, 57, 52].forEach((n, i) => tone(t + i * .22, hz(n), .5, 'triangle', .24, { wet: .4, ...D })); break;
    case 'click': tone(t, 520, .06, 'triangle', .15, D); break;
  }
}
