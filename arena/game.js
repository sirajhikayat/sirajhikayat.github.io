(() => {
'use strict';
const cv = document.getElementById('c'), g = cv.getContext('2d');
const W = 960, H = 540, GY = 440, WORLD = 1600;
const H0 = location.hash || '';
const hv = k => { const m = H0.match(new RegExp(k + '=(\\d+)')); return m ? +m[1] : null; };
const BOT = H0.includes('bot');
function fit() { const s = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; }
addEventListener('resize', fit); fit();

// ---------- save ----------
const KEY = 'arena.heroes.v1';
let save = { coins: 0, best: 0, mute: false, up: { dmg: 0, hp: 0, spd: 0, rate: 0, spc: 0 } };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { save = Object.assign(save, s); save.up = Object.assign({ dmg: 0, hp: 0, spd: 0, rate: 0, spc: 0 }, s.up); } } catch (e) {}
const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
if (hv('coins') != null) save.coins = hv('coins');
const UPS = [
  { k: 'dmg', n: 'قوة الضربة', d: '+ ضرر' , ic: '👊' },
  { k: 'hp', n: 'الصحة', d: '+ طاقة', ic: '❤' },
  { k: 'spd', n: 'السرعة', d: '+ حركة', ic: '⚡' },
  { k: 'rate', n: 'سرعة الضرب', d: '+ ضربات', ic: '🌀' },
  { k: 'spc', n: 'القدرة الخاصة', d: '+ موجة', ic: '💥' },
];
const MAXUP = 8, cost = l => Math.round(30 * Math.pow(1.55, l));

// ---------- audio ----------
let ac = null;
function initAudio() { if (ac) return; try { ac = new (window.AudioContext || window.webkitAudioContext)(); startMusic(); } catch (e) {} }
function tone(f, d, type = 'square', vol = .07, slide = 0, delay = 0) {
  if (!ac || save.mute) return;
  const t = ac.currentTime + delay, o = ac.createOscillator(), v = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, vol = .1) {
  if (!ac || save.mute) return;
  const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; v.gain.value = vol; s.connect(v); v.connect(ac.destination); s.start();
}
const sfx = {
  swing: () => tone(520, .09, 'sawtooth', .04, -300),
  hit: () => { noise(.08, .09); tone(180, .09, 'square', .06, -80); },
  jump: () => tone(300, .15, 'square', .05, 300),
  coin: () => { tone(880, .07, 'square', .04); tone(1320, .1, 'square', .04, 0, .06); },
  hurt: () => { tone(220, .25, 'sawtooth', .08, -150); noise(.12, .08); },
  special: () => { tone(120, .5, 'sawtooth', .1, 500); noise(.35, .12); },
  die: () => { tone(400, .2, 'square', .06, -300); },
  boom: () => { noise(.3, .16); tone(70, .3, 'sine', .15, -30); },
  buy: () => { tone(660, .08, 'square', .05); tone(990, .12, 'square', .05, 0, .08); },
  shoot: () => tone(700, .1, 'triangle', .04, -400),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, .16, 'square', .05, 0, i * .1)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, .25, 'triangle', .07, 0, i * .18)),
};
let musicOn = false;
function startMusic() {
  if (musicOn) return; musicOn = true;
  const bass = [110, 110, 165, 110, 131, 131, 196, 165], lead = [440, 0, 523, 0, 587, 523, 440, 0];
  let i = 0;
  setInterval(() => {
    if (!ac || save.mute || st !== 'play') return;
    const k = i++ % 8; tone(bass[k], .22, 'triangle', .05);
    if (lead[k]) tone(lead[k], .12, 'square', .014);
  }, 230);
}

// ---------- input ----------
const ptr = new Map();
let ui = [];
function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); initAudio(); const p = pos(e); ptr.set(e.pointerId, p);
  if (st === 'play') { if (Math.hypot(p.x - (W - 45), p.y - 42) < 30) { st = 'pause'; } return; }
  for (let i = ui.length - 1; i >= 0; i--) { const b = ui[i]; if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); break; } }
});
cv.addEventListener('pointermove', e => { if (ptr.has(e.pointerId)) ptr.set(e.pointerId, pos(e)); });
const rel = e => ptr.delete(e.pointerId);
cv.addEventListener('pointerup', rel); cv.addEventListener('pointercancel', rel); cv.addEventListener('pointerleave', rel);
cv.addEventListener('contextmenu', e => e.preventDefault());
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; initAudio(); if (e.code === 'Escape' || e.code === 'KeyP') { if (st === 'play') st = 'pause'; else if (st === 'pause') st = 'play'; } });
addEventListener('keyup', e => { keys[e.code] = false; });
const BTN = {
  left: { x: 95, y: H - 80, r: 46 }, right: { x: 215, y: H - 80, r: 46 },
  jump: { x: W - 225, y: H - 75, r: 42 }, atk: { x: W - 110, y: H - 100, r: 55 }, spc: { x: W - 85, y: H - 225, r: 38 },
};
function btnDown(b) { for (const p of ptr.values()) if (Math.hypot(p.x - b.x, p.y - b.y) < b.r + 14) return true; return false; }
const inp = { l: false, r: false, j: false, a: false, s: false }, prev = { j: false, a: false, s: false };

// ---------- state ----------
let st = 'menu', shopFrom = 'menu';
let P, enemies, projs, coinsE, parts, texts, rings, queue, wave, spawnT, banner, shake, runCoins, camX, tut, time = 0, waveClear;
const rnd = (a, b) => a + Math.random() * (b - a);
const maxHP = () => 100 + 20 * save.up.hp;

