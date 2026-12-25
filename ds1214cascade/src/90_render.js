// ============================================================================
//  LAGTRAIN — rendering: backgrounds, entities, bullets, HUD, dialogue, screens
// ============================================================================
function txt(s, x, y, o) {
  o = o || {};
  ctx.font = (o.bold === false ? '' : 'bold ') + (o.size || 12) + 'px "Courier New", monospace';
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'alphabetic';
  const alpha = o.alpha !== undefined ? o.alpha : 1;
  if (o.shadow !== false) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = o.shadowColor || '#05070c';
    ctx.fillText(s, x + 1, y + 1);
  }
  ctx.globalAlpha = alpha;
  ctx.fillStyle = o.color || COL.cream;
  ctx.fillText(s, x, y);
  ctx.globalAlpha = 1;
}
function wrapText(text, maxW) {
  ctx.font = 'bold 12px "Courier New", monospace';
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; }
    else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function txtFit(s, x, y, maxW, o) {
  o = o || {};
  let size = o.size || 16;
  ctx.font = 'bold ' + size + 'px "Courier New", monospace';
  while (size > 8 && ctx.measureText(s).width > maxW) {
    size--;
    ctx.font = 'bold ' + size + 'px "Courier New", monospace';
  }
  const o2 = {};
  for (const k in o) o2[k] = o[k];
  o2.size = size;
  txt(s, x, y, o2);
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

// --- ambient background pieces (deterministic, render-only) -----------------
function drawRain(n, speed, alpha, slant) {
  ctx.strokeStyle = COL.rain;
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const sp = speed + (i % 5) * 1.3;
    const x = ((i * 61 + currentTick * sp) % (W + 80)) - 40;
    const y = ((i * 97 + currentTick * sp * 3.1) % (H + 60)) - 30;
    ctx.globalAlpha = alpha * (0.5 + (i % 3) * 0.22);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (slant || -0.35) * 10, y + 11 + (i % 3) * 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
function drawBgFallback(top, bottom, mid) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.55, mid || top); g.addColorStop(1, bottom);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function drawBg(name, fallbackTop, fallbackMid, fallbackBottom) {
  if (hasSpr(name)) {
    const img = SPR[name];
    ctx.drawImage(img, 0, 0);
  } else {
    drawBgFallback(fallbackTop, fallbackMid, fallbackBottom);
    // simple horizon so placeholder still reads as a station
    ctx.fillStyle = '#12202f'; ctx.fillRect(0, 400, W, 240);
    ctx.fillStyle = '#0a121c'; ctx.fillRect(0, 560, W, 80);
  }
}

// --- spell-card themed backdrop bits ---------------------------------------
function drawBigClock(cx, cy, angle, color, dim) {
  // outer ring
  ctx.globalAlpha = dim !== undefined ? dim : 0.55;
  ctx.strokeStyle = color; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 104, 0, TAU); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx, cy, 96, 0, TAU); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 88, cy + Math.sin(a) * 88);
    ctx.lineTo(cx + Math.cos(a) * 98, cy + Math.sin(a) * 98);
    ctx.stroke();
  }
  // hands: minute + hour (hour moves slowly with minute)
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle) * 78, cy + Math.sin(angle) * 78); ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(angle / 12 - 0.6) * 50, cy + Math.sin(angle / 12 - 0.6) * 50); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, TAU); ctx.fill();
}

function drawUmbrellaEmitter(x, y, tilt) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(-tilt * 0.28);
  // canopy (teal dome, flipped for the right corner)
  ctx.fillStyle = 'rgba(57,197,187,0.22)';
  ctx.strokeStyle = COL.teal; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 16, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = COL.cyan; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, 0);
  ctx.moveTo(-8, -13); ctx.lineTo(0, 0); ctx.moveTo(8, -13); ctx.lineTo(0, 0); ctx.stroke();
  ctx.fillStyle = COL.warm; ctx.beginPath(); ctx.arc(0, -17, 2, 0, TAU); ctx.fill();
  ctx.fillStyle = COL.ink;
  ctx.beginPath(); ctx.moveTo(0, -16); ctx.lineTo(0, -22); ctx.lineTo(4 * tilt, -24); ctx.strokeStyle = COL.steel; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

