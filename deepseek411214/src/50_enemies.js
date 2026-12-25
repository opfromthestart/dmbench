// ============================================================================
//  ENEMIES: pool-free small array, path following, damage, render
// ============================================================================
const ENEMY_DEFS = {
  tv: { spr: 'e_tv', r: 15, hp: 56, score: 1200 },
  speaker: { spr: 'e_speaker', r: 15, hp: 68, score: 1500 },
  card: { spr: 'e_card', r: 12, hp: 44, score: 1100 },
  lolli: { spr: 'e_lolli', r: 12, hp: 48, score: 1100 },
  horse: { spr: 'e_horse', r: 19, hp: 130, score: 2400 },
  puppet: { spr: 'e_puppet', r: 13, hp: 56, score: 1400 },
  lamp: { spr: 'e_lamp', r: 14, hp: 66, score: 1500 },
  mic: { spr: 'e_mic', r: 22, hp: 540, score: 12000, big: true }
};

let ENEMY_SERIAL = 0;
function spawnEnemy(type, x, y, cfg) {
  const d = ENEMY_DEFS[type];
  cfg = cfg || {};
  const hp = Math.round(d.hp * (cfg.hpMul || 1));
  ENEMY_SERIAL++;
  const e = {
    id: ENEMY_SERIAL,
    type: type, spr: d.spr,
    x: x, y: y, x0: x, y0: y, baseX: x, baseY: y,
    r: d.r, hp: hp, maxHp: hp, score: d.score,
    t: 0, flash: 0, dead: false, big: !!d.big,
    cfg: cfg, path: cfg.path ? cfg.path.map(p => [p[0], p[1]]) : [[x, y]],
    pi: 0, t2: 0, leaving: false, entering: true, arrived: false,
    aimT: 0, aimA: 0, glow: 0, seed: (ENEMY_SERIAL * 1.7) % 6.28,
    phase: 0, ch: 0, sx: 0, sy: 0
  };
  entities.push(e);
  return e;
}
function followPath(e, spd) {
  const P = e.path;
  if (!P || e.pi >= P.length) return true;
  const wp = P[e.pi];
  const dx = wp[0] - e.x, dy = wp[1] - e.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= spd) { e.x = wp[0]; e.y = wp[1]; e.pi++; return e.pi >= P.length; }
  e.x += dx / d * spd;
  e.y += dy / d * spd;
  return false;
}
function moveToward(e, tx, ty, spd) {
  const dx = tx - e.x, dy = ty - e.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d <= spd) { e.x = tx; e.y = ty; return true; }
  e.x += dx / d * spd; e.y += dy / d * spd;
  return false;
}
function leaveUp(e, spd) {
  e.leaving = true;
  e.path = [[e.x, -130]];
  e.pi = 0;
  e.leaveSpd = spd || 3.2;
}
function defaultAI(e) {
  const cfg = e.cfg;
  if (!e.entering) {
    if (followPath(e, cfg.spd || 2.6)) { e.entering = false; e.t2 = 0; }
    return;
  }
  if (!e.leaving) {
    e.t2++;
    if (cfg.leaveAt && e.t2 >= cfg.leaveAt) { leaveUp(e, cfg.leaveSpd); return; }
    if (cfg.tick) cfg.tick(e);
  } else {
    followPath(e, e.leaveSpd || 3.2);
  }
}
function hurtEnemy(e, dmg) {
  if (e.dead) return;
  e.hp -= dmg;
  e.flash = 3;
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (e.dead) return;
  e.dead = true;
  player.score += e.score;
  const col = e.type === 'lolli' ? '#ff7ab8' : (e.type === 'card' ? '#ff5a6e' : (e.type === 'horse' ? '#fff6ee' : '#7ff0e4'));
  if (e.big) {
    sparkBurst(e.x, e.y, 46, col, 6, 40, 4);
    sparkBurst(e.x, e.y, 24, '#ffd24a', 4, 50, 3);
    ringBurst(e.x, e.y, '#ff9aa8', 12, 170, 34);
    ringBurst(e.x, e.y, '#fff6ee', 8, 110, 24);
    confettiBurst(e.x, e.y, 26);
    clearBullets(e.x, e.y, 150);
    shake = Math.max(shake, 16);
    flashT = Math.max(flashT, 5);
    sfx('bigboom');
  } else {
    sparkBurst(e.x, e.y, 14, col, 3.6, 22, 3);
    sparkBurst(e.x, e.y, 6, '#fff6ee', 2.6, 18, 2);
    ringBurst(e.x, e.y, col, 6, 44, 18);
    confettiBurst(e.x, e.y, 6);
    shake = Math.max(shake, 5);
    sfx('boom');
  }
}
function updateEnemies() {
  let w = 0;
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    e.t++;
    if (e.flash > 0) e.flash--;
    if (e.aimT > 0) e.aimT--;
    if (e.glow > 0) e.glow--;
    if (!e.dead && e.hp <= 0) killEnemy(e);
    if (!e.dead) {
      const ai = (e.cfg && e.cfg.ai) || defaultAI;
      ai(e);
      if (e.t > 20 && (e.x < -80 || e.x > W + 80 || e.y < -100 || e.y > H + 90)) e.dead = true;
    }
    if (!e.dead) entities[w++] = e;
  }
  entities.length = w;
}
function renderEnemies() {
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    if (e.dead) continue;
    // puppet strings + crossbar
    if (e.type === 'puppet') {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,246,238,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(e.x - 13, FIELD_TOP - 2); ctx.lineTo(e.x - 10, e.y - 8);
      ctx.moveTo(e.x + 13, FIELD_TOP - 2); ctx.lineTo(e.x + 10, e.y - 8);
      ctx.stroke();
      ctx.fillStyle = '#5a4a6a';
      ctx.fillRect(e.x - 20, FIELD_TOP - 4, 40, 3);
      ctx.fillStyle = '#8a7a9a';
      ctx.fillRect(e.x - 20, FIELD_TOP - 4, 40, 1);
      if (e.aimT > 0) {
        // telegraph: aimed string about to fire
        const k = 1 - e.aimT / 34;
        ctx.globalAlpha = 0.25 + 0.5 * (Math.floor(e.t / 3) % 2);
        ctx.strokeStyle = '#ff5a6e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + Math.cos(e.aimA) * 760, e.y + Math.sin(e.aimA) * 760);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    if (e.type === 'lamp') {
      // spotlight glow under the lamp
      ctx.save();
      ctx.globalAlpha = 0.16 + 0.05 * Math.sin(e.t * 0.1);
      ctx.fillStyle = '#ffe89a';
      ctx.beginPath();
      ctx.moveTo(e.x - 16, e.y + 6);
      ctx.lineTo(e.x + 16, e.y + 6);
      ctx.lineTo(e.x + 56, e.y + 190);
      ctx.lineTo(e.x - 56, e.y + 190);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    // shadow
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#080414';
    ctx.beginPath();
    ctx.ellipse(Math.round(e.x), Math.round(e.y + e.r + 4), e.r * 0.9, 4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    const bob = e.type === 'horse' ? 0 : Math.sin(e.t * 0.09 + e.seed) * 1.8;
    drawSpr(ctx, e.spr, e.x, e.y + bob);
    if (e.glow > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.3 * (e.glow / 10);
      ctx.fillStyle = '#ffe89a';
      ctx.beginPath();
      ctx.arc(Math.round(e.x), Math.round(e.y + bob), e.r + 10, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    if (e.flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      drawSpr(ctx, e.spr, e.x, e.y + bob, { a: 0.4 * (e.flash / 3) });
      ctx.restore();
    }
    if (e.big && e.hp < e.maxHp) {
      const bw = 46;
      const bx = Math.round(e.x - bw / 2), by = Math.round(e.y - 44);
      ctx.fillStyle = '#180a20';
      ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
      ctx.fillStyle = '#ff5a6e';
      ctx.fillRect(bx, by, Math.round(bw * Math.max(0, e.hp / e.maxHp)), 3);
    }
  }
}