function newRun(startWave) {
  P = { x: 400, y: GY, vx: 0, vy: 0, f: 1, hp: maxHP(), inv: 0, atkT: 0, atkCd: 0, combo: 0, comboT: 0, spcCd: 0, walk: 0, air: false, kx: 0, w: 40, h: 78 };
  enemies = []; projs = []; coinsE = []; parts = []; texts = []; rings = []; runCoins = 0; camX = 0; tut = 6;
  wave = startWave - 1; nextWave();
  st = 'play';
}
function nextWave() {
  wave++; const boss = wave % 5 === 0; queue = [];
  if (boss) { queue.push('boss'); for (let i = 0; i < 2 + wave / 5; i++) queue.push('slime'); }
  else {
    let b = 4 + wave * 2.6; const avail = ['slime'];
    if (wave >= 2) avail.push('bat'); if (wave >= 3) avail.push('shooter'); if (wave >= 4) avail.push('brute');
    const cs = { slime: 1, bat: 2, shooter: 3, brute: 5 };
    while (b > 0) { const t = avail[Math.floor(Math.random() * avail.length)]; if (cs[t] > b && t !== 'slime') continue; queue.push(t); b -= cs[t]; }
  }
  spawnT = 1.5; banner = { t: 2.4, text: boss ? 'موجة الزعيم ' + wave : 'الموجة ' + wave, boss }; waveClear = 0;
}
const TY = {
  slime: { w: 46, h: 38, hp: 30, spd: 70, dmg: 8, coin: 3, kb: 1 },
  bat: { w: 44, h: 30, hp: 18, spd: 115, dmg: 7, coin: 4, kb: 1.3, fly: 1 },
  shooter: { w: 44, h: 64, hp: 42, spd: 75, dmg: 9, coin: 8, kb: .9 },
  brute: { w: 84, h: 100, hp: 130, spd: 42, dmg: 20, coin: 12, kb: .25 },
  boss: { w: 150, h: 130, hp: 650, spd: 0, dmg: 18, coin: 90, kb: 0 },
};
function spawn(t, x) {
  const d = TY[t], sc = 1 + .09 * (wave - 1) + (t === 'boss' ? .35 * (wave / 5 - 1) : 0);
  if (x == null) x = Math.random() < .5 ? camX - 60 : camX + W + 60;
  x = Math.max(-40, Math.min(WORLD + 40, x));
  enemies.push({ t, x, y: d.fly ? GY - 150 : GY, vx: 0, vy: 0, kx: 0, hp: d.hp * sc, max: d.hp * sc, w: d.w, h: d.h, f: -1, st: 'walk', tm: rnd(.5, 2), flash: 0, cd: 0, ph: Math.random() * 6, n: 0, dmg: d.dmg * (1 + .04 * (wave - 1)) });
}
function burst(x, y, col, n = 8, sp = 220) { for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(.3, 1) * sp; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, l: rnd(.25, .55), m: .55, c: col, r: rnd(2, 5) }); } }
function ftext(x, y, s, c = '#fff') { texts.push({ x, y, s, c, l: .8 }); }
function hurtP(d, kx) {
  if (P.inv > 0 || st !== 'play') return;
  P.hp -= d; P.inv = .9; P.kx = kx * 320; P.vy = Math.min(P.vy, -250); shake = .25; sfx.hurt(); ftext(P.x, P.y - 100, '-' + Math.round(d), '#ff6b6b'); burst(P.x, P.y - 40, '#ff6b6b', 8);
  if (P.hp <= 0) { P.hp = 0; die(); }
}
function die() {
  st = 'over'; if (wave > save.best) save.best = wave; persist(); sfx.lose();
}
function hitE(e, dmg, kx, stun) {
  e.hp -= dmg; e.flash = .1; e.kx += kx * 260 * TY[e.t].kb; if (stun) e.stun = stun;
  burst(e.x, e.y - e.h / 2, '#ffe36e', 6); ftext(e.x, e.y - e.h - 8, Math.round(dmg), '#ffe36e'); sfx.hit();
  if (e.hp <= 0) killE(e);
}
function killE(e) {
  e.dead = true; const d = TY[e.t]; sfx.die(); burst(e.x, e.y - e.h / 2, e.t === 'shooter' ? '#9fb3c8' : e.t === 'bat' ? '#b36bff' : e.t === 'brute' ? '#d9684e' : '#5be37a', 16, 300);
  const n = Math.ceil(d.coin * (1 + .05 * wave) / 3);
  for (let i = 0; i < n; i++) coinsE.push({ x: e.x + rnd(-15, 15), y: e.y - 30, vx: rnd(-120, 120), vy: rnd(-420, -200), v: 3, l: 12 });
  if (e.t === 'boss') { shake = .6; sfx.boom(); for (let i = 0; i < 12; i++) coinsE.push({ x: e.x + rnd(-40, 40), y: e.y - 60, vx: rnd(-200, 200), vy: rnd(-600, -250), v: 3, l: 14 }); }
  if (Math.random() < .13 || e.t === 'boss') coinsE.push({ x: e.x, y: e.y - 30, vx: rnd(-60, 60), vy: -350, heart: 1, l: 12 });
}

