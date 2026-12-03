
// ============================================================================
//  BOSS: HATSUNE MIKU / SENBONZAKURA
// ============================================================================
let boss = { x: 240, y: 120, r: 24, hitR: 46, hp: 0, maxHp: 0, phase: 0, timer: 0, active: false };
const INTRO = 70;
let cardBanner = null;
let birds = [];
let bossAng = 0;

function pushTrail(b, gap) {
  if (b.t % (gap || 2) !== 0) return;
  b.trail.push({ x: b.x, y: b.y + 12 });
  if (b.trail.length > 120) b.trail.shift();
}

function bossHome(t, cx, cy, ax, ay, sx, sy) {
  return { x: cx + Math.sin(t * sx) * ax, y: cy + Math.cos(t * sy) * ay };
}

// ---------------------------------------------------------------- A1 nonspell
function a1(b, t) {
  const h = bossHome(t, 240, 128, 132, 9, 0.0112, 0.023);
  b.x = h.x; b.y = h.y;
  if (t % 38 === 0) {
    const c = clamp(aimed(b), Math.PI / 2 - 0.62, Math.PI / 2 + 0.62);
    fan(b.x, b.y + 16, 9, c, 1.2, 2.1, 'petal', { spin: 0.05 });
  }
  if (t % 21 === 8) ES(b.x, b.y + 15, aimed(b), 2.4, 'petal');
  if (t % 108 === 44) {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + Math.floor(t / 108) * 0.26;
      ES(b.x, b.y, a, 1.45, 'coin', { hold: 18, acc: 0.004 });
    }
    shockwave(b.x, b.y, 20, 74, '#ffd98a', 18);
  }
  if (t % 108 === 0 && t > 0) addShake(2);
}

// ---------------------------------------------------------------- A2 spell 1
function a2(b, t) {
  const cyc = t % 300;
  const n = Math.floor(t / 300);
  const hx = 240 + Math.sin(n * 2.1) * 118;
  const drift = Math.sin(cyc * 0.012) * 16;
  b.x = lerp(b.x, hx + drift, 0.035);
  b.y = lerp(b.y, 126 + Math.cos(cyc * 0.02) * 12, 0.05);

  if (cyc < 112 && cyc % 22 === 0) {
    const a0 = (cyc / 22) * 0.42 + n * 0.9;
    for (let i = 0; i < 14; i++) {
      ES(b.x, b.y, a0 + i * TAU / 14, 1.95, 'blossom', { hold: 8, acc: 0.008, spin: 0.012 });
    }
    flowerBloom(b.x, b.y, 46, '#f6b3c4');
  }
  if (cyc === 112) {
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 8; i++) {
        ES(b.x, b.y, i * TAU / 8 + k * 0.26 + n, 2.2 + k * 0.45, 'petal', { spin: 0.08 });
      }
    }
    shockwave(b.x, b.y, 26, 130, '#ffffff', 26);
    petalsFx(b.x, b.y, 30, 5.2);
    addShake(6);
    sfxBurst();
  }
  if (cyc > 184 && cyc % 22 === 0) {
    ES(b.x + rng.range(-60, 60), b.y + 10, Math.PI / 2 + rng.range(-0.5, 0.5), 0.95, 'petal', { spin: 0.04 });
  }
}

// ---------------------------------------------------------------- A3 nonspell
function a3(b, t) {
  const a = t * 0.0092;
  b.x = 240 + Math.sin(a) * 152;
  b.y = 158 + Math.cos(a * 1.9) * 34;
  if (t % 12 === 0) {
    const base = t * 0.072;
    for (let k = 0; k < 3; k++) ES(b.x, b.y, base + k * TAU / 3, 1.9, 'fan', { spin: 0.05 });
  }
  if (t % 40 === 20) fan(b.x, b.y + 12, 3, aimed(b), 0.11, 5.0, 'shard');
  if (t % 150 === 90) {
    for (let i = 0; i < 10; i++) ES(b.x, b.y, i * TAU / 10 + t * 0.02, 2.2, 'fan', { spin: 0.03 });
    shockwave(b.x, b.y, 16, 60, '#ffd98a', 16);
  }
}

