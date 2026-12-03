
// ============================================================================
//  RENDER
// ============================================================================
const F_SERIF = "Georgia, 'Times New Roman', serif";
const F_MONO = "'Courier New', monospace";
const F_SANS = "'Segoe UI', system-ui, sans-serif";

function drawSprite(key, x, y, sc, rot, alpha) {
  const im = IMG[key];
  if (!im || !im.width) return;
  const w = im.width * sc, h = im.height * sc;
  if (rot || alpha !== undefined) {
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    ctx.restore();
  } else {
    ctx.drawImage(im, x - w / 2, y - h / 2, w, h);
  }
}

function wrapText(text, maxW, font) {
  ctx.font = font;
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

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------------------------------------------------------- background
function drawBackground() {
  ctx.drawImage(IMG.bg, 0, 0, W, H);
  const off = (currentTick * 0.5) % 800;
  ctx.globalAlpha = 0.62;
  ctx.drawImage(IMG.bg_near, 0, off - 800, W, 800);
  ctx.drawImage(IMG.bg_near, 0, off, W, 800);
  ctx.globalAlpha = 1;

  const g = ctx.createRadialGradient(W / 2, H * 0.55, 120, W / 2, H * 0.55, 430);
  g.addColorStop(0, 'rgba(8,6,20,0)');
  g.addColorStop(1, 'rgba(6,4,16,0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const bossGlow = boss.active ? 0.5 : 0.22;
  const gb = ctx.createRadialGradient(boss.active ? boss.x : 240, boss.active ? boss.y : 140, 20,
    boss.active ? boss.x : 240, boss.active ? boss.y : 140, 260);
  gb.addColorStop(0, `rgba(255,200,150,${0.10 * bossGlow})`);
  gb.addColorStop(1, 'rgba(255,180,140,0)');
  ctx.fillStyle = gb;
  ctx.fillRect(0, 0, W, H);

  ctx.globalAlpha = 1;
  for (const d of decor) {
    const im = IMG.b_petal;
    if (!im || !im.width) break;
    ctx.save();
    ctx.globalAlpha = d.a;
    ctx.translate(d.x, d.y);
    ctx.rotate(d.rot);
    ctx.drawImage(im, -im.width * d.sz / 2, -im.height * d.sz / 2, im.width * d.sz, im.height * d.sz);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------- entities
function drawEnemies() {
  for (const e of enemies) {
    const im = IMG[e.tex];
    if (!im || !im.width) continue;
    const w = im.width * e.sc, h = im.height * e.sc;
    ctx.save();
    ctx.translate(e.x, e.y);
    if (e.rot) ctx.rotate(e.rot);
    ctx.globalAlpha = 0.32;
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.36, w * 0.34, h * 0.10, 0, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.drawImage(im, -w / 2, -h / 2, w, h);
    if (e.flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.55 * (e.flash / 3);
      ctx.drawImage(im, -w / 2, -h / 2, w, h);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (e.maxHp >= 100 && e.hp < e.maxHp) {
      const bw = w * 0.72;
      ctx.fillStyle = 'rgba(10,8,18,0.75)';
      ctx.fillRect(e.x - bw / 2, e.y + h / 2 + 3, bw, 3);
      ctx.fillStyle = '#d8574c';
      ctx.fillRect(e.x - bw / 2, e.y + h / 2 + 3, bw * Math.max(0, e.hp / e.maxHp), 3);
    }
  }
}

let glowSprite = null;

function makeGlow() {
  const c = document.createElement('canvas');
  c.width = 48; c.height = 48;
  const g = c.getContext('2d');
  const rg = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  rg.addColorStop(0, 'rgba(255,248,220,0.95)');
  rg.addColorStop(0.28, 'rgba(255,214,150,0.55)');
  rg.addColorStop(0.62, 'rgba(255,180,110,0.16)');
  rg.addColorStop(1, 'rgba(255,170,100,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, 48, 48);
  return c;
}

function drawShots() {
  if (!glowSprite) glowSprite = makeGlow();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of shots) {
    const sz = s.big ? 34 : 26;
    ctx.drawImage(glowSprite, s.x - sz / 2, s.y - sz / 2, sz, sz);
    ctx.fillStyle = '#fffaf0';
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.r * 0.5, s.r * 1.6, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function drawBullets() {
  for (const b of bullets) {
    const t = BT[b.tex];
    const im = IMG[t.img];
    if (!im || !im.width) continue;
    if (b.rot) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.rot);
      ctx.drawImage(im, -im.width / 2, -im.height / 2);
      ctx.restore();
    } else {
      ctx.drawImage(im, b.x - im.width / 2, b.y - im.height / 2);
    }
  }
}

function drawPlayerBody() {
  const foc = !!keys['shift'];
  const blink = player.invuln > 0 && Math.floor(currentTick / 3) % 2 === 0;
  const bodyAlpha = blink ? 0.34 : 1;

  const g = ctx.createRadialGradient(player.x, player.y, 2, player.x, player.y, 40);
  g.addColorStop(0, 'rgba(255,230,170,0.20)');
  g.addColorStop(1, 'rgba(255,210,140,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(player.x, player.y, 40, 0, TAU);
  ctx.fill();

  if (!blink) {
    ctx.save();
    ctx.translate(player.x, player.y + 22);
    ctx.rotate(Math.sin(currentTick * 0.06) * 0.03);
    drawSprite('player_rin', 0, 0, 0.72, 0, bodyAlpha);
    ctx.restore();
  }
}

function drawHitbox() {
  const foc = !!keys['shift'];
  if (player.invuln > 0) {
    ctx.strokeStyle = 'rgba(190,240,255,0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 15, currentTick * 0.14, currentTick * 0.14 + TAU * 0.72);
    ctx.stroke();
  }
  if (foc) {
    ctx.strokeStyle = 'rgba(255,236,190,0.75)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 20, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(246,179,196,0.55)';
    ctx.beginPath();
    ctx.arc(player.x, player.y, 26, currentTick * 0.05, currentTick * 0.05 + 2.2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(player.x, player.y, 26, currentTick * 0.05 + Math.PI, currentTick * 0.05 + Math.PI + 2.2);
    ctx.stroke();
  }

  ctx.fillStyle = '#fff6e2';
  ctx.beginPath();
  ctx.arc(player.x, player.y, 3.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(214,58,52,0.95)';
  ctx.beginPath();
  ctx.arc(player.x, player.y, 1.7, 0, TAU);
  ctx.fill();
}

function drawBoss() {
  const b = boss;
  const auraCol = b.spell ? '255,206,120' : '214,84,72';
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = `rgba(${auraCol},0.5)`;
  ctx.lineWidth = 1.2;
  for (let r = 0; r < 3; r++) {
    const rad = 46 + r * 16 + Math.sin(currentTick * 0.03 + r) * 3;
    ctx.beginPath();
    ctx.arc(0, 0, rad, bossAng * (r % 2 ? -1 : 1) + r, bossAng * (r % 2 ? -1 : 1) + r + 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, rad, bossAng * (r % 2 ? -1 : 1) + r + Math.PI, bossAng * (r % 2 ? -1 : 1) + r + Math.PI + 1.9);
    ctx.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const a = bossAng + i * TAU / 8;
    const rad = 74 + Math.sin(currentTick * 0.05 + i) * 5;
    drawSprite('b_petal', Math.cos(a) * rad, Math.sin(a) * rad * 0.9, 0.85, a + Math.PI / 2, 0.5);
  }
  ctx.restore();

  const halo = ctx.createRadialGradient(b.x, b.y + 26, 8, b.x, b.y + 26, 108);
  halo.addColorStop(0, b.spell ? 'rgba(44,16,26,0.72)' : 'rgba(26,14,34,0.66)');
  halo.addColorStop(1, 'rgba(20,10,30,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(b.x, b.y + 26, 108, 0, TAU);
  ctx.fill();

  if (b.trail && b.trail.length > 2) {
    ctx.lineCap = 'round';
    for (let i = 1; i < b.trail.length; i++) {
      const a = i / b.trail.length;
      ctx.strokeStyle = `rgba(184,252,246,${a * 0.42})`;
      ctx.lineWidth = a * 15 + 1.5;
      ctx.beginPath();
      ctx.moveTo(b.trail[i - 1].x, b.trail[i - 1].y);
      ctx.lineTo(b.trail[i].x, b.trail[i].y);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  ctx.save();
  ctx.translate(b.x, b.y + 34);
  ctx.rotate(Math.sin(currentTick * 0.02) * 0.025);
  drawSprite('boss_miku', 0, 0, 0.62, 0, 1);
  ctx.restore();

  for (const bd of birds) {
    const bx = b.x + Math.cos(bd.a) * bd.r;
    const by = b.y + Math.sin(bd.a) * bd.r * 0.72;
    ctx.save();
    ctx.globalAlpha = 0.9;
    drawSprite('enemy_dove', bx, by, 0.5, Math.cos(bd.a) * 0.2 - 0.2, 0.9);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,190,150,0.18)';
    ctx.beginPath();
    ctx.arc(bx, by, 13, 0, TAU);
    ctx.fill();
  }
}

function drawFx() {
  for (const p of fx) {
    const a = Math.max(0, p.life / p.max);
    if (p.kind === 'dot') {
      ctx.globalAlpha = a;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.sz * a, 0, TAU);
      ctx.fill();
    } else if (p.kind === 'petal') {
      ctx.globalAlpha = a * 0.9;
      const im = IMG.b_petal;
      if (im && im.width) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.sz / 7;
        ctx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s);
        ctx.restore();
      }
    } else if (p.kind === 'wave') {
      const r = lerp(p.r0, p.r1, 1 - a);
      ctx.globalAlpha = a * 0.8;
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 2.2 * a + 0.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.stroke();
    } else if (p.kind === 'bloom') {
      const r = lerp(p.r0, p.r1, 1 - a);
      ctx.globalAlpha = a * 0.75;
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        const ang = i * TAU / 6 + (1 - a) * 1.2;
        drawSprite('b_petal', p.x + Math.cos(ang) * r, p.y + Math.sin(ang) * r, 0.7 + (1 - a) * 0.5, ang + 1.57, a * 0.7);
      }
    }
  }
  ctx.globalAlpha = 1;
}