// ---------- update ----------
function readInput() {
  inp.l = btnDown(BTN.left) || keys.ArrowLeft || keys.KeyA; inp.r = btnDown(BTN.right) || keys.ArrowRight || keys.KeyD;
  inp.j = btnDown(BTN.jump) || keys.ArrowUp || keys.KeyW || keys.Space; inp.a = btnDown(BTN.atk) || keys.KeyJ || keys.KeyZ; inp.s = btnDown(BTN.spc) || keys.KeyK || keys.KeyX;
  if (BOT) {
    let n = null, nd = 1e9; for (const e of enemies) { const d = Math.abs(e.x - P.x); if (d < nd) { nd = d; n = e; } }
    inp.l = inp.r = inp.j = inp.a = inp.s = false;
    if (n) { if (nd > 70) { inp[n.x < P.x ? 'l' : 'r'] = true; } else inp.a = true; if (n.t === 'bat' && nd < 150) inp.j = Math.random() < .3; }
    const near = enemies.filter(e => Math.abs(e.x - P.x) < 220).length; if (near >= 3 || (n && n.t === 'boss' && nd < 200)) inp.s = true;
    if (Math.random() < .004) inp.j = true; if (P.hp < 60) P.hp += .08;
  }
}
function step(dt) {
  time += dt;
  if (shake > 0) shake -= dt; if (banner && banner.t > 0) banner.t -= dt; if (tut > 0) tut -= dt;
  readInput();
  const sp = 255 * (1 + .07 * save.up.spd);
  // player
  P.atkCd -= dt; P.spcCd -= dt; P.inv -= dt; P.atkT -= dt; P.comboT -= dt;
  let dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
  if (dir) { P.f = dir; P.walk += dt * 12; }
  P.kx *= Math.pow(.02, dt);
  P.x += (dir * sp * (P.atkT > 0 ? .55 : 1) + P.kx) * dt;
  P.x = Math.max(40, Math.min(WORLD - 60, P.x));
  P.vy += 1800 * dt; P.y += P.vy * dt;
  if (P.y >= GY) { if (P.air) { burst(P.x, GY, '#c9b79c', 4, 100); } P.y = GY; P.vy = 0; P.air = false; } else P.air = true;
  if (inp.j && !prev.j && !P.air) { P.vy = -690; P.air = true; sfx.jump(); }
  if (inp.a && P.atkCd <= 0) attack();
  if (inp.s && !prev.s && P.spcCd <= 0) special();
  prev.j = inp.j; prev.a = inp.a; prev.s = inp.s;
  // spawning
  if (queue.length) { spawnT -= dt; const cap = 5 + Math.floor(wave / 2); if (spawnT <= 0 && enemies.length < cap) { spawn(queue.shift()); spawnT = Math.max(.7, 1.8 - wave * .07); } }
  // enemies
  for (const e of enemies) {
    e.flash -= dt; e.cd -= dt; e.tm -= dt; e.stun = (e.stun || 0) - dt; const dx = P.x - e.x, ad = Math.abs(dx), d = TY[e.t];
    e.kx *= Math.pow(.015, dt); let mv = 0;
    if (e.stun > 0) mv = 0;
    else if (e.t === 'slime') {
      e.f = dx > 0 ? 1 : -1; mv = e.st === 'walk' ? d.spd * (.7 + .3 * Math.sin(time * 5 + e.ph)) : 0;
      if (e.tm <= 0 && e.st === 'walk' && ad < 260) { e.st = 'hop'; e.vy = -520; e.vx = dx > 0 ? 230 : -230; e.tm = 2.2; }
    } else if (e.t === 'bat') {
      e.f = dx > 0 ? 1 : -1;
      if (e.st === 'walk') { mv = e.f * d.spd * .8; e.y += (GY - 150 + Math.sin(time * 3 + e.ph) * 30 - e.y) * 3 * dt; if (e.tm <= 0 && ad < 330) { e.st = 'dive'; e.tm = 1.1; e.tx = P.x; e.ty = P.y - 35; } }
      else if (e.st === 'dive') { const a = Math.atan2(e.ty - (e.y - 15), e.tx - e.x); e.x += Math.cos(a) * 380 * dt; e.y += Math.sin(a) * 380 * dt; if (e.tm <= 0) { e.st = 'walk'; e.tm = rnd(1.5, 3); } }
    } else if (e.t === 'shooter') {
      e.f = dx > 0 ? 1 : -1;
      if (ad > 420) mv = e.f * d.spd; else if (ad < 250) mv = -e.f * d.spd;
      if (e.tm <= 0) { e.tm = rnd(1.8, 2.6); e.st = 'aim'; e.cd = .45; }
      if (e.st === 'aim' && e.cd <= 0) { projs.push({ x: e.x + e.f * 28, y: e.y - 40, vx: e.f * 330, r: 9, dmg: e.dmg }); sfx.shoot(); e.st = 'walk'; }
    } else if (e.t === 'brute') {
      e.f = dx > 0 ? 1 : -1;
      if (e.st === 'walk') { mv = e.f * d.spd; if (ad < 120 && e.tm <= 0) { e.st = 'wind'; e.cd = .8; } }
      else if (e.st === 'wind' && e.cd <= 0) {
        e.st = 'walk'; e.tm = 2; shake = .3; sfx.boom(); rings.push({ x: e.x + e.f * 60, y: GY, r: 10, mr: 130, l: .3, m: .3, c: '#ff8f5e' });
        if (Math.abs(P.x - (e.x + e.f * 60)) < 130 && P.y > GY - 60) hurtP(e.dmg, e.f);
      }
    } else if (e.t === 'boss') {
      e.f = dx > 0 ? 1 : -1;
      if (e.st === 'walk' && e.tm <= 0) { e.st = 'air'; e.vy = -900; e.vx = Math.max(-420, Math.min(420, dx / 1.0)); }
      if (e.st === 'air') {
        e.vy += 1800 * dt; e.y += e.vy * dt; e.x += e.vx * dt;
        if (e.y >= GY && e.vy > 0) {
          e.y = GY; e.st = 'walk'; e.tm = 1; e.vx = 0; e.n++; shake = .5; sfx.boom(); rings.push({ x: e.x, y: GY, r: 20, mr: 280, l: .45, m: .45, c: '#7dff9a' });
          if (Math.abs(P.x - e.x) < 280 && P.y > GY - 70) hurtP(e.dmg + 4, P.x > e.x ? 1 : -1);
          if (e.n % 2 === 0) { spawn('slime', e.x - 120); spawn('slime', e.x + 120); }
        }
      }
    }
    if (e.t === 'slime' && e.st === 'hop') { e.vy += 1800 * dt; e.y += e.vy * dt; e.x += e.vx * dt; if (e.y >= GY && e.vy > 0) { e.y = GY; e.st = 'walk'; e.vx = 0; } }
    if (e.t !== 'bat' || e.st !== 'dive') e.x += (mv + e.kx) * dt;
    e.x = Math.max(-80, Math.min(WORLD + 80, e.x));
    // contact damage
    if (e.t !== 'shooter' && !(e.t === 'brute' && e.st === 'wind') && Math.abs(P.x - e.x) < (e.w + P.w) / 2 - 6 && P.y > e.y - e.h + 4 && P.y - P.h < e.y - 4 && e.stun <= 0) hurtP(e.dmg * (e.t === 'brute' ? .5 : 1), P.x > e.x ? 1 : -1);
  }
  enemies = enemies.filter(e => !e.dead);
  for (const p of projs) { p.x += p.vx * dt; p.l = (p.l || 0) + dt; if (Math.abs(p.x - P.x) < p.r + P.w / 2 && p.y > P.y - P.h && p.y < P.y) { hurtP(p.dmg, p.vx > 0 ? 1 : -1); p.dead = true; } if (p.l > 3) p.dead = true; }
  projs = projs.filter(p => !p.dead);
  for (const c of coinsE) {
    c.l -= dt; c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= Math.pow(.2, dt);
    if (c.y > GY - 8) { c.y = GY - 8; c.vy *= -.35; c.vx *= .6; }
    const d = Math.hypot(P.x - c.x, (P.y - 35) - c.y); if (d < 140) { c.x += (P.x - c.x) * 6 * dt; c.y += ((P.y - 35) - c.y) * 6 * dt; }
    if (d < 34) { c.dead = true; if (c.heart) { P.hp = Math.min(maxHP(), P.hp + 18); ftext(P.x, P.y - 100, '+18', '#7dff9a'); } else { save.coins += c.v; runCoins += c.v; } sfx.coin(); }
    if (c.l <= 0) c.dead = true;
  }
  coinsE = coinsE.filter(c => !c.dead);
  for (const r of rings) { r.l -= dt; r.r = r.mr * (1 - r.l / r.m); }
  rings = rings.filter(r => r.l > 0);
  for (const p of parts) { p.l -= dt; p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } parts = parts.filter(p => p.l > 0);
  for (const t of texts) { t.l -= dt; t.y -= 40 * dt; } texts = texts.filter(t => t.l > 0);
  const tx = Math.max(0, Math.min(WORLD - W, P.x - W / 2)); camX += (tx - camX) * Math.min(1, 6 * dt);
  // wave end
  if (!queue.length && !enemies.length && st === 'play') { waveClear += dt; if (waveClear > 1.2) { const b = 10 + wave * 5; save.coins += b; runCoins += b; if (wave > save.best) save.best = wave; P.hp = Math.min(maxHP(), P.hp + maxHP() * .3); persist(); sfx.win(); shopFrom = 'wave'; st = 'shop'; waveBonus = b; } }
}
let waveBonus = 0;
function attack() {
  P.atkCd = .34 / (1 + .09 * save.up.rate); P.atkT = .2; sfx.swing();
  P.combo = P.comboT > 0 ? (P.combo % 3) + 1 : 1; P.comboT = .6; const big = P.combo === 3;
  const dmg = (15 + 4.5 * save.up.dmg) * (big ? 1.8 : 1), reach = big ? 120 : 95;
  for (const e of enemies) {
    const dx = (e.x - P.x) * P.f;
    if (dx > -25 - e.w / 2 && dx < reach + e.w / 2 && e.y > P.y - P.h - 10 && e.y - e.h < P.y + 10) hitE(e, dmg * rnd(.9, 1.1), P.f * (big ? 2 : 1), big ? .5 : .15);
  }
}
function special() {
  P.spcCd = 7; sfx.special(); shake = .35; rings.push({ x: P.x, y: P.y - 20, r: 10, mr: 240 + 15 * save.up.spc, l: .45, m: .45, c: '#6bd6ff' });
  const dmg = 45 + 14 * save.up.spc;
  for (const e of enemies) if (Math.hypot(e.x - P.x, (e.y - e.h / 2) - (P.y - 40)) < 250 + 15 * save.up.spc) hitE(e, dmg, e.x > P.x ? 2 : -2, .9);
  projs = projs.filter(p => Math.abs(p.x - P.x) > 250);
}