// ---------------------------------------------------------------- A4 spell 2
function a4(b, t) {
  const cyc = t % 420;
  const ph = cyc / 420 * TAU;
  b.x = 240 + Math.cos(ph) * 118;
  b.y = 158 + Math.sin(ph) * 44;
  pushTrail(b, 1);

  if (cyc < 150) {
    if (t % 9 === 0) {
      const k = t * 0.031;
      ES(b.x, b.y, k, 1.55, 'shard');
      ES(b.x, b.y, -k + Math.PI, 1.55, 'shard');
    }
  } else if (cyc < 280) {
    if (t % 5 === 0) {
      const k = t * 0.031;
      ES(b.x, b.y, k + 0.2, 1.8, 'shard');
      ES(b.x, b.y, -k + Math.PI + 0.2, 1.8, 'shard');
      if (t % 30 === 0) shockwave(b.x, b.y, 10, 44, '#cfeeff', 14);
    }
  } else if (cyc < 340) {
    if ((cyc - 280) % 20 === 0) {
      const k = (cyc - 280) / 20;
      ring(b.x, b.y, 12, k * 0.24 + t * 0.012, 2.35, 'shard');
      petalsFx(b.x, b.y, 8, 3.4, '#cfeeff');
      if (k === 0) { sfxBurst(); addShake(4); }
    }
  } else if (cyc % 66 === 0) {
    ES(b.x, b.y, aimed(b), 1.15, 'pearl');
    ES(b.x, b.y, aimed(b) + 2.2, 1.05, 'pearl');
  }
  if (cyc === 150 || cyc === 280) flowerBloom(b.x, b.y, 60, '#cfeeff');
}

// ---------------------------------------------------------------- A5 nonspell
function a5(b, t) {
  b.x = 240 + Math.sin(t * 0.011) * 74;
  b.y = 132 + Math.sin(t * 0.021) * 10;
  if (birds.length === 0 && t > 1) {
    for (let i = 0; i < 4; i++) birds.push({ a: i * TAU / 4, sp: 0.016 + i * 0.0035, r: 74 + i * 13, ph: i * 1.7 });
  }
  for (let i = 0; i < birds.length; i++) {
    const bd = birds[i];
    bd.a += bd.sp;
    const bx = b.x + Math.cos(bd.a) * bd.r;
    const by = b.y + Math.sin(bd.a) * bd.r * 0.72;
    if (t > 40 && (t + i * 15) % 62 === 0) {
      fan(bx, by, 3, angTo(bx, by, player.x, player.y), 0.34, 2.25, 'petal', { spin: 0.05 });
    }
  }
  if (t % 25 === 12) {
    const off = Math.sin(t * 0.05) * 0.25;
    ES(b.x, b.y + 10, aimed(b) + off, 2.35, 'petal');
    ES(b.x, b.y + 10, aimed(b) - off, 2.35, 'petal');
  }
  if (t % 182 === 0 && t > 0) {
    for (let i = 0; i < 20; i++) ES(b.x, b.y, i * TAU / 20 + t * 0.01, 1.55, 'coin', { hold: 14, acc: 0.003 });
    shockwave(b.x, b.y, 18, 80, '#ffd98a', 16);
  }
}

// ---------------------------------------------------------------- A6 spell 3
function a6(b, t) {
  const cyc = t % 340;
  const late = t > 1450;
  b.x = 240 + Math.sin(t * 0.0075) * 108;
  b.y = 122 + Math.cos(t * 0.017) * 14;

  const paused = cyc >= 186 && cyc < 250;
  if (!paused && t % 56 === 0) {
    const k = Math.floor(t / 56);
    ring(b.x, b.y, 22, k * 0.31, 1.35, 'petal', { spin: 0.03 });
    if (late) ring(b.x, b.y, 14, -k * 0.24 + 0.6, 0.95, 'blossom', { spin: -0.018 });
  }
  if (cyc === 70 || cyc === 102 || cyc === 134) {
    const k = (cyc - 70) / 32;
    const c = Math.PI / 2 + k * 0.21 - 0.21;
    fan(b.x, b.y + 12, 20, c, 1.75, 2.5, 'petal', { spin: 0.02 });
    shockwave(b.x, b.y + 12, 16, 70, '#f6b3c4', 16);
    addShake(3);
    sfxBurst();
  }
  if (cyc === 250) flowerBloom(b.x, b.y, 90, '#f6b3c4');
}