function drawBossBackdrop() {
  const key = ATTACKS[G.bossAtk].key;
  const t = G.bossT;
  // tint washes
  if (key === 's1') {
    ctx.fillStyle = 'rgba(255,160,60,0.07)'; ctx.fillRect(0, 0, W, H);
    let ht = t < 1440 ? t : (t < 1620 ? 1440 : 1440 + (t - 1620));
    drawBigClock(240, 255, -Math.PI / 2 + ht * 0.006, COL.warm, 0.4);
    if (t >= 1440 && t < 1620) txt('~ the clock stops ~', 240, 400, { size: 11, color: COL.warm, align: 'center', alpha: 0.85 });
  } else if (key === 's2') {
    ctx.fillStyle = 'rgba(80,150,220,0.08)'; ctx.fillRect(0, 0, W, H);
    const quiet = (t >= 840 && t < 1020);
    drawRain(quiet ? 14 : 44, 4.5, quiet ? 0.14 : 0.26, -0.35);
    if (quiet) { txt('~ the rain holds its breath ~', 240, 330, { size: 11, color: COL.pale, align: 'center', alpha: 0.75 }); }
    if (t >= 1020 && t < 1560) {
      // two umbrella-corner emitters tilted inward (the crossing lattice source)
      const sw = Math.sin(t * 0.04) * 3;
      drawUmbrellaEmitter(boss.x - 48, boss.y + 8 + sw, 1);
      drawUmbrellaEmitter(boss.x + 48, boss.y + 8 - sw, -1);
    }
  } else if (key === 'ns2' || (key === 's3' && t >= 660 && t < 1260)) {
    const sub = key === 's3' ? t - 660 : t;
    ctx.fillStyle = 'rgba(200,90,70,0.06)'; ctx.fillRect(0, 0, W, H);
    // crossing-gate rail at the top edge
    ctx.fillStyle = '#2a3d58'; ctx.fillRect(0, 22, W, 8);
    for (let i = 0; i < 16; i++) {
      ctx.fillStyle = (i % 2 === 0) ? COL.red : COL.cream;
      ctx.fillRect(i * 30 + 2, 23, 26, 6);
    }
    if (G.gateWarn > 0) {
      const blink = (G.gateWarn % 4 < 2);
      ctx.globalAlpha = blink ? 0.9 : 0.35;
      ctx.fillStyle = COL.warm; ctx.fillRect(0, 33, W, 3);
      txt('! CROSSING GATE !', 240, 52, { size: 10, color: COL.warm, align: 'center' });
      ctx.globalAlpha = 1;
    }
  } else if (key === 'ns3') {
    ctx.fillStyle = 'rgba(160,170,190,0.05)'; ctx.fillRect(0, 0, W, H);
    // telegraph the train tracks (lanes at y=465 / 540)
    ctx.strokeStyle = COL.fog; ctx.globalAlpha = 0.35; ctx.setLineDash([10, 8]); ctx.lineWidth = 1;
    for (const ly of [465, 540]) { ctx.beginPath(); ctx.moveTo(0, ly - 10); ctx.lineTo(W, ly - 10); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, ly + 10); ctx.lineTo(W, ly + 10); ctx.stroke(); }
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  } else if (key === 's3') {
    const crimson = t >= 2010 ? 0.1 : (t >= 1380 && t < 1920 ? 0.06 : 0.05);
    ctx.fillStyle = 'rgba(200,40,70,' + crimson + ')'; ctx.fillRect(0, 0, W, H);
    let ht = t < 540 ? t : (t < 660 ? 540 : (t < 1260 ? 540 : (t < 1380 ? 540 : (t < 1920 ? 1380 + (t - 1380) : (t < 2010 ? 1920 : 2010 + (t - 2010))))));
    drawBigClock(240, 255, -Math.PI / 2 + ht * (t >= 1380 ? 0.018 : 0.011), t >= 2010 ? COL.red : COL.warm, 0.42);
    if ((t >= 540 && t < 660) || (t >= 1260 && t < 1380) || (t >= 1920 && t < 2010)) {
      txt('~ the clock stops ~', 240, 400, { size: 11, color: COL.warm, align: 'center', alpha: 0.85 });
    }
  } else if (key === 'ns1') {
    ctx.fillStyle = 'rgba(57,197,187,0.04)'; ctx.fillRect(0, 0, W, H);
  }
}

function drawTrainWarnings() {
  for (const w of trainWarns) {
    const pulse = 0.45 + 0.55 * Math.abs(Math.sin(currentTick * 0.35));
    const ex = w.dir > 0 ? 10 : W - 10;
    ctx.globalAlpha = pulse;
    ctx.fillStyle = COL.warm;
    ctx.beginPath(); ctx.arc(ex, w.y, 9, 0, TAU); ctx.fill();
    ctx.globalAlpha = pulse * 0.35;
    ctx.fillStyle = COL.amber;
    ctx.beginPath();
    ctx.moveTo(ex, w.y - 12); ctx.lineTo(ex + w.dir * 70, w.y - 34); ctx.lineTo(ex + w.dir * 70, w.y + 34); ctx.lineTo(ex, w.y + 12);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    txt('!', ex - 2, w.y + 4, { size: 11, color: COL.ink, shadow: false });
  }
}

// --- world drawing ----------------------------------------------------------
function drawPlayerShots() {
  for (const s of pShots) {
    if (hasSpr('b_note')) drawSprite('b_note', s.x, s.y, { rot: 0 });
    else {
      ctx.fillStyle = COL.teal; ctx.fillRect(s.x - 2, s.y - 5, 4, 10);
      ctx.fillStyle = COL.cyan; ctx.fillRect(s.x - 1, s.y - 4, 2, 8);
    }
  }
}

