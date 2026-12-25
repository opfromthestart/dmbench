// LAGTRAIN — auto-dodge bot + fairness / threat / continuity probes.
// Usage: node tools/sim.js [waves|boss|full|all]
'use strict';
const fs = require('fs');
const path = require('path');
const h = require('./harness.js');

const DIRS = [
  [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1],
  [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071],
];

const CASUAL = process.argv.includes('casual');
function Bot(opts) {
  this.opts = opts || {};
  if (CASUAL) { this.opts.H = 11; this.opts.casual = true; }
  this.tap = 0;
  this.bombHold = false;
  this.lastKeys = {};
}
Bot.prototype.keysFor = function (w) {
  const o = this.opts;
  if (w.mode === 'dialogue') {
    // tap Z so lines advance quickly and cleanly
    this.tap++;
    const m = this.tap % 26;
    return { z: m < 2, shoot: m < 2, ' ': false };
  }
  const H = o.H || 24;
  const dirList = o.casual ? [0, 1, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const focusMax = o.casual ? 1 : 2;
  const maxSpd = 4.5;
  const pr = 2.5;
  const near = [];
  for (let i = 0; i < w.bullets.length; i++) {
    const b = w.bullets[i];
    if (b[10] === 1) continue;
    const x = b[1], y = b[2], vx = b[3], vy = b[4], r = b[5];
    const bx = b[6] === 1, hw = b[7], hh = b[8], angVel = b[11], ax = b[12], ay = b[13];
    if (Math.abs(x - w.px) > maxSpd * H + 90 || Math.abs(y - w.py) > maxSpd * H + 90) continue;
    const xs = new Array(H), ys = new Array(H);
    let cx = x, cy = y, cvx = vx, cvy = vy;
    for (let k = 0; k < H; k++) {
      if (angVel) {
        const c = Math.cos(angVel), s = Math.sin(angVel);
        const nx = cvx * c - cvy * s, ny = cvx * s + cvy * c;
        cvx = nx; cvy = ny;
      }
      cvx += ax; cvy += ay;
      cx += cvx; cy += cvy;
      xs[k] = cx; ys[k] = cy;
    }
    near.push({ rect: bx, r: r, hw: hw, hh: hh, xs: xs, ys: ys });
  }
  // target for positioning / damage: boss x in boss mode, nearest enemy x in stage
  let targetX = 240;
  if (w.mode === 'boss' && w.bossActive) targetX = w.bossX;
  else if (w.mode === 'stage') {
    let best = 1e9;
    for (let i = 0; i < w.enemies.length; i++) {
      const e = w.enemies[i];
      if (e[2] < w.py - 30) { const d = Math.abs(e[1] - w.px) + Math.abs(e[2] - w.py) * 0.3; if (d < best) { best = d; targetX = e[1]; } }
    }
  }
  let bestCost = Infinity, bestDir = [0, 0], bestFocus = 0;
  for (let m = 0; m < focusMax; m++) {
    const focus = m;
    const spd = focus ? 2.0 : 4.5;
    for (let dd = 0; dd < dirList.length; dd++) {
      const di = dirList[dd];
      const dx = DIRS[di][0], dy = DIRS[di][1];
      let cost = 0;
      const vx = dx * spd, vy = dy * spd;
      // simulate H ticks of constant velocity
      for (let k = 1; k <= H; k++) {
        const px = w.px + vx * k, py = w.py + vy * k;
        if (px < 8 || px > 472 || py < 16 || py > 626) { cost += 400; }
        for (let i = 0; i < near.length; i++) {
          const nb = near[i];
          const bx = nb.xs[k - 1], by = nb.ys[k - 1];
          let gap;
          if (nb.rect) {
            const ddx = Math.abs(bx - px) - nb.hw - pr;
            const ddy = Math.abs(by - py) - nb.hh - pr;
            gap = Math.max(ddx, ddy); // negative => overlapping
          } else {
            gap = Math.hypot(bx - px, by - py) - nb.r - pr;
          }
          if (gap < 0.9) {
            cost += 1200000 * (H - k + 1);
          } else if (gap < 16) {
            const wgt = 1 + (H - k) * 0.035;
            cost += (16 - gap) * (16 - gap) * 0.16 * wgt;
          }
        }
      }
      // positioning tie-breakers (only matter when safe)
      const fx = w.px + vx * H, fy = w.py + vy * H;
      cost += Math.abs(fx - targetX) * (w.mode === 'boss' ? 0.09 : 0.04);
      if (fy < 470) cost += (470 - fy) * 0.12;
      if (fy < 120) cost += 60;
      if (!focus) cost += 0.8; // prefer focused fire when equally safe
      if (w.mode === 'stage' && o.stayLow) cost += Math.abs(fy - 580) * 0.05;
      if (cost < bestCost) { bestCost = cost; bestDir = [dx, dy]; bestFocus = focus; }
    }
  }
  // emergency bomb if every option collides
  let pressX = false;
  if (bestCost > 500000 && w.bombs > 0 && w.invuln <= 0 && !o.noBomb) {
    pressX = true;
    this.bombHold = true;
  } else {
    this.bombHold = false;
  }
  const keys = {
    arrowleft: bestDir[0] < -0.01, arrowright: bestDir[0] > 0.01,
    arrowup: bestDir[1] < -0.01, arrowdown: bestDir[1] > 0.01,
    shift: !!bestFocus, z: true, shoot: true, ' ': false, x: pressX,
  };
  return keys;
};

// continuity checker
function makeTracker() {
  return {
    prevB: new Map(), prevE: new Map(),
    badGone: [], badNew: [], badTele: [], badEnemyGone: [], badEnemyTele: [],
    maxBulletStep: 0, maxEnemyStep: 0, totalBullets: 0,
  };
}
function track(tk, w, tag) {
  const curB = new Map();
  for (let i = 0; i < w.bullets.length; i++) {
    const b = w.bullets[i];
    curB.set(b[0], b);
    const p = tk.prevB.get(b[0]);
    if (p) {
      const st = Math.max(Math.abs(b[1] - p[1]), Math.abs(b[2] - p[2]));
      if (st > tk.maxBulletStep) tk.maxBulletStep = st;
      if (st > 7.5 && b[10] !== 1) tk.badTele.push([tag, w.stageTime, b[9], +st.toFixed(2)]);
    } else if (b[10] !== 1) {
      // new bullet: must spawn at/near an emitter or beyond an edge
      const x = b[1], y = b[2];
      if (x > 2 && x < 478 && y > 2 && y < 638) {
        let ok = false;
        if (w.bossActive && Math.hypot(x - w.bossX, y - w.bossY) < 86) ok = true;
        if (!ok) {
          for (let j = 0; j < w.enemies.length; j++) {
            const e = w.enemies[j];
            if (Math.hypot(x - e[1], y - e[2]) < 74) { ok = true; break; }
          }
        }
        if (!ok) tk.badNew.push([tag, w.stageTime, Math.round(x), Math.round(y), b[9]]);
      }
    }
  }
  for (const [id, p] of tk.prevB) {
    if (!curB.has(id)) {
      if (p[10] !== 1 && p[9] !== 116 && p[1] > -6 && p[1] < 486 && p[2] > -6 && p[2] < 646) {
        tk.badGone.push([tag, w.stageTime, Math.round(p[1]), Math.round(p[2]), p[9]]);
      }
    }
  }
  tk.prevB = curB;
  // enemies
  const curE = new Map();
  for (let i = 0; i < w.enemies.length; i++) {
    const e = w.enemies[i];
    curE.set(e[0], e);
    const p = tk.prevE.get(e[0]);
    if (p) {
      const st = Math.hypot(e[1] - p[1], e[2] - p[2]);
      if (st > tk.maxEnemyStep) tk.maxEnemyStep = st;
      if (st > 8.2) tk.badEnemyTele.push([tag, w.stageTime, +st.toFixed(2)]);
    }
  }
  for (const [id, p] of tk.prevE) {
    if (!curE.has(id)) {
      if (p[4] > 75 && p[1] > 20 && p[1] < 460 && p[2] > 20 && p[2] < 620) tk.badEnemyGone.push([tag, w.stageTime, Math.round(p[1]), Math.round(p[2]), p[4]]);
    }
  }
  tk.prevE = curE;
}

function botRun(dmb, bot, opts, hooks) {
  opts = opts || {};
  const maxTicks = opts.maxTicks || 60000;
  const stats = {
    ticks: 0, deaths: 0, bombs: 0, minLives: 3, bulletSum: 0, bulletSamples: 0,
    zeroBulletTicks: 0, nearSum: 0, enemySum: 0, maxBullets: 0, minBulletsAfter60: 1e9,
    attacks: [], modes: [], finalMode: 'title', finalState: null, score: 0, graze: 0,
    deathsAt: [], bossHpLog: [], attackTicks: {}, breathMin: {},
  };
  const tk = makeTracker();
  let lastLives = 3, lastAtk = -1, lastStatetime = 0, started = false;
  const hashList = [];
  let hacc = 2166136261 >>> 0;
  for (let i = 0; i < maxTicks; i++) {
    const w = dmb.world();
    if (w.mode === 'title' || w.mode === 'clear' || w.mode === 'gameover') {
      stats.finalMode = w.mode;
      stats.finalState = w;
      break;
    }
    if (hooks && hooks.pre) hooks.pre(w, stats, i);
    const k = bot.keysFor(w);
    dmb.setKeys(k);
    dmb.tick(1);
    stats.ticks++;
    if (w.mode === 'stage' || w.mode === 'boss') {
      if (w.mode === 'boss' && w.declareT <= 0) {
        stats.attackTicks[w.bossAtk] = (stats.attackTicks[w.bossAtk] || 0) + 1;
        if (w.bossAtk >= 1 || true) {
          const bh = w.bossHp;
          // track minimum bullet count during known breather windows
          let breath = false;
          if (w.bossAtk === 1 && w.bossT >= 1450 && w.bossT < 1620) breath = true;
          if (w.bossAtk === 3 && w.bossT >= 850 && w.bossT < 1020) breath = true;
          if (w.bossAtk === 5 && ((w.bossT >= 550 && w.bossT < 660) || (w.bossT >= 1270 && w.bossT < 1380) || (w.bossT >= 1930 && w.bossT < 2010))) breath = true;
          if (breath) {
            const prev = stats.breathMin[w.bossAtk];
            if (prev === undefined || w.bullets.length < prev) stats.breathMin[w.bossAtk] = w.bullets.length;
          }
        }
      }
      // bullet stats
      stats.bulletSum += w.bullets.length; stats.bulletSamples++;
      if (w.bullets.length === 0) stats.zeroBulletTicks++;
      if (w.bullets.length > stats.maxBullets) stats.maxBullets = w.bullets.length;
      let nearC = 0;
      for (let b = 0; b < w.bullets.length; b++) {
        const bb = w.bullets[b];
        if (bb[10] === 1) continue;
        if (Math.abs(bb[1] - w.px) < 110 && Math.abs(bb[2] - w.py) < 110) nearC++;
      }
      stats.nearSum += nearC;
      stats.enemySum += w.enemies.length;
    }
    // track deaths
    if (w.lives < lastLives) {
      stats.deaths += lastLives - w.lives;
      stats.deathsAt.push({ stageTime: w.stageTime, mode: w.mode, wave: w.wave, bossAtk: w.bossAtk, bossT: w.bossT });
      lastLives = w.lives;
    }
    if (w.mode === 'stage' || w.mode === 'boss') { if (w.lives < stats.minLives) stats.minLives = w.lives; }
    if (opts.stopWhen) { const w2 = dmb.world(); if (opts.stopWhen(w2, stats)) { stats.finalMode = w2.mode; stats.finalState = w2; break; } }
    const s = dmb.state();
    const hh = dmb.hash();
    hacc = (Math.imul(hacc ^ hh, 16777619) >>> 0);
    if (hooks && hooks.post) hooks.post(w, stats, i, s);
    if (w.mode === 'stage' && w.stageTime === lastStatetime && lastStatetime !== 0) { /* shouldn't happen */ }
    lastStatetime = w.stageTime;
  }
  stats.hash = hacc >>> 0;
  stats.tracker = tk;
  stats.score = dmb.state().score; stats.graze = dmb.state().graze;
  return stats;
}

// ---------------------------------------------------------------------------
const mode = process.argv[2] || 'all';
const report = { waves: [], boss: [], full: null, determinism: null, continuity: {} };
const dmb = h.load().dmb;

function runWaves() {
  console.log('\n=== STAGE WAVES (bot dodge, real deaths) ===');
  let tk = makeTracker();
  const tkAll = makeTracker();
  for (let wv = 0; wv < 10; wv++) {
    tk = makeTracker();
    dmb.jumpWave(wv); dmb.god(false);
    const bot = new Bot();
    dmb.setPos(240, 560);
    const res = botRun(dmb, bot, { maxTicks: 720, stopWhen: (w2) => w2.mode !== 'stage' || w2.stageTime >= (wv + 1) * 720 }, {
      post: (w, st, i) => { track(tk, w, 'w' + (wv + 1)); },
    });
    const row = {
      wave: wv + 1, name: dmb.structure().waveNames[wv], ticks: res.ticks, deaths: res.deaths,
      deathsAt: res.deathsAt, avgBullets: +(res.bulletSum / Math.max(1, res.bulletSamples)).toFixed(1),
      maxBullets: res.maxBullets, zeroBulletTicks: res.zeroBulletTicks,
      avgNear: +(res.nearSum / Math.max(1, res.bulletSamples)).toFixed(1),
      avgEnemies: +(res.enemySum / Math.max(1, res.bulletSamples)).toFixed(2),
      finalMode: res.finalMode, score: dmb.state().score,
      stageTimeEnd: dmb.state().stageTime,
    };
    for (const key of ['badGone','badNew','badTele','badEnemyTele','badEnemyGone']) { for (const x of tk[key]) tkAll[key].push(x); }
    tkAll.maxBulletStep = Math.max(tkAll.maxBulletStep, tk.maxBulletStep); tkAll.maxEnemyStep = Math.max(tkAll.maxEnemyStep, tk.maxEnemyStep);
    report.waves.push(row);
    console.log(`W${wv + 1} ${row.name.padEnd(24)} t=${row.ticks} deaths=${row.deaths} avgB=${row.avgBullets} maxB=${row.maxBullets} near=${row.avgNear} zero=${row.zeroBulletTicks} enemies=${row.avgEnemies} end=${row.finalMode}@${row.stageTimeEnd} score=${row.score}`);
  }
  report.continuity.waves = {
    badNew: tkAll.badNew.slice(0, 20), badNewCount: tkAll.badNew.length,
    badGone: tkAll.badGone.slice(0, 20), badGoneCount: tkAll.badGone.length,
    badTele: tkAll.badTele.slice(0, 20), badTeleCount: tkAll.badTele.length,
    badEnemyTele: tkAll.badEnemyTele.slice(0, 20), badEnemyTeleCount: tkAll.badEnemyTele.length,
    badEnemyGone: tkAll.badEnemyGone.slice(0, 20), badEnemyGoneCount: tkAll.badEnemyGone.length,
    maxBulletStep: +tkAll.maxBulletStep.toFixed(2), maxEnemyStep: +tkAll.maxEnemyStep.toFixed(2),
  };
  console.log('continuity(waves):', JSON.stringify(report.continuity.waves));
}

function runBoss() {
  console.log('\n=== BOSS ATTACKS (bot dodge, real deaths) ===');
  let tk = makeTracker();
  const tkAll = makeTracker();
  for (let ai = 0; ai < 6; ai++) {
    tk = makeTracker();
    dmb.jumpBoss(ai); dmb.god(false);
    const bot = new Bot();
    dmb.setPos(240, 560);
    let startAtk = ai, finished = false, endReason = '', endBossT = 0, endTicks = 0, minHp = 1e9;
    dmb.skipDeclaration();
    // run while still in boss mode and (same attack with declareT==0)
    const res = botRun(dmb, bot, { maxTicks: 3200, stopWhen: (w2) => w2.mode !== 'boss' || (w2.bossAtk !== ai && w2.declareT > 0) || (w2.bossAtk !== ai) }, {
      post: (w, st, i, s) => {
        track(tk, w, 'a' + (ai + 1));
        if (w.mode === 'boss' && w.bossAtk === ai && w.declareT === 0) { endBossT = w.bossT; endTicks++; if (s && s.hp < minHp) minHp = s.hp; }
      },
      pre: (w) => {
        // stop once attack changes / ends: handled by checking after each tick
      },
    });
    // determine how the attack ended by re-checking state
    const stt = dmb.state();
    if (stt.mode === 'clear' && ai === 5) { endReason = 'clear'; }
    else if (stt.mode === 'gameover') endReason = 'gameover';
    else if (stt.mode === 'boss' && stt.bossAtk !== ai) { endReason = stt.attacksCaptured > 0 ? 'ended(captured-or-timeout)' : 'ended'; }
    else endReason = stt.mode;
    const row = {
      atk: ai + 1, name: dmb.structure().attacks[ai].name, spell: dmb.structure().attacks[ai].spell,
      timeout: dmb.structure().attacks[ai].timeout, hp: dmb.structure().attacks[ai].hp,
      attackTicksRun: endBossT, deaths: res.deaths, deathsAt: res.deathsAt,
      avgBullets: +(res.bulletSum / Math.max(1, res.bulletSamples)).toFixed(1), maxBullets: res.maxBullets,
      avgNear: +(res.nearSum / Math.max(1, res.bulletSamples)).toFixed(1),
      breathMinBullets: res.breathMin[ai],
      endReason, finalMode: stt.mode, finalAtk: stt.bossAtk, attacksCaptured: stt.attacksCaptured,
      bossT: stt.bossT, ticks: res.ticks, finalStageTime: stt.stageTime, minHp: Math.round(minHp),
    };
    for (const key of ['badGone','badNew','badTele','badEnemyTele','badEnemyGone']) { for (const x of tk[key]) tkAll[key].push(x); }
    tkAll.maxBulletStep = Math.max(tkAll.maxBulletStep, tk.maxBulletStep); tkAll.maxEnemyStep = Math.max(tkAll.maxEnemyStep, tk.maxEnemyStep);
    report.boss.push(row);
    console.log(`A${ai + 1} ${(row.spell ? 'S ' : 'NS')} ${row.name.padEnd(42)} tick=${row.attackTicksRun}/${row.timeout} deaths=${row.deaths} avgB=${row.avgBullets} maxB=${row.maxBullets} near=${row.avgNear} breathMin=${row.breathMinBullets} minHp=${row.minHp}/${row.hp} end=${row.endReason} captured=${stt.attacksCaptured}`);
  }
  report.continuity.boss = {
    badNew: tkAll.badNew.slice(0, 20), badNewCount: tkAll.badNew.length,
    badGone: tkAll.badGone.slice(0, 20), badGoneCount: tkAll.badGone.length,
    badTele: tkAll.badTele.slice(0, 20), badTeleCount: tkAll.badTele.length,
    badEnemyTele: tkAll.badEnemyTele.slice(0, 20), badEnemyTeleCount: tkAll.badEnemyTele.length,
    badEnemyGone: tkAll.badEnemyGone.slice(0, 20), badEnemyGoneCount: tkAll.badEnemyGone.length,
    maxBulletStep: +tkAll.maxBulletStep.toFixed(2), maxEnemyStep: +tkAll.maxEnemyStep.toFixed(2),
  };
  console.log('continuity(boss):', JSON.stringify(report.continuity.boss));
}

function runFull() {
  console.log('\n=== FULL RUN (bot, real deaths, all sections) ===');
  const results = [];
  for (let rep = 0; rep < 2; rep++) {
    dmb.start(); dmb.god(false);
    const bot = new Bot();
    dmb.setPos(240, 560);
    const tk = makeTracker();
    const timeline = [];
    let lastMode = '', lastAtk = -1;
    const res = botRun(dmb, bot, { maxTicks: 40000 }, {
      post: (w, st, i) => {
        if (w.mode === 'stage' || w.mode === 'boss' || w.mode === 'dialogue') track(tk, w, w.mode);
        if (w.mode !== lastMode) { timeline.push(['mode', w.mode, w.stageTime, st.ticks]); lastMode = w.mode; }
        if (w.mode === 'boss' && w.bossAtk !== lastAtk) { timeline.push(['attack', w.bossAtk, w.stageTime, st.ticks]); lastAtk = w.bossAtk; }
      },
    });
    const st = dmb.state();
    results.push({ res, st, timeline, tk });
    console.log(`run${rep + 1}: final=${st.mode} wallTicks=${res.ticks} stageTime=${st.stageTime} clearTicks=${st.clearTicks} deaths=${res.deaths} score=${st.score} graze=${st.graze} captured=${st.attacksCaptured}/6 lives=${st.lives} bombsLeft=${st.bombs} hash=${res.hash}`);
    console.log('  deathsAt:', JSON.stringify(res.deathsAt));
    console.log('  timeline:', JSON.stringify(timeline));
  }
  report.full = {
    final: results[0].st, wallTicks: results[0].res.ticks, deathsAt: results[0].res.deathsAt,
    timeline: results[0].timeline, score: results[0].st.score, graze: results[0].st.graze,
    captured: results[0].st.attacksCaptured, hash: results[0].res.hash,
  };
  report.determinism = { run1: results[0].res.hash, run2: results[1].res.hash, equal: results[0].res.hash === results[1].res.hash, sameState: JSON.stringify(results[0].st) === JSON.stringify(results[1].st) };
  console.log('determinism:', JSON.stringify(report.determinism));
  const tk = results[0].tk;
  report.continuity.full = {
    badNewCount: tk.badNew.length, badGoneCount: tk.badGone.length, badTeleCount: tk.badTele.length,
    badEnemyTeleCount: tk.badEnemyTele.length, badEnemyGoneCount: tk.badEnemyGone.length,
    samples: { badNew: tk.badNew.slice(0, 10), badGone: tk.badGone.slice(0, 10), badTele: tk.badTele.slice(0, 10), badEnemyGone: tk.badEnemyGone.slice(0, 10) },
    maxBulletStep: +tk.maxBulletStep.toFixed(2), maxEnemyStep: +tk.maxEnemyStep.toFixed(2),
  };
  console.log('continuity(full):', JSON.stringify(report.continuity.full));
}

if (mode === 'waves' || mode === 'all') runWaves();
if (mode === 'boss' || mode === 'all') runBoss();
if (mode === 'full' || mode === 'all') runFull();
fs.writeFileSync(path.join(__dirname, 'report.json'), JSON.stringify(report, null, 1));
console.log('\nreport written to tools/report.json');