const ATKS = [
  { type: 'nonspell', name: 'First Movement ~ Roman March',   sub: 'Nonspell', time: 1600, hp: 6400,  enter: [240, 128], tick: a1 },
  { type: 'spell',    name: 'Senbonzakura ~ Thousand Blossoms', sub: 'Spell Card', time: 2000, hp: 7700, enter: [240, 126], tick: a2 },
  { type: 'nonspell', name: 'Second Movement ~ War Fan Command', sub: 'Nonspell', time: 1700, hp: 6800,  enter: [240, 150], tick: a3 },
  { type: 'spell',    name: 'Kagura of Twin Blades',          sub: 'Spell Card', time: 2100, hp: 8300, enter: [240, 148], tick: a4 },
  { type: 'nonspell', name: 'Third Movement ~ Pigeon Relay',  sub: 'Nonspell', time: 1750, hp: 7000, enter: [240, 132], tick: a5 },
  { type: 'spell',    name: 'Cho Senbonzakura ~ Requiem',     sub: 'Final Spell', time: 2050, hp: 8100, enter: [240, 122], tick: a6 },
];

function startBoss() {
  state = 'boss';
  boss.active = true;
  boss.x = 240; boss.y = 40;
  startAttack(0);
  musicSet('boss');
}

function startAttack(i) {
  boss.phase = i;
  boss.t = 0;
  boss.hp = ATKS[i].hp;
  boss.maxHp = ATKS[i].hp;
  boss.timer = ATKS[i].time;
  boss.spell = ATKS[i].type === 'spell';
  currentAttackName = ATKS[i].name;
  birds = [];
  boss.trail = [];
  if (boss.spell) {
    cardBanner = { name: ATKS[i].name, sub: ATKS[i].sub, t: 0, n: i };
    sfxSpell();
  } else {
    cardBanner = null;
    sfxBurst();
  }
  bossAng = 0;
}

function updateBoss() {
  boss.t++;
  bossAng += boss.spell ? 0.011 : 0.005;
  if (cardBanner) { cardBanner.t++; if (cardBanner.t > 150) cardBanner = null; }
  const atk = ATKS[boss.phase];

  if (boss.t <= INTRO) {
    const ex = atk.enter[0], ey = atk.enter[1];
    boss.x += (ex - boss.x) * 0.075;
    boss.y += (ey - boss.y) * 0.075;
    return;
  }
  const tt = boss.t - INTRO;
  atk.tick(boss, tt);
  boss.timer = Math.max(0, atk.time - boss.t);

  if (boss.hp <= 0) { bossDown(); return; }
  if (boss.t >= atk.time) {
    if (boss.phase >= ATKS.length - 1) { stageClear(); return; }
    dissolveBullets();
    petalsFx(boss.x, boss.y, 24, 4.2);
    startAttack(boss.phase + 1);
  }
}

function bossDown() {
  sfxBurst();
  petalsFx(boss.x, boss.y, 44, 6.0);
  shockwave(boss.x, boss.y, 20, 190, '#ffffff', 40);
  addShake(14);
  boss.hp = 0;
  if (boss.phase >= ATKS.length - 1) { stageClear(); return; }
  dissolveBullets();
  startAttack(boss.phase + 1);
}

function bossHit(dmg, sx, sy) {
  if (boss.t <= INTRO) return;
  boss.hp -= dmg;
  if (rng.next() < 0.55) {
    fx.push({
      x: sx, y: sy, vx: rng.range(-1, 1), vy: rng.range(-2, -0.4),
      col: '#ffe9b8', life: 10, max: 10, sz: rng.range(1.4, 2.6), kind: 'dot',
    });
  }
}