function drawBullets() {
  const fallbackColor = { drop: COL.rain, rain: COL.cyan, tick: COL.warm, gear: COL.amber, rail: COL.mist, ticket: COL.pink, spark: COL.amber, bubble: COL.cyan, train: COL.steel };
  for (const b of bullets) {
    let alpha = 1, scale = 1;
    if (b.cleared) { alpha = Math.max(0, 1 - b.fade / 14); scale = 1 + b.fade * 0.05; if (alpha <= 0) continue; }
    const sprName = 'b_' + b.kind;
    if (b.kind === 'train') {
      if (hasSpr('train')) drawSprite('train', b.x, b.y, { alpha: alpha, flip: b.vx < 0 });
      else { ctx.globalAlpha = alpha; ctx.fillStyle = COL.steel; ctx.fillRect(b.x - 30, b.y - 8, 60, 16); ctx.fillStyle = COL.warm; ctx.fillRect(b.x - 30 * (b.vx > 0 ? 1 : -1), b.y - 3, 5, 6); ctx.globalAlpha = 1; }
      continue;
    }
    let rot = 0;
    if (b.kind === 'drop' || b.kind === 'rain' || b.kind === 'rail') rot = Math.atan2(b.vy, b.vx) - Math.PI / 2;
    else if (b.kind === 'ticket') rot = Math.atan2(b.vy, b.vx);
    else if (b.kind === 'gear') rot = b.age * 0.03 + b.rot;
    else if (b.kind === 'spark') rot = b.age * 0.07 + b.rot;
    else if (b.kind === 'tick') rot = b.age * 0.03;
    if (hasSpr(sprName)) drawSprite(sprName, b.x, b.y, { rot: rot, alpha: alpha, scale: scale });
    else {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(b.x, b.y, (b.r + 1.5) * scale, 0, TAU); ctx.fill();
      ctx.fillStyle = fallbackColor[b.kind] || COL.amber; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * scale * 0.9, 0, TAU); ctx.fill();
      ctx.fillStyle = COL.white; ctx.beginPath(); ctx.arc(b.x - b.r * 0.2, b.y - b.r * 0.2, Math.max(1, b.r * 0.35), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawSemaphoreArm(e) {
  const px = e.x, py = e.y - 10;
  const ex = px + Math.cos(e.angle) * 30, ey = py + Math.sin(e.angle) * 30;
  ctx.strokeStyle = COL.ink; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.strokeStyle = COL.amber; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey); ctx.stroke();
  ctx.lineCap = 'butt';
  const glow = 0.6 + 0.4 * Math.sin(e.t * 0.2);
  ctx.globalAlpha = glow;
  ctx.fillStyle = COL.warm; ctx.beginPath(); ctx.arc(ex, ey, 7, 0, TAU); ctx.fill();
  ctx.fillStyle = COL.white; ctx.beginPath(); ctx.arc(ex - 2, ey - 2, 2.5, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawEnemies() {
  for (const e of entities) {
    const flash = e.hitFlash > 0;
    if (flash) { try { ctx.filter = 'brightness(2.4)'; } catch (err) {} }
    switch (e.kind) {
      case 'pigeon': {
        const f = (Math.floor(e.anim / 6) % 2 === 0) ? 'pigeon0' : 'pigeon1';
        drawSprite(f, e.x, e.y, { flip: e.dir < 0, color: COL.pale, fbR: 11 });
        break;
      }
      case 'passenger': {
        const walking = (e.state !== 'act');
        const f = (walking && Math.floor(e.t / 8) % 2 === 1) ? 'passenger1' : 'passenger0';
        drawSprite(f, e.x, e.y, { flip: e.dir < 0, color: COL.rain, fbR: 15 });
        break;
      }
      case 'semaphore': {
        drawSprite('semaphore', e.x, e.y, { color: COL.steel, fbR: 16 });
        drawSemaphoreArm(e);
        break;
      }
      case 'clock': {
        drawSprite('clock_face', e.x, e.y, { color: COL.warm, fbR: 22 });
        // hands
        const hx = e.x, hy = e.y;
        ctx.strokeStyle = COL.ink; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(e.angle) * 20, hy + Math.sin(e.angle) * 20); ctx.stroke();
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + Math.cos(e.angle * 2 + 1.2) * 12, hy + Math.sin(e.angle * 2 + 1.2) * 12); ctx.stroke();
        ctx.lineCap = 'butt';
        ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(hx, hy, 3.5, 0, TAU); ctx.fill();
        ctx.fillStyle = COL.warm; ctx.beginPath(); ctx.arc(hx, hy, 2, 0, TAU); ctx.fill();
        break;
      }
      case 'luggage': {
        drawSprite('luggage', e.x, e.y + Math.sin(e.t * 0.3) * 1.2, { flip: e.dir < 0, color: COL.rust, fbR: 20 });
        if (e.ringFlash > 0) {
          ctx.globalAlpha = e.ringFlash / 8 * 0.5;
          ctx.strokeStyle = COL.cyan; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(e.x, e.y, 26 + (8 - e.ringFlash) * 2, 0, TAU); ctx.stroke();
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'gate': {
        drawSprite('gate', e.x, e.y + (e.state === 'act' && e.colT % 106 < 72 && e.colT % 6 < 2 ? 2 : 0), { color: COL.pink, fbR: 16 });
        break;
      }
      case 'cloud': {
        const f = (Math.floor(e.anim / 22) % 2 === 0) ? 'cloud0' : 'cloud1';
        drawSprite(f, e.x, e.y, { color: COL.mist, fbR: 28 });
        break;
      }
      case 'crane': {
        const f = (Math.floor(e.anim / 7) % 2 === 0) ? 'crane0' : 'crane1';
        const rot = Math.atan2(e.vy, e.vx);
        drawSprite(f, e.x, e.y, { rot: rot, color: COL.cream, fbR: 11 });
        break;
      }
      case 'teto': {
        const f = (Math.floor(e.anim / 9) % 2 === 0) ? 'teto0' : 'teto1';
        drawSprite(f, e.x, e.y, { color: COL.red, fbR: 24 });
        // drill hair sparkle indicator
        if (e.state === 'act') {
          const a = e.angle;
          ctx.strokeStyle = COL.pink; ctx.globalAlpha = 0.55; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a + Math.PI) * 26, e.y + Math.sin(a + Math.PI) * 26); ctx.stroke();
          ctx.globalAlpha = 1;
        }
        break;
      }
      default:
        drawSprite('enemy', e.x, e.y, { color: COL.amber, fbR: 12 });
    }
    if (flash) { try { ctx.filter = 'none'; } catch (err) {} }
    // small HP pip bar for tough enemies
    if (e.maxHp >= 60 && e.hp < e.maxHp && e.hp > 0) {
      const w = 22;
      ctx.fillStyle = COL.ink; ctx.fillRect(e.x - w / 2 - 1, e.y - (e.hitR || 16) - 11, w + 2, 4);
      ctx.fillStyle = e.hp / e.maxHp > 0.4 ? COL.amber : COL.red;
      ctx.fillRect(e.x - w / 2, e.y - (e.hitR || 16) - 10, Math.max(1, Math.round(w * e.hp / e.maxHp)), 2);
    }
  }
}

function drawBoss() {
  if (!boss.visible) return;
  const key = ATTACKS[G.bossAtk] ? ATTACKS[G.bossAtk].key : 'ns1';
  const t = G.bossT;
  // shadow / aura
  ctx.globalAlpha = 0.28; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(boss.x, boss.y + 36, 26, 7, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  // spell aura ring behind the Conductor
  if (G.mode === 'boss' && G.declareT <= 0) {
    const pulse = 0.5 + 0.3 * Math.sin(currentTick * 0.1);
    ctx.strokeStyle = ATTACKS[G.bossAtk].spell ? COL.warm : COL.teal;
    ctx.globalAlpha = pulse * 0.5; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(boss.x, boss.y + 2, 34 + Math.sin(currentTick * 0.07) * 3, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // orbiting gears during the gear phases (match emitter positions)
  function orbitGear(ang, sign) {
    const ex = boss.x + Math.cos(ang) * 64, ey = boss.y + 6 + Math.sin(ang) * 40;
    drawSprite('gear_orb', ex, ey, { rot: ang * 2, color: COL.amber, fbR: 10 });
    return [ex, ey];
  }
  if (G.mode === 'boss' && G.declareT <= 0) {
    if (key === 's1' && t >= 960 && t < 1440) { const tc = t - 960; orbitGear(tc * 0.028, 1); orbitGear(tc * 0.028 + Math.PI, 2); }
    if (key === 's3' && t >= 1380 && t < 1920) { const tc = t - 1380; orbitGear(tc * 0.03, 1); orbitGear(tc * 0.03 + Math.PI, 2); }
  }
  let sprName = 'miku0';
  const beat = Math.floor(currentTick / 16) % 2;
  if (G.declareT > 0) sprName = 'miku_cast';
  else if (key === 's2') sprName = 'miku_umb';
  else if (ATTACKS[G.bossAtk] && ATTACKS[G.bossAtk].spell) sprName = (beat === 0) ? 'miku_cast' : 'miku1';
  else sprName = beat === 0 ? 'miku0' : 'miku1';
  const flash = boss.hitFlash > 0;
  if (flash) { try { ctx.filter = 'brightness(2.4)'; } catch (err) {} }
  drawSprite(sprName, boss.x, boss.y + Math.sin(currentTick * 0.08) * 2, { color: COL.teal, fbR: 24 });
  if (flash) { try { ctx.filter = 'none'; } catch (err) {} }
}

function drawPlayer() {
  if (player.alive === false) return;
  if (G.mode === 'clean') return;
  const blink = player.invuln > 0 && Math.floor(currentTick / 4) % 2 === 0;
  const alpha = blink ? 0.45 : 1;
  const bob = Math.sin(currentTick * 0.11) * 1.4;
  // shadow
  ctx.globalAlpha = 0.3; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(player.x, player.y + 15, 11, 4, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;
  // sprite (drawn UNDER enemy bullets; the hitbox dot is drawn later on top)
  if (hasSpr('yuki_idle')) drawSprite('yuki_idle', player.x, player.y + bob - 2, { alpha: alpha, color: COL.cream, fbR: 10 });
  else {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COL.cream; ctx.fillRect(player.x - 6, player.y - 12, 12, 16);
    ctx.fillStyle = COL.ink; ctx.fillRect(player.x - 6, player.y + 4, 12, 8);
    ctx.fillStyle = COL.red; ctx.fillRect(player.x - 2, player.y - 10, 4, 4);
    ctx.globalAlpha = 1;
  }
  // invulnerability shield shimmer
  if (player.invuln > 0) {
    ctx.globalAlpha = 0.35 + 0.2 * Math.sin(currentTick * 0.4);
    ctx.strokeStyle = COL.cyan; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(player.x, player.y, 17, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function drawPlayerHitbox() {
  if (player.alive === false) return;
  // Always-visible hitbox: red rim + white core, on TOP of bullets so it is never hidden.
  ctx.fillStyle = COL.ink; ctx.beginPath(); ctx.arc(player.x, player.y, 4.6, 0, TAU); ctx.fill();
  ctx.fillStyle = COL.red; ctx.beginPath(); ctx.arc(player.x, player.y, 3.6, 0, TAU); ctx.fill();
  ctx.fillStyle = COL.white; ctx.beginPath(); ctx.arc(player.x, player.y, 1.9, 0, TAU); ctx.fill();
  if (player.focus) {
    const r = 13 + Math.sin(currentTick * 0.2) * 1.6;
    ctx.strokeStyle = COL.warm; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(player.x, player.y, r, 0, TAU); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = currentTick * 0.06 + i * Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(player.x + Math.cos(a) * (r - 3), player.y + Math.sin(a) * (r - 3));
      ctx.lineTo(player.x + Math.cos(a) * (r + 3), player.y + Math.sin(a) * (r + 3)); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}

function drawFloaters() {
  for (const f of floaters) {
    const a = Math.min(1, f.life / 16);
    txt(f.text, f.x, f.y, { size: 10, color: f.color, align: 'center', alpha: a });
  }
}

// --- HUD -------------------------------------------------------------------
function drawHeart(x, y, full) {
  if (hasSpr(full ? 'icon_heart' : 'icon_heart_empty')) { drawSprite(full ? 'icon_heart' : 'icon_heart_empty', x + 7, y - 5); return; }
  ctx.fillStyle = full ? COL.red : '#3a2630';
  ctx.beginPath(); ctx.arc(x + 3, y - 3, 3.2, 0, TAU); ctx.arc(x + 9, y - 3, 3.2, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 0.2, y - 1); ctx.lineTo(x + 6, y + 7); ctx.lineTo(x + 12.2, y - 1); ctx.fill();
  if (full) { ctx.fillStyle = COL.pink; ctx.fillRect(x + 2, y - 4, 2, 2); }
}
function drawBombIcon(x, y, full) {
  if (hasSpr(full ? 'icon_bomb' : 'icon_bomb_empty')) { drawSprite(full ? 'icon_bomb' : 'icon_bomb_empty', x + 6, y - 5); return; }
  ctx.fillStyle = full ? COL.warm : '#3a3226';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const r = i % 2 === 0 ? 6 : 2.8;
    const px = x + 6 + Math.cos(a) * r, py = y - 5 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}

function fmtTime(ticks) {
  const s = Math.max(0, Math.floor(ticks / 60));
  const m = Math.floor(s / 60);
  const ss = s % 60;
  return m + ':' + (ss < 10 ? '0' : '') + ss;
}

function drawHUD() {
  const inBoss = (G.mode === 'boss');
  // top strip
  ctx.fillStyle = 'rgba(8,12,22,0.82)'; ctx.fillRect(0, 0, W, 34);
  ctx.fillStyle = 'rgba(255,209,122,0.35)'; ctx.fillRect(0, 33, W, 1);
  // lives + bombs
  for (let i = 0; i < 3; i++) drawHeart(8 + i * 17, 10, i < player.lives);
  for (let i = 0; i < 3; i++) drawBombIcon(68 + i * 14, 10, i < player.bombs);
  txt('SCORE ' + String(G.score).padStart(7, '0'), 8, 30, { size: 9, color: COL.pale });
  txt('GRAZE ' + String(G.graze).padStart(3, '0'), 116, 30, { size: 9, color: COL.light || COL.pale });
  // right: time / countdown
  if (inBoss) {
    const info = ATTACKS[G.bossAtk];
    const remain = Math.max(0, info.timeout - G.bossT);
    txt('SPELL TIME', 472, 12, { size: 8, color: COL.pale, align: 'right' });
    txt(fmtTime(remain), 472, 29, { size: 14, color: remain < 600 ? COL.warm : COL.cream, align: 'right' });
    // boss name / phase pips / HP bar
    txt('HATSUNE MIKU · THE 5:00 CONDUCTOR', 10, 47, { size: 9, color: COL.teal });
    for (let i = 0; i < 6; i++) {
      const done = i < G.bossAtk || (i === G.bossAtk && G.declareT <= 0 && false);
      const cur = i === G.bossAtk;
      const cx = 258 + i * 14, cy = 44;
      ctx.fillStyle = cur ? (ATTACKS[i].spell ? COL.warm : COL.teal) : (i < G.bossAtk ? COL.mist : COL.navy2);
      ctx.beginPath();
      if (ATTACKS[i].spell) { // star pip
        for (let k = 0; k < 8; k++) { const a = -Math.PI / 2 + k * Math.PI / 4, r = k % 2 === 0 ? 4.6 : 2.2; if (k === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      } else { ctx.arc(cx, cy, 3.4, 0, TAU); }
      ctx.closePath(); ctx.fill();
    }
    // HP bar
    ctx.fillStyle = COL.ink; ctx.fillRect(9, 52 - 1, 462, 13);
    ctx.fillStyle = '#141b2b'; ctx.fillRect(10, 53, 460, 10);
    const frac = Math.max(0, boss.hp / boss.maxHp);
    const grad = ctx.createLinearGradient(10, 0, 470, 0);
    if (info.spell) { grad.addColorStop(0, COL.warm); grad.addColorStop(1, COL.red); }
    else { grad.addColorStop(0, COL.teal); grad.addColorStop(0.7, COL.rain); grad.addColorStop(1, COL.warm); }
    ctx.fillStyle = grad; ctx.fillRect(11, 54, Math.round(458 * frac), 8);
    ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(11, 54, Math.round(458 * frac), 2);
    ctx.strokeStyle = COL.pale; ctx.lineWidth = 1; ctx.strokeRect(10.5, 53.5, 459, 9);
    txt(Math.ceil(boss.hp) + ' / ' + boss.maxHp, 470, 47, { size: 8, color: COL.pale, align: 'right' });
    // attack name banner (dark strip keeps it readable over bullets)
    if (G.declareT <= 0) {
      const nm = info.name;
      ctx.fillStyle = 'rgba(6,9,16,0.62)'; ctx.fillRect(46, 71, 388, 19);
      ctx.fillStyle = info.spell ? 'rgba(255,159,67,0.5)' : 'rgba(57,197,187,0.4)';
      ctx.fillRect(46, 71, 388, 1); ctx.fillRect(46, 89, 388, 1);
      if (info.spell) {
        txt(nm, 240, 85, { size: 13, color: COL.warm, align: 'center' });
      } else {
        txt('~ ' + nm + ' ~', 240, 85, { size: 11, color: COL.cream, align: 'center' });
      }
    }
  } else {
    txt('TIME ' + fmtTime(stageTime), 472, 22, { size: 13, color: COL.cream, align: 'right' });
    txt('STAGE', 472, 32, { size: 8, color: COL.pale, align: 'right' });
    // wave name + progress
    const wi = Math.min(WAVES.length - 1, Math.floor(stageTime / WAVE_LEN));
    txt('WAVE ' + (wi + 1) + ' / 10', 240, 47, { size: 10, color: COL.teal, align: 'center' });
    txt(WAVE_NAMES[wi], 240, 60, { size: 11, color: COL.cream, align: 'center' });
    // wave progress (10 pips)
    for (let i = 0; i < 10; i++) {
      const cx = 240 - 45 + i * 10;
      ctx.fillStyle = i < wi ? COL.mist : (i === wi ? COL.teal : COL.navy2);
      ctx.fillRect(cx - 3, 66, 6, 3);
    }
    // wave timer bar
    const prog = (stageTime % WAVE_LEN) / WAVE_LEN;
    ctx.fillStyle = '#141b2b'; ctx.fillRect(10, 73, 460, 3);
    ctx.fillStyle = COL.teal2; ctx.fillRect(10, 73, Math.round(460 * prog), 3);
  }
  if (audioMuted) txt('MUTED (M)', 240, 92, { size: 8, color: COL.mist, align: 'center' });
}

// --- dialogue --------------------------------------------------------------
function drawDialogue() {
  const d = dialogueState;
  const line = d.lines[d.lineIndex];
  ctx.fillStyle = 'rgba(6,9,16,0.62)'; ctx.fillRect(0, 0, W, H);
  // dialogue box
  const bx = 14, by = 424, bw = 452, bh = 196;
  ctx.fillStyle = 'rgba(10,16,28,0.93)'; ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = COL.cream; ctx.lineWidth = 2; ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
  ctx.strokeStyle = COL.teal2; ctx.lineWidth = 1; ctx.strokeRect(bx + 4.5, by + 4.5, bw - 9, bh - 9);
  // name plate
  const isYuki = line.who === 'yuki';
  const plateX = isYuki ? bx + 108 : bx + bw - 108 - 132;
  ctx.fillStyle = isYuki ? COL.red : COL.teal3;
  ctx.fillRect(plateX, by - 14, 132, 22);
  ctx.strokeStyle = isYuki ? COL.cream : COL.teal; ctx.lineWidth = 1; ctx.strokeRect(plateX + 0.5, by - 13.5, 131, 21);
  txt(line.name, plateX + 66, by + 2, { size: 11, color: COL.cream, align: 'center' });
  // portrait
  const portraitName = line.who === 'yuki' ? 'portrait_yuki' : 'portrait_miku';
  const px = isYuki ? bx + 20 : bx + bw - 104;
  const py = by + 22;
  ctx.fillStyle = isYuki ? 'rgba(80,30,40,0.65)' : 'rgba(20,70,72,0.65)';
  ctx.fillRect(px, py, 84, 104);
  ctx.strokeStyle = isYuki ? COL.red : COL.teal; ctx.strokeRect(px + 0.5, py + 0.5, 83, 103);
  if (hasSpr(portraitName)) drawSprite(portraitName, px + 42, py + 52);
  else {
    ctx.fillStyle = isYuki ? COL.cream : COL.teal;
    ctx.beginPath(); ctx.arc(px + 42, py + 40, 22, 0, TAU); ctx.fill();
    ctx.fillStyle = COL.ink; ctx.fillRect(px + 20, py + 62, 44, 30);
  }
  // text
  const tx = isYuki ? bx + 118 : bx + 20;
  const maxW = 314;
  const shown = line.text.slice(0, Math.floor(d.chars));
  const lines = wrapText(shown, maxW);
  for (let i = 0; i < lines.length && i < 6; i++) {
    txt(lines[i], tx, by + 46 + i * 21, { size: 12, color: COL.cream, bold: true });
  }
  // prompt + progress
  if (d.done) {
    const blink = Math.floor(currentTick / 20) % 2 === 0;
    if (blink) txt('▼', bx + bw - 26, by + bh - 22, { size: 12, color: COL.warm });
  }
  txt((d.lineIndex + 1) + ' / ' + d.lines.length, bx + 16, by + bh - 14, { size: 9, color: COL.pale });
  txt('Z / SPACE : next line', bx + bw - 14, by + bh - 14, { size: 9, color: COL.pale, align: 'right' });
}

// --- boss declaration card -------------------------------------------------
function drawDeclaration() {
  const info = G.declareInfo;
  if (!info) return;
  const total = G.declareTotal || 1;
  const el = total - G.declareT;
  const inn = Math.min(1, el / 12);
  const cy = 300;
  if (info.spell) {
    ctx.fillStyle = 'rgba(8,10,18,0.72)'; ctx.fillRect(0, cy - 62, W, 124);
    ctx.fillStyle = COL.warm; ctx.fillRect(0, cy - 62, W, 2); ctx.fillRect(0, cy + 60, W, 2);
    ctx.fillStyle = 'rgba(255,159,67,0.14)'; ctx.fillRect(0, cy - 58, W, 116);
    // sliding reveal from right
    const off = (1 - inn) * 60;
    if (hasSpr('portrait_miku')) drawSprite('portrait_miku', 60 - off, cy + 2);
    txt('SPELL CARD', 104 - off, cy - 26, { size: 11, color: COL.warm });
    txtFit(info.name, 104 - off, cy + 4, 360, { size: 18, color: COL.cream });
    txt('Declared by Hatsune Miku · ' + (info.index + 1) + ' / 6', 104 - off, cy + 30, { size: 10, color: COL.pale });
    // tiny card icon
    ctx.strokeStyle = COL.warm; ctx.lineWidth = 2;
    ctx.strokeRect(22 - off, cy - 32, 0, 0);
    ctx.fillStyle = 'rgba(255,209,122,' + (0.4 + 0.3 * Math.sin(currentTick * 0.3)) + ')';
    ctx.fillRect(18 - off, cy - 42, 4, 84);
  } else {
    const off = (1 - inn) * 40;
    ctx.fillStyle = 'rgba(8,12,22,0.7)'; ctx.fillRect(0, cy - 26, W, 52);
    ctx.fillStyle = COL.teal; ctx.fillRect(0, cy - 26, W, 1); ctx.fillRect(0, cy + 25, W, 1);
    txt('NONSPELL · ' + info.name, 240 + off, cy + 4, { size: 14, color: COL.cream, align: 'center' });
  }
}

function drawBossHUD() {
  if (G.declareT > 0) drawDeclaration();
}

// --- title / clear / game over / pause -------------------------------------
function drawTitle() {
  drawBg('bg_title', '#101c30', '#1a2a44', '#0a101c');
  drawRain(60, 3.2, 0.26, -0.35);
  const t = G.titleT;
  const pulse = 0.5 + 0.5 * Math.sin(t * 0.05);
  ctx.font = 'bold 48px "Courier New", monospace';
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#05070c'; ctx.fillText('LAGTRAIN', 244, 113);
  ctx.fillStyle = COL.teal; ctx.fillText('LAGTRAIN', 243, 111);
  ctx.fillStyle = COL.teal3; ctx.fillText('LAGTRAIN', 238, 108);
  const logoGrad = ctx.createLinearGradient(0, 70, 0, 116);
  logoGrad.addColorStop(0, COL.white); logoGrad.addColorStop(0.45, COL.cream); logoGrad.addColorStop(0.72, COL.warm); logoGrad.addColorStop(1, COL.amber);
  ctx.fillStyle = logoGrad; ctx.fillText('LAGTRAIN', 240, 108);
  txt('The 5:00 That Never Comes', 240, 136, { size: 15, color: COL.cream, align: 'center' });
  txt('— a station frozen in the rain —', 240, 156, { size: 10, color: COL.pale, align: 'center' });
  // start prompt over the horizon band (gently pulsing, never hidden)
  ctx.fillStyle = 'rgba(6,9,16,0.72)'; ctx.fillRect(104, 280, 272, 26);
  ctx.fillStyle = 'rgba(255,209,122,0.5)'; ctx.fillRect(104, 280, 272, 1); ctx.fillRect(104, 305, 272, 1);
  const pa = 0.72 + 0.28 * pulse;
  txt('PRESS  Z  or  SPACE  TO BOARD', 240, 297, { size: 14, color: COL.cream, align: 'center', alpha: pa });
  // compact controls strip over the rails
  ctx.fillStyle = 'rgba(6,9,16,0.78)'; ctx.fillRect(0, 596, W, 44);
  ctx.fillStyle = 'rgba(255,209,122,0.35)'; ctx.fillRect(0, 596, W, 1);
  txt('Arrows/WASD move · Z/Space shoot · Shift focus · X bomb · B boss practice', 240, 612, { size: 10, color: COL.cream, align: 'center' });
  txt('Z advance dialogue · P pause · M mute · R refresh', 240, 627, { size: 10, color: COL.cream, align: 'center' });
  txt('Kaai Yuki  ×  Hatsune Miku · seed 42 · ds1214cascade · inspired by "Lagtrain" (Inabakumori)', 240, 590, { size: 8, color: COL.pale, align: 'center' });
}

function drawClear() {
  drawBg('bg_clear', '#2a3d58', '#4a5a6e', '#1a2230');
  drawRain(16, 2.4, 0.10, -0.3);
  ctx.fillStyle = 'rgba(8,12,22,0.30)'; ctx.fillRect(0, 0, W, H);
  const t = G.clearT;
  txt('STAGE CLEARED', 241, 93, { size: 34, color: COL.ink, align: 'center' });
  txt('STAGE CLEARED', 240, 90, { size: 34, color: COL.warm, align: 'center' });
  txt(G.practice ? 'Boss practice cleared — the 5:00 train finally arrives.' : 'The 5:00 train finally arrives.', 240, 120, { size: 13, color: COL.cream, align: 'center' });
  ctx.fillStyle = 'rgba(10,16,28,0.90)'; ctx.fillRect(86, 300, 308, 196);
  ctx.strokeStyle = COL.cream; ctx.lineWidth = 2; ctx.strokeRect(86.5, 300.5, 307, 195);
  ctx.strokeStyle = COL.teal2; ctx.lineWidth = 1; ctx.strokeRect(90.5, 304.5, 299, 187);
  const captured = G.attacksCaptured;
  const lines = [
    ['TIME', fmtTime(G.clearTicks) + '  (' + G.clearTicks + ' tk)'],
    ['SCORE', String(G.score)],
    ['GRAZE', String(G.graze)],
    ['SPELLS CAPTURED', captured + ' / 6'],
    ['MISSES', String(G.deaths)],
    ['BOMBS USED', String(G.bombsUsed)],
  ];
  for (let i = 0; i < lines.length; i++) {
    txt(lines[i][0], 104, 326 + i * 25, { size: 11, color: COL.pale });
    txt(lines[i][1], 376, 326 + i * 25, { size: 12, color: i === 3 ? COL.warm : COL.cream, align: 'right' });
  }
  ctx.fillStyle = 'rgba(6,9,16,0.72)'; ctx.fillRect(96, 508, 288, 44);
  const cpa = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * 0.12));
  txt('PRESS  R  /  REFRESH  TO RIDE AGAIN', 240, 523, { size: 12, color: COL.cream, align: 'center', alpha: cpa });
  txt('♪ thank you for riding the Lagtrain ♪', 240, 544, { size: 10, color: COL.pale, align: 'center' });
}

function drawGameOver() {
  drawBg('bg_over', '#0a0f1c', '#141b2b', '#05070c');
  drawRain(30, 3.5, 0.16, -0.4);
  ctx.fillStyle = 'rgba(40,6,12,0.55)'; ctx.fillRect(0, 0, W, H);
  const t = G.overT;
  txt('GAME OVER', 242, 242, { size: 40, color: '#05070c', align: 'center' });
  txt('GAME OVER', 240, 240, { size: 40, color: COL.red, align: 'center' });
  txt('The clock is still stuck at 5:00...', 240, 272, { size: 13, color: COL.cream, align: 'center' });
  txt('"The last train never comes. Won\'t you wait with me a little longer?"', 240, 296, { size: 10, color: COL.pale, align: 'center' });
  ctx.fillStyle = 'rgba(10,16,28,0.85)'; ctx.fillRect(110, 330, 260, 90);
  ctx.strokeStyle = COL.red; ctx.strokeRect(110.5, 330.5, 259, 89);
  txt('SCORE  ' + G.score, 240, 354, { size: 12, color: COL.cream, align: 'center' });
  txt('REACHED  ' + fmtTime(stageTime), 240, 376, { size: 12, color: COL.cream, align: 'center' });
  txt('GRAZE  ' + G.graze, 240, 398, { size: 12, color: COL.pale, align: 'center' });
  ctx.fillStyle = 'rgba(6,9,16,0.72)'; ctx.fillRect(104, 448, 272, 26);
  const gpa = 0.72 + 0.28 * (0.5 + 0.5 * Math.sin(t * 0.12));
  txt('PRESS  R  /  REFRESH  TO TRY AGAIN', 240, 465, { size: 12, color: COL.cream, align: 'center', alpha: gpa });
}

function drawPause() {
  ctx.fillStyle = 'rgba(5,8,14,0.62)'; ctx.fillRect(0, 0, W, H);
  txt('PAUSED', 240, 300, { size: 32, color: COL.warm, align: 'center' });
  txt('P · resume      R · refresh      M · ' + (audioMuted ? 'unmute' : 'mute'), 240, 334, { size: 11, color: COL.cream, align: 'center' });
}

// --- master render ---------------------------------------------------------
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, W, H);

  if (G.mode === 'title') {
    drawTitle();
    if (typeof audioPump === 'function') audioPump();
    return;
  }
  if (G.mode === 'clear') {
    drawClear();
    if (typeof audioPump === 'function') audioPump();
    return;
  }
  if (G.mode === 'gameover') {
    drawGameOver();
    if (typeof audioPump === 'function') audioPump();
    return;
  }

  // world with screen-shake
  ctx.save();
  if (G.shake > 0) {
    ctx.translate(Math.sin(currentTick * 1.7) * G.shake * 0.6, Math.cos(currentTick * 2.3) * G.shake * 0.4);
  }
  if (G.mode === 'dialogue') {
    drawBg('bg_station', '#16283c', '#243a50', '#0c1420');
    drawRain(40, 3.4, 0.2, -0.35);
    drawPlayer();
    drawBullets();
    drawParticles();
    ctx.restore();
    drawDialogue();
    if (typeof audioPump === 'function') audioPump();
    return;
  }
  if (G.mode === 'boss') {
    drawBg('bg_boss', '#141b2b', '#2a3345', '#0b0e17');
    drawBossBackdrop();
    drawRain(22, 3.0, 0.12, -0.35);
  } else {
    drawBg('bg_station', '#16283c', '#243a50', '#0c1420');
    drawRain(46, 3.4, 0.22, -0.35);
  }
  drawTrainWarnings();
  drawEnemies();
  if (G.mode === 'boss') drawBoss();
  drawPlayerShots();
  drawPlayer();
  drawBullets();
  drawPlayerHitbox();
  drawParticles();
  drawFloaters();
  ctx.restore();

  // screen flashes
  if (G.hitFlash > 0) {
    ctx.fillStyle = 'rgba(217,79,92,' + (G.hitFlash / 26 * 0.35) + ')'; ctx.fillRect(0, 0, W, H);
  }
  if (G.bombFlash > 0) {
    ctx.fillStyle = 'rgba(255,209,122,' + (G.bombFlash / 30 * 0.3) + ')'; ctx.fillRect(0, 0, W, H);
  }
  // hud + overlays
  drawHUD();
  if (G.mode === 'boss') drawBossHUD();
  if (isPaused) drawPause();
  if (typeof audioPump === 'function') audioPump();
}