// ---------- drawing ----------
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function circ(x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); }
function txt(s, x, y, size, col = '#fff', al = 'center', stroke) {
  g.font = 'bold ' + size + 'px "Noto Sans Arabic","Noto Naskh Arabic",Roboto,sans-serif'; g.textAlign = al; g.textBaseline = 'middle'; g.direction = 'rtl';
  if (stroke) { g.lineWidth = 5; g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = col; g.fillText(s, x, y);
}
const clouds = Array.from({ length: 7 }, (_, i) => ({ x: i * 260, y: rnd(40, 170), s: rnd(.7, 1.3) }));
function bg() {
  const sk = g.createLinearGradient(0, 0, 0, GY); sk.addColorStop(0, '#2a2f7a'); sk.addColorStop(.55, '#6a4bb0'); sk.addColorStop(1, '#ffb27a');
  g.fillStyle = sk; g.fillRect(0, 0, W, H);
  circ(700 - camX * .05, 150, 62, 'rgba(255,240,190,.95)'); circ(700 - camX * .05, 150, 90, 'rgba(255,240,190,.18)');
  g.fillStyle = 'rgba(255,255,255,.7)';
  for (const c of clouds) { const x = ((c.x - camX * .15 + time * 8) % (W + 300) + W + 300) % (W + 300) - 150; g.beginPath(); g.ellipse(x, c.y, 60 * c.s, 18 * c.s, 0, 0, 6.3); g.ellipse(x + 30 * c.s, c.y - 12 * c.s, 36 * c.s, 16 * c.s, 0, 0, 6.3); g.fill(); }
  const layer = (f, col, hgt, off) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, GY); for (let x = 0; x <= W; x += 20) g.lineTo(x, GY - hgt - Math.sin((x + camX * f) * .006 + off) * hgt * .5 - Math.sin((x + camX * f) * .017) * hgt * .15); g.lineTo(W, GY); g.fill(); };
  layer(.25, '#4a3a8c', 150, 1); layer(.5, '#34296e', 90, 3);
  // trees
  for (let i = 0; i < 9; i++) { const x = ((i * 190 - camX * .8) % (W + 200) + W + 200) % (W + 200) - 100; g.fillStyle = '#241a52'; g.fillRect(x - 5, GY - 70, 10, 70); circ(x, GY - 85, 34, '#2a2060'); circ(x - 20, GY - 66, 24, '#2a2060'); circ(x + 20, GY - 66, 24, '#2a2060'); }
  g.fillStyle = '#3d9b5b'; g.fillRect(0, GY, W, 14); g.fillStyle = '#5ac47a'; g.fillRect(0, GY, W, 5);
  g.fillStyle = '#6b4a35'; g.fillRect(0, GY + 14, W, H - GY); g.fillStyle = '#5a3d2b';
  for (let x = -((camX * 1) % 80); x < W; x += 80) { g.fillRect(x, GY + 40, 50, 6); g.fillRect(x + 30, GY + 70, 40, 6); }
}
function drawHero() {
  const p = P, f = p.f; g.save(); g.translate(p.x - camX, p.y);
  if (p.inv > 0 && Math.floor(time * 20) % 2) g.globalAlpha = .45;
  g.scale(f, 1);
  const w = p.walk, air = p.air, sw = air ? 0 : Math.sin(w) * 9, bob = air ? 0 : Math.abs(Math.sin(w)) * 3;
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, 0, 24, 6, 0, 0, 6.3); g.fill();
  // tail
  g.strokeStyle = '#ff9a3c'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(-14, -30 - bob); g.quadraticCurveTo(-42, -30 + Math.sin(time * 6) * 10, -38, -58); g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(-38, -58); g.lineTo(-37, -62); g.stroke();
  // legs
  g.strokeStyle = '#2b3b8f'; g.lineWidth = 11; g.beginPath(); g.moveTo(-8, -26 - bob); g.lineTo(-8 + sw, -4); g.moveTo(8, -26 - bob); g.lineTo(8 - sw, -4); g.stroke();
  circ(-8 + sw, -3, 7, '#fff'); circ(8 - sw, -3, 7, '#fff');
  // body
  rr(-17, -60 - bob, 34, 40, 12); g.fillStyle = '#3f6bff'; g.fill(); rr(-17, -36 - bob, 34, 8, 2); g.fillStyle = '#ffd23c'; g.fill();
  // back arm
  g.strokeStyle = '#ff9a3c'; g.lineWidth = 9; g.beginPath(); g.moveTo(-8, -52 - bob); g.lineTo(-16, -36 - bob + sw * .4); g.stroke(); circ(-16, -34 - bob + sw * .4, 7, '#fff');
  // head
  const hy = -76 - bob; circ(0, hy, 24, '#ff9a3c');
  g.fillStyle = '#ff9a3c'; g.beginPath(); g.moveTo(-22, hy - 8); g.lineTo(-18, hy - 34); g.lineTo(-4, hy - 20); g.fill(); g.beginPath(); g.moveTo(22, hy - 8); g.lineTo(18, hy - 34); g.lineTo(4, hy - 20); g.fill();
  g.fillStyle = '#ffd1a1'; g.beginPath(); g.ellipse(6, hy + 6, 14, 11, 0, 0, 6.3); g.fill();
  // scarf
  g.fillStyle = '#e8384f'; g.fillRect(-20, hy + 16, 40, 8); g.beginPath(); g.moveTo(-18, hy + 18); g.quadraticCurveTo(-40, hy + 24 + Math.sin(time * 9) * 6, -52, hy + 14 + Math.sin(time * 9 + 1) * 8); g.lineTo(-50, hy + 26); g.quadraticCurveTo(-36, hy + 30, -14, hy + 24); g.fill();
  // eyes
  circ(2, hy - 2, 7, '#fff'); circ(16, hy - 2, 7, '#fff'); circ(4, hy - 1, 3.5, '#1a1a2e'); circ(18, hy - 1, 3.5, '#1a1a2e'); circ(11, hy + 6, 2.5, '#5a2a1a');
  g.strokeStyle = '#1a1a2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(-3, hy - 10); g.lineTo(8, hy - 7); g.moveTo(22, hy - 10); g.lineTo(13, hy - 7); g.stroke();
  // front arm / attack
  if (p.atkT > 0) {
    const k = 1 - p.atkT / .2, big = p.combo === 3, len = (big ? 70 : 52) * Math.sin(Math.min(1, k * 1.6) * 3.14 * .8 + .4);
    g.strokeStyle = '#ff9a3c'; g.lineWidth = 10; g.beginPath(); g.moveTo(8, -50 - bob); g.lineTo(14 + len, -46 - bob - (big ? 8 : 0)); g.stroke(); circ(16 + len, -46 - bob - (big ? 8 : 0), 9, '#fff');
    g.strokeStyle = 'rgba(255,255,255,' + (.9 - k * .8) + ')'; g.lineWidth = big ? 12 : 8; g.beginPath(); g.arc(10, -50, 60 + len * .5, -1.0 + k * .3, .9 - k * .3); g.stroke();
    if (big) { g.strokeStyle = 'rgba(255,220,80,' + (.8 - k * .7) + ')'; g.lineWidth = 6; g.beginPath(); g.arc(10, -50, 80 + len * .5, -.9, .8); g.stroke(); }
  } else { g.strokeStyle = '#ff9a3c'; g.lineWidth = 9; g.beginPath(); g.moveTo(8, -52 - bob); g.lineTo(18, -38 - bob - sw * .4); g.stroke(); circ(18, -36 - bob - sw * .4, 7.5, '#fff'); }
  g.restore();
}
function eye(x, y, r, look) { circ(x, y, r, '#fff'); circ(x + look * r * .3, y + 1, r * .5, '#111'); }
function drawEnemy(e) {
  g.save(); g.translate(e.x - camX, e.y); const fl = e.flash > 0;
  g.fillStyle = 'rgba(0,0,0,.22)'; if (e.t !== 'bat') { g.beginPath(); g.ellipse(0, 0, e.w * .5, 6, 0, 0, 6.3); g.fill(); }
  g.scale(e.f, 1); const bc = (c) => fl ? '#fff' : c;
  if (e.t === 'slime' || e.t === 'boss') {
    const big = e.t === 'boss', s = big ? 1 : 1, sq = 1 + Math.sin(time * 6 + e.ph) * .06; g.scale(1, e.st === 'hop' || e.st === 'air' ? 1.12 : sq);
    g.fillStyle = bc(big ? '#3bbf5f' : '#5be37a'); g.beginPath(); g.moveTo(-e.w / 2, 0); g.bezierCurveTo(-e.w / 2, -e.h * 1.35, e.w / 2, -e.h * 1.35, e.w / 2, 0); g.closePath(); g.fill();
    g.fillStyle = fl ? '#fff' : 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-e.w * .18, -e.h * .72, e.w * .1, e.h * .12, -.6, 0, 6.3); g.fill();
    eye(e.w * .08, -e.h * .5, e.w * .1, 1); eye(e.w * .3, -e.h * .5, e.w * .1, 1);
    g.strokeStyle = '#17572b'; g.lineWidth = big ? 5 : 3; g.beginPath(); g.moveTo(e.w * .02, -e.h * .72); g.lineTo(e.w * .18, -e.h * .62); g.moveTo(e.w * .38, -e.h * .72); g.lineTo(e.w * .24, -e.h * .62); g.stroke();
    if (big) { g.fillStyle = '#ffd23c'; g.beginPath(); const cy = -e.h * 1.05; g.moveTo(-30, cy); g.lineTo(-34, cy - 34); g.lineTo(-16, cy - 16); g.lineTo(0, cy - 40); g.lineTo(16, cy - 16); g.lineTo(34, cy - 34); g.lineTo(30, cy); g.closePath(); g.fill(); }
  } else if (e.t === 'bat') {
    const fw = Math.sin(time * 18 + e.ph) * 16; g.translate(0, -e.h / 2);
    g.fillStyle = bc('#7a3fc9'); g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-34, -30 - fw, -46, 4 - fw); g.quadraticCurveTo(-30, 0, -22, 10); g.quadraticCurveTo(-12, 4, -6, 10); g.fill();
    g.beginPath(); g.moveTo(6, -4); g.quadraticCurveTo(34, -30 - fw, 46, 4 - fw); g.quadraticCurveTo(30, 0, 22, 10); g.quadraticCurveTo(12, 4, 6, 10); g.fill();
    circ(0, 0, 16, bc('#b36bff')); g.fillStyle = bc('#b36bff'); g.beginPath(); g.moveTo(-12, -8); g.lineTo(-10, -22); g.lineTo(-3, -12); g.fill(); g.beginPath(); g.moveTo(12, -8); g.lineTo(10, -22); g.lineTo(3, -12); g.fill();
    eye(4, -2, 5, 1); eye(-5, -2, 5, 1); g.fillStyle = '#fff'; g.fillRect(-1, 6, 2, 4); g.fillRect(4, 6, 2, 4);
  } else if (e.t === 'shooter') {
    g.fillStyle = bc('#8a9bb0'); rr(-18, -50, 36, 38, 8); g.fill(); g.fillStyle = bc('#5d6d82'); rr(-22, -64, 44, 28, 8); g.fill();
    g.fillStyle = '#111c2c'; rr(-15, -58, 30, 15, 5); g.fill(); circ(-5, -50, 4, e.st === 'aim' ? '#ff4040' : '#5bffa0'); circ(7, -50, 4, e.st === 'aim' ? '#ff4040' : '#5bffa0');
    g.strokeStyle = '#4b5a6e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -64); g.lineTo(0, -74); g.stroke(); circ(0, -76, 4, '#ff4040');
    g.fillStyle = bc('#4b5a6e'); rr(12, -42 + (e.st === 'aim' ? -3 : 0), 26, 12, 4); g.fill(); g.fillStyle = bc('#8a9bb0'); g.fillRect(-14, -14, 10, 14); g.fillRect(4, -14, 10, 14);
  } else if (e.t === 'brute') {
    const wind = e.st === 'wind', up = wind ? -Math.min(1, (.8 - e.cd) / .6) * 36 : 0;
    g.fillStyle = bc('#b8523c'); rr(-34, -92, 68, 66, 18); g.fill(); rr(-30, -34, 20, 34, 6); g.fill(); rr(10, -34, 20, 34, 6); g.fill();
    g.fillStyle = bc('#8e3e2d'); rr(-24, -112, 48, 36, 12); g.fill();
    g.fillStyle = '#ffe36e'; eye(0, -96, 6, 1); eye(14, -96, 6, 1); g.strokeStyle = '#2a0f0a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-6, -106); g.lineTo(8, -100); g.moveTo(22, -106); g.lineTo(14, -100); g.stroke();
    g.fillStyle = '#6a2c20'; g.fillRect(-10, -80, 24, 5);
    g.fillStyle = bc('#b8523c'); circ(34, -66 + up, 18, bc('#d9684e')); circ(-34, -60, 16, bc('#d9684e'));
    if (wind) { g.fillStyle = 'rgba(255,80,60,' + (.3 + .3 * Math.sin(time * 30)) + ')'; g.fillRect(-60, -120, 120, 120); }
  }
  g.restore();
  if (e.t !== 'boss' && e.hp < e.max) { const x = e.x - camX - 22, y = e.y - e.h - 16; g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y, 44, 5); g.fillStyle = '#ff5b5b'; g.fillRect(x, y, 44 * Math.max(0, e.hp / e.max), 5); }
}
function ellipseRing(r) { g.strokeStyle = r.c; g.globalAlpha = Math.max(0, r.l / r.m); g.lineWidth = 8; g.beginPath(); g.ellipse(r.x - camX, r.y, r.r, r.r * .45, 0, 0, 6.3); g.stroke(); g.globalAlpha = 1; }
function drawWorld() {
  let sx = 0, sy = 0; if (shake > 0) { sx = rnd(-1, 1) * shake * 14; sy = rnd(-1, 1) * shake * 10; }
  g.save(); g.translate(sx, sy); bg();
  for (const r of rings) ellipseRing(r);
  const list = [...enemies.map(e => ({ y: e.y, f: () => drawEnemy(e) })), { y: P.y, f: drawHero }].sort((a, b) => a.y - b.y); for (const o of list) o.f();
  for (const p of projs) { circ(p.x - camX, p.y, p.r + 4, 'rgba(255,80,80,.3)'); circ(p.x - camX, p.y, p.r, '#ff4b4b'); circ(p.x - camX, p.y, p.r * .45, '#ffd2d2'); }
  for (const c of coinsE) { if (c.heart) { txt('❤', c.x - camX, c.y, 24, '#ff4b6e'); } else { circ(c.x - camX, c.y, 8, '#ffcc22'); circ(c.x - camX, c.y, 5, '#ffe680'); } }
  for (const p of parts) { g.globalAlpha = Math.max(0, p.l / p.m); circ(p.x - camX, p.y, p.r, p.c); } g.globalAlpha = 1;
  for (const t of texts) { g.globalAlpha = Math.min(1, t.l * 2); txt(t.s, t.x - camX, t.y, 22, t.c, 'center', '#000'); } g.globalAlpha = 1;
  g.restore();
}
function drawBtn(b, label, col, active, cdFrac) {
  g.globalAlpha = .75; circ(b.x, b.y, b.r, active ? 'rgba(255,255,255,.35)' : 'rgba(10,15,40,.55)'); g.strokeStyle = col; g.lineWidth = 5; g.beginPath(); g.arc(b.x, b.y, b.r - 2, 0, 6.3); g.stroke();
  if (cdFrac > 0) { g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.moveTo(b.x, b.y); g.arc(b.x, b.y, b.r - 3, -1.57, -1.57 + 6.283 * cdFrac); g.fill(); }
  g.globalAlpha = 1; txt(label, b.x, b.y + 2, b.r * .75, '#fff');
}
function hud() {
  // hp
  rr(18, 16, 250, 26, 13); g.fillStyle = 'rgba(0,0,0,.5)'; g.fill();
  const f = Math.max(0, P.hp / maxHP()); rr(21, 19, 244 * f, 20, 10); g.fillStyle = f > .35 ? '#5be37a' : '#ff5b5b'; g.fill();
  txt('❤ ' + Math.ceil(P.hp) + '/' + maxHP(), 143, 30, 16, '#fff', 'center', 'rgba(0,0,0,.6)');
  txt('الموجة ' + wave, 18, 66, 22, '#fff', 'left', '#000');
  txt('🪙 ' + save.coins, 18, 96, 22, '#ffd23c', 'left', '#000');
  const left = queue.length + enemies.length; txt('الأعداء: ' + left, W / 2, 28, 20, '#fff', 'center', '#000');
  const boss = enemies.find(e => e.t === 'boss'); if (boss) { rr(W / 2 - 200, 48, 400, 16, 8); g.fillStyle = 'rgba(0,0,0,.55)'; g.fill(); rr(W / 2 - 198, 50, 396 * Math.max(0, boss.hp / boss.max), 12, 6); g.fillStyle = '#7dff9a'; g.fill(); txt('الملك الهلامي', W / 2, 76, 16, '#fff', 'center', '#000'); }
  circ(W - 45, 42, 26, 'rgba(10,15,40,.6)'); g.fillStyle = '#fff'; g.fillRect(W - 54, 31, 7, 22); g.fillRect(W - 41, 31, 7, 22);
  drawBtn(BTN.left, '◀', '#6bd6ff', btnDown(BTN.left)); drawBtn(BTN.right, '▶', '#6bd6ff', btnDown(BTN.right));
  drawBtn(BTN.jump, '▲', '#7dff9a', btnDown(BTN.jump)); drawBtn(BTN.atk, '👊', '#ffd23c', btnDown(BTN.atk));
  drawBtn(BTN.spc, '💥', '#c07dff', btnDown(BTN.spc), Math.max(0, P.spcCd / 7));
  if (st === 'play' && banner && banner.t > 0) { g.globalAlpha = Math.min(1, banner.t); txt(banner.text, W / 2, 170, 56, banner.boss ? '#ff6b6b' : '#ffd23c', 'center', '#000'); g.globalAlpha = 1; }
  if (st === 'play' && tut > 0 && wave === 1) txt('◀ ▶ تحرّك   |   ▲ اقفز   |   👊 اضرب (٣ ضربات = ضربة قوية)   |   💥 قدرة خاصة', W / 2, 230, 20, '#fff', 'center', '#000');
}
function button(x, y, w, h, label, fn, col = '#ffd23c', tc = '#2a1a00') {
  rr(x, y + 5, w, h, 16); g.fillStyle = 'rgba(0,0,0,.35)'; g.fill(); rr(x, y, w, h, 16); g.fillStyle = col; g.fill();
  txt(label, x + w / 2, y + h / 2, Math.min(28, h * .5), tc); ui.push({ x, y, w, h, fn });
}
function panel(x, y, w, h) { rr(x, y, w, h, 20); g.fillStyle = 'rgba(12,16,45,.88)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2; g.stroke(); }
function drawHeroPreview(x, y, s) { const old = { x: P.x, y: P.y, f: P.f, atkT: P.atkT, inv: P.inv, air: P.air }, ocx = camX; camX = 0; P.x = x; P.y = y; P.f = 1; P.atkT = 0; P.inv = 0; P.air = false; g.save(); g.translate(x, y); g.scale(s, s); g.translate(-x, -y); drawHero(); g.restore(); Object.assign(P, old); camX = ocx; }
function shop() {
  g.fillStyle = 'rgba(8,10,30,.8)'; g.fillRect(0, 0, W, H);
  txt(shopFrom === 'wave' ? 'اكتملت الموجة ' + wave + ' ✔' : 'متجر التطويرات', W / 2, 44, 38, '#ffd23c', 'center', '#000');
  if (shopFrom === 'wave') txt('مكافأة +' + waveBonus + ' 🪙   (تمت استعادة جزء من الصحة)', W / 2, 84, 20, '#bfe9ff');
  txt('🪙 ' + save.coins, W / 2, 118, 30, '#ffd23c', 'center', '#000');
  UPS.forEach((u, i) => {
    const w = 168, x = 28 + i * (w + 14), y = 150, lv = save.up[u.k], c = cost(lv), can = lv < MAXUP && save.coins >= c;
    panel(x, y, w, 250); txt(u.ic, x + w / 2, y + 40, 40); txt(u.n, x + w / 2, y + 86, 21);
    for (let k = 0; k < MAXUP; k++) { rr(x + 14 + k * 18.5, y + 112, 15, 12, 4); g.fillStyle = k < lv ? '#5be37a' : 'rgba(255,255,255,.18)'; g.fill(); }
    txt('المستوى ' + lv + '/' + MAXUP, x + w / 2, y + 146, 16, '#cfd6ff');
    button(x + 14, y + 172, w - 28, 54, lv >= MAXUP ? 'أقصى' : '🪙 ' + c, () => { if (can) { save.coins -= c; save.up[u.k]++; if (u.k === 'hp' && P) P.hp += 20; persist(); sfx.buy(); } }, can ? '#5be37a' : '#4a4f73', can ? '#06280f' : '#9aa0c8');
  });
  if (shopFrom === 'wave') button(W / 2 - 130, 440, 260, 70, 'الموجة التالية ▶', () => { nextWave(); st = 'play'; }); else button(W / 2 - 110, 440, 220, 64, 'رجوع', () => { st = 'menu'; }, '#8fa0ff', '#0a0f40');
}
function menu() {
  bg(); g.fillStyle = 'rgba(8,10,30,.45)'; g.fillRect(0, 0, W, H);
  drawHeroPreview(W / 2 + 270, 390, 2.6); camX = 0;
  txt('أبطال الحلبة', 300, 105, 76, '#ffd23c', 'center', '#3b1d00'); txt('قاتل الموجات واجمع العملات وطوّر بطلك', 300, 170, 24, '#fff', 'center', '#000');
  button(150, 215, 300, 76, 'ابدأ اللعب ▶', () => newRun(hv('wave') || 1));
  button(150, 308, 300, 62, '🛒 المتجر', () => { shopFrom = 'menu'; st = 'shop'; if (!P) P = { hp: 0, x: 0, y: GY }; }, '#8fa0ff', '#0a0f40');
  button(150, 386, 300, 56, save.mute ? '🔇 الصوت: مغلق' : '🔊 الصوت: مفتوح', () => { save.mute = !save.mute; persist(); }, '#ff9a9a', '#3a0a0a');
  txt('أفضل موجة: ' + save.best + '     🪙 ' + save.coins, 300, 478, 22, '#fff', 'center', '#000');
  txt('بدون إنترنت • بدون إعلانات • مناسبة للأطفال', 300, 512, 16, '#cfd6ff');
}
function pause() {
  g.fillStyle = 'rgba(8,10,30,.7)'; g.fillRect(0, 0, W, H); txt('إيقاف مؤقت', W / 2, 150, 54, '#ffd23c', 'center', '#000');
  button(W / 2 - 150, 210, 300, 70, 'استمرار ▶', () => { st = 'play'; }); button(W / 2 - 150, 300, 300, 60, 'القائمة', () => { st = 'menu'; persist(); }, '#8fa0ff', '#0a0f40');
}
function over() {
  g.fillStyle = 'rgba(30,5,15,.78)'; g.fillRect(0, 0, W, H); txt('انتهت اللعبة', W / 2, 120, 62, '#ff6b6b', 'center', '#000');
  txt('وصلت إلى الموجة ' + wave, W / 2, 200, 34, '#fff'); txt('أفضل موجة: ' + save.best + '    عملات هذه الجولة: ' + runCoins + ' 🪙', W / 2, 250, 22, '#ffd23c');
  button(W / 2 - 150, 300, 300, 66, 'العب مرة أخرى', () => newRun(1)); button(W / 2 - 150, 384, 300, 58, '🛒 المتجر (طوّر بطلك)', () => { shopFrom = 'menu'; st = 'shop'; }, '#5be37a', '#06280f'); button(W / 2 - 150, 456, 300, 50, 'القائمة', () => { st = 'menu'; }, '#8fa0ff', '#0a0f40');
}
function render() {
  ui = []; g.clearRect(0, 0, W, H);
  if (st === 'menu') menu();
  else if (st === 'shop' && shopFrom === 'menu') { bg(); shop(); }
  else { drawWorld(); if (st === 'play') hud(); else { if (st !== 'shop') hud(); if (st === 'shop') shop(); else if (st === 'pause') pause(); else if (st === 'over') over(); } }
}
// ---------- loop ----------
let last = 0, acc = 0;
function loop(t) {
  const d = Math.min(.1, (t - last) / 1000 || 0); last = t; acc += d;
  while (acc >= 1 / 60) { if (st === 'play') step(1 / 60); else time += 1 / 60; acc -= 1 / 60; }
  render(); requestAnimationFrame(loop);
}
// debug / demo hooks
newRun(hv('wave') || 1); st = 'menu';
if (hv('wave') != null || BOT || H0.includes('play')) { st = 'play'; }
if (H0.includes('shop')) { shopFrom = 'wave'; st = 'shop'; waveBonus = 25; }
const ff = hv('ff'); if (ff) for (let i = 0; i < ff && st === 'play'; i++) step(1 / 60);
if (H0.includes('over') && P) { die(); }
requestAnimationFrame(loop);
})();
