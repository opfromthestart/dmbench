// Headless play-tester. Runs the real script out of ../index.html with a stub canvas.
//   node sim.js run [bot] [from] [to]    play sections from..to (0-15); bot = pro | human | still
//   node sim.js oracle [from] [to]       a player that replays the true future before every move: proves a way through exists
//   node sim.js spots                    stand still on a grid in every section and count hits (safe-spot search)
//   node sim.js same                     play the whole game twice and compare every tick (determinism)
const fs = require('fs'), path = require('path');
function load() {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
  const nop = () => {}, g2d = new Proxy({}, { get: (t, k) => k in t ? t[k] : nop, set: (t, k, v) => (t[k] = v, true) });
  const el = { getContext: () => g2d, width: 480, height: 640 };
  const win = { addEventListener: nop };
  const f = new Function('window', 'document', 'Image', 'requestAnimationFrame', 'localStorage', 'performance', 'NODE', code + '\n;return (' + inside.toString() + ')();');
  return f(win, { getElementById: () => el, createElement: () => el, addEventListener: nop }, function () { this.complete = false; }, nop, undefined, { now: () => 0 }, true);
}
// everything below runs inside the game's own scope
function inside() {
  const log = { hits: [] };
  const real = hurtPlayer;
  hurtPlayer = function () {
    const p = player; if (p.invuln > 0 || scene !== 'play' || wipe) return false;
    const b = bullets.find(b => !b.gone && !b.delay && !b.fade && hitsPlayer(b)), e = entities.find(e => !e.gone && (e.hz ? e.hits && e.hits(p) : e.body !== 0 && hypot(p.x - e.x, p.y - e.y) < (e.body || e.r * .6) + p.r));
    log.hits.push({ s: section, t: section < 10 ? W.t : boss.timer, by: b ? b.spr : e ? e.kind : 'boss', x: p.x | 0, y: p.y | 0 });
    p.lives = 9; const r = real(); return r;
  };
  const seen = new Map(); let hist = [], seed = 1;
  const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - .5; };
  function sense() { // position, velocity and turn rate as an onlooker would see them
    const out = [];
    for (const b of bullets) {
      if (b.gone || b.fade) continue;
      const o = seen.get(b), vx = o ? b.x - o.x : b.vx, vy = o ? b.y - o.y : b.vy;
      let w = 0; if (o && o.s > .3 && hypot(vx, vy) > .3) { w = atan2(vy, vx) - atan2(o.vy, o.vx); if (w > PI) w -= TAU; if (w < -PI) w += TAU; if (abs(w) > .12) w = 0; }
      seen.set(b, { x: b.x, y: b.y, vx, vy, s: hypot(vx, vy) });
      if (b.y > -30) out.push({ x: b.x, y: b.y, vx, vy, w, ax: 0, r: b.r + (b.half ? b.half * .75 : 0), d: b.delay || 0 });
    }
    for (const e of entities) if (!e.hz && e.body !== 0 && !e.gone) { const o = seen.get(e) || e; out.push({ x: e.x, y: e.y, vx: e.x - (o.px ?? e.x), vy: e.y - (o.py ?? e.y), w: 0, r: (e.body || e.r * .6) + 3, d: 0 }); seen.set(e, { px: e.x, py: e.y }); }
    if (boss.active) out.push({ x: boss.x, y: boss.y, vx: 0, vy: 0, w: 0, r: 22, d: 0 });
    return out;
  }
  function zones() { // things that are announced by a telegraph: [t0, t1, test]
    const z = [];
    for (const f of fx) if (f.k === 'lane') { const at = BAR - f.t; z.push([at + 2, at + 20, (x, y) => abs(x - f.x) <= 50]); }
    for (const e of entities) {
      if (e.kind === 'strike') z.push([4 - e.t, 18 - e.t, (x, y) => abs(x - e.x) <= 50]);
      if (e.kind === 'rollerF') { const hold = max(0, e.fnTele || 0); z.push([0, 90, (x, y, dt) => { const yy = e.y + e.v * max(0, dt - 0); return abs(x - e.x) < 80 && (yy > -300) && y > yy - 90 && (e.y < -100 ? dt > 10 : y < yy + 100); }]); }
      if (e.kind === 'rollerS') z.push([0, 90, (x, y, dt) => abs(y - e.y) < 54 && (e.dir > 0 ? x > e.x - 100 - 0 : x < e.x + 100)]);
    }
    return z;
  }
  const DIRS = [[0, 0]]; for (let i = 0; i < 8; i++) DIRS.push([Math.round(cos(i * PI / 4)), Math.round(sin(i * PI / 4))]);
  let plan = null;
  function think(prof) {
    const lag = prof.lag, H = prof.steps, st = prof.step;
    hist.push(sense()); if (hist.length > lag + 1) hist.shift();
    if (currentTick % st) return;
    const old = hist[0], back = hist.length - 1, mg = prof.margin, zn = zones();
    // predicted bullet positions per step
    const at = [];
    for (let k = 1; k <= H; k++) at.push([]);
    for (const b of old) {
      let x = b.x, y = b.y, vx = b.vx, vy = b.vy; const c = cos(b.w), s = sin(b.w);
      for (let i = 0; i < back; i++) { x += vx; y += vy; [vx, vy] = [vx * c - vy * s, vx * s + vy * c]; }
      const jx = prof.jit ? noise() * prof.jit : 0, jy = prof.jit ? noise() * prof.jit : 0; x += jx; y += jy;
      for (let k = 0; k < H; k++) for (let i = 0; i < st; i++) { x += vx; y += vy; [vx, vy] = [vx * c - vy * s, vx * s + vy * c]; if ((i & 1) && k * st + i >= b.d - back - 2 && y > -20 && y < 660) at[k].push(x, y, b.r + 3 + mg, i); }
    }
    // where we would like to be
    let gx = 240, gy = prof.home || 540;
    const tgt = entities.filter(e => !e.hz && !e.leave && e.y > 0 && e.y < player.y - 60).sort((a, b) => (a.hp / a.max) - (b.hp / b.max) || abs(a.x - player.x) - abs(b.x - player.x))[0];
    if (boss.active) gx = boss.x; else if (tgt) gx = tgt.x;
    if (section === 6) { gx = corridorAt(W.t, player.y); }
    if (section === 13 && boss.ready) { gx = clamp(boss.x, 150, 330); gy = 500; }
    const wall = entities.filter(e => e.kind === 'wall' && e.y < player.y + 14).sort((a, b) => b.y - a.y)[0]; let gw = .02;
    if (wall) { gx = DOORS[wall.def.r]; gw = .12; }
    if (section === 6) gw = .1;
    let beam = [{ x: player.x, y: player.y, c: 0, first: null, dead: false }];
    for (let k = 0; k < H; k++) {
      const next = [], grid = new Set(), near = at[k];
      for (const n of beam) for (const [dx, dy] of DIRS) for (const sp of dx || dy ? [4.5, 2] : [0]) {
        const m = dx && dy ? .7071 : 1, x = clamp(n.x + dx * sp * m * st, 12, 468), y = clamp(n.y + dy * sp * m * st, 30, 622);
        const key = (x >> 2) + ',' + (y >> 2); if (grid.has(key)) continue; 
        let c = n.c;
        for (let j = 0; j < near.length; j += 4) { const u = (near[j + 3] + 1) / st, px = n.x + (x - n.x) * u, py = n.y + (y - n.y) * u, ex = near[j] - px, ey = near[j + 1] - py, rr = near[j + 2], d2 = ex * ex + ey * ey; if (d2 < rr * rr) c += 1000 / (k + 1); else if (d2 < (rr + 7) * (rr + 7)) c += 1.2 / (k + 1); }
        for (const [a, b, f] of zn) { const t0 = k * st, t1 = t0 + st; if (t1 >= a && t0 <= b && f(x, y, t1)) c += 1200 / (k + 1); }
        c += (abs(x - gx) * gw + abs(y - gy) * .012) * .2 + (sp === 4.5 ? .02 : 0); if (y < 330) c += (330 - y) * .01;
        grid.add(key); next.push({ x, y, c, first: n.first || [dx, dy, sp === 2] });
      }
      next.sort((a, b) => a.c - b.c); beam = next.slice(0, prof.width);
    }
    plan = beam[0].first;
  }
  const PROF = { pro: { lag: 0, step: 3, steps: 13, width: 46, margin: 1.2 }, human: { lag: 15, step: 7, steps: 5, width: 10, margin: 2, jit: 8 } };
  function drive(bot) {
    for (const k of ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'shift']) keys[k] = false;
    keys.shoot = true;
    if (bot === 'still') return;
    think(PROF[bot]);
    if (plan) { keys.arrowleft = plan[0] < 0; keys.arrowright = plan[0] > 0; keys.arrowup = plan[1] < 0; keys.arrowdown = plan[1] > 0; keys.shift = !!plan[2]; }
    if (bot === 'human' && gauge >= 100 && bullets.length > 60) taps['x'] = true;
  }
  // Oracle: replay the section from its start with the same inputs, run 56 ticks ahead, search a path through what really happens.
  function setKeys(p) { for (const k of ['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'shift']) keys[k] = false; keys.shoot = true; if (p) { keys.arrowleft = p[0] < 0; keys.arrowright = p[0] > 0; keys.arrowup = p[1] < 0; keys.arrowdown = p[1] > 0; keys.shift = !!p[2]; } }
  function oracle(sec) {
    const ST = 4, H = [4, 5, 15].includes(sec) ? 32 : 16, COMMIT = 3, GW = 242, GH = 322, moves = [];   // 2 px cells
    const maps = Array.from({ length: ST * H }, () => new Uint8Array(GW * GH));
    const begin = () => { startRun(sec); player.lives = 9; }, over = () => scene !== 'play' || section !== sec || dialogueState.active || sec >= 10 && boss.ready === false && boss.timer > 0;
    const disc = (m, x, y, r) => { // 2 = hit, 1 = closer than 5 px
      const R = r + 5, x0 = max(0, floor((x - R) / 2)), x1 = min(GW - 1, floor((x + R) / 2) + 1), y0 = max(0, floor((y - R) / 2)), y1 = min(GH - 1, floor((y + R) / 2) + 1);
      for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const d = hypot(i * 2 - x, j * 2 - y), k = j * GW + i; if (d < r + 1) m[k] = 2; else if (d < R && !m[k]) m[k] = 1; } };
    const real2 = hurtPlayer; let T = 0, done = false;
    while (!done && T < 2600) {
      begin(); for (let i = 0; i < T; i++) { setKeys(moves[i]); update(); }
      const x0 = player.x, y0 = player.y; let len = 0, end = 0; hurtPlayer = () => false;
      for (let i = 0; i < ST * H; i++) {
        setKeys(moves[T + i]); update(); if (over()) { end = i + 1; break; }
        const m = maps[len++]; m.fill(0);
        for (const b of bullets) if (!b.gone && !b.fade && !(b.delay > 0) && b.y > -10 && b.y < 655) { if (b.half) for (const u of [-1, 0, 1]) disc(m, b.x + cos(b.rot) * b.half * u, b.y + sin(b.rot) * b.half * u, b.r + 3); else disc(m, b.x, b.y, b.r + 3); }
        for (const e of entities) { if (!e.hz && e.body !== 0) disc(m, e.x, e.y, (e.body || e.r * .6) + 3); if (e.hz && e.hits) for (let j = 0; j < GH; j++) for (let q = 0; q < GW; q++) if (e.hits({ x: q * 2 - 1.2, y: j * 2 - 1.2, r: 3 }) || e.hits({ x: q * 2 + 1.2, y: j * 2 + 1.2, r: 3 })) m[j * GW + q] = 2; }
        if (boss.active) disc(m, boss.x, boss.y, 21);
      }
      hurtPlayer = real2; if (end && end <= ST * COMMIT) done = true;
      let gx = boss.active ? boss.x : 240, gw = .02; const wall = entities.filter(e => e.kind === 'wall' && e.y < y0 + 14).sort((a, b) => b.y - a.y)[0]; if (wall) { gx = DOORS[wall.def.r]; gw = .1; } if (sec === 6) { gx = corridorAt(W.t, y0); gw = .1; }
      const n = floor(len / ST); let layer = [{ x: x0, y: y0, c: 0, up: null, mv: null }];
      for (let k = 0; k < n; k++) {
        const best = new Map();
        for (const q of layer) for (const [dx, dy] of DIRS) for (const sl of dx || dy ? [0, 1] : [0]) {
          const v = (sl ? 2 : 4.5) * (dx && dy ? Math.SQRT1_2 : 1); let x = q.x, y = q.y, c = q.c;
          for (let i = 0; i < ST; i++) { x = clamp(x + dx * v, 12, 468); y = clamp(y + dy * v, 40, 622); const z = maps[k * ST + i][Math.round(y / 2) * GW + Math.round(x / 2)]; if (z === 2) c += 1000; else if (z) c += .4; }
          c += (abs(x - gx) * gw + abs(y - 540) * .012) * .1; if (y < 330) c += (330 - y) * .004;
          const key = (x / 5 | 0) * 200 + (y / 5 | 0), o = best.get(key); if (!o || c < o.c) best.set(key, { x, y, c, up: q, mv: [dx, dy, sl] });
        }
        layer = [...best.values()]; const lo = layer.reduce((a, q) => min(a, q.c), 1e9); layer = layer.filter(q => q.c < lo + 400 || q.c < 400);
      }
      if (!n) break;
      let q = layer.reduce((a, b) => b.c < a.c ? b : a); const path = []; while (q.up) { path.unshift(q.mv); q = q.up; }
      path.forEach((mv, k) => { for (let i = 0; i < ST; i++) moves[T + k * ST + i] = mv; });
      T += ST * min(n, COMMIT);
    }
    begin(); log.hits = []; let k = 0; while (!over() && k < 2700) { setKeys(moves[k++]); update(); }
    return { ticks: k, hits: log.hits.filter(h => h.s === sec) };
  }
  return {
    log, startRun, update, drive, oracle, get: s => eval(s),
    play(bot, from, to, opt = {}) { // returns per-section stats
      log.hits = []; seen.clear(); hist = []; plan = null; seed = 1; startRun(from); player.lives = 9; if (opt.x) { player.x = opt.x; player.y = opt.y; }
      const st = {}; let guard = 0, total = 0;
      while (guard++ < 40000) {
        if (dialogueState.active) { if (to < 10) break; taps['z'] = true; update(); continue; }
        if (scene !== 'play' || section > to) break;
        drive(bot); if (opt.noPen) taps['x'] = false; if (opt.x) { player.x = opt.x; player.y = opt.y; }
        update(); total++;
        const q = st[section] || (st[section] = { n: 0, bul: 0, max: 0, foes: 0, near: 0, empty: 0 }); q.n++; q.bul += bullets.length; q.max = max(q.max, bullets.length);
        const foes = entities.filter(e => !e.hz && !e.leave).length; q.foes += foes; if (!foes && section < 10) q.empty++;
        q.near += bullets.filter(b => hypot(b.x - player.x, b.y - player.y) < 70).length;
        if (section >= 10) { q.hp = boss.hp / boss.maxHp; q.timer = boss.timer; } if (opt.each) opt.each();
      }
      return { st, hits: log.hits, total, score, stars, grazes, scene, section };
    },
  };
}
module.exports = { load, inside };
if (require.main === module) {
  const [mode = 'run', bot = 'pro', from = 0, to = 15] = process.argv.slice(2), NAMES = ['Homeroom', 'Arithmetic', 'Geometry', 'Penmanship', 'Drafting', 'Roll Call', 'Trig', 'Art Class', 'PE', 'Exam', 'NS1 Carry', 'S1 Exam', 'NS2 Divide', 'S2 Rose', 'NS3 Segments', 'S3 Roller'];
  if (mode === 'run') {
    const g = load(), r = g.play(bot, +from, +to);
    for (const s of Object.keys(r.st)) { const q = r.st[s], h = r.hits.filter(h => h.s == s); console.log(NAMES[s].padEnd(13), String(q.n).padStart(5), 'ticks | bullets avg', String(q.bul / q.n | 0).padStart(4), 'max', String(q.max).padStart(4), '| within 70px', (q.near / q.n).toFixed(1).padStart(5), '| no foes', String(Math.round(q.empty / q.n * 100)).padStart(3) + '% | hits', h.length, h.map(x => x.by + '@' + x.t).join(' ')); }
    console.log('total', r.total, 'hits', r.hits.length, 'end', r.scene, 'section', r.section, 'stars', r.stars, 'graze', r.grazes, 'score', r.score);
  } else if (mode === 'oracle') {
    for (let s = +process.argv[3] || 0; s <= +(process.argv[4] ?? process.argv[3] ?? 15); s++) { const r = load().oracle(s); console.log(NAMES[s].padEnd(13), 'ticks', r.ticks, 'hits', r.hits.length, r.hits.map(h => h.by + '@' + h.t + '(' + h.x + ',' + h.y + ')').join(' ')); }
  } else if (mode === 'spots') {
    for (let s = +from || 0; s <= +to; s++) { const row = []; let best = 99, at = ''; for (let y = 600; y >= 330; y -= 45) for (let x = 14; x <= 466; x += 41) { const g = load(), r = g.play('still', s, s, { x, y, noPen: true }); const h = r.hits.filter(h => h.s === s).length; row.push(h); if (h < best) { best = h; at = x + ',' + y; } } console.log(NAMES[s].padEnd(13), 'fewest hits standing still:', best, 'at', at, '| spots with 0-1 hits:', row.filter(h => h < 2).length, 'of', row.length, '| mean', (row.reduce((a, b) => a + b) / row.length).toFixed(1)); }
  } else if (mode === 'same') {
    const sig = () => { const g = load(); let h = 0; g.play('human', 0, 15, { each: () => { const v = g.get('bullets.reduce((a,b)=>a+b.x*3.1+b.y,0)+player.x+score'); h = (Math.imul(h, 31) + Math.round(v * 1000)) | 0; } }); return h; };
    const a = sig(), b = sig(); console.log(a === b ? 'identical' : 'DIFFERENT', a, b);
  }
}
