// ============================================================================
//  RENDERING
// ============================================================================

function spr(name, x, y, scale, rot, alpha) {
  const im = IMG[name];
  if (!im || !im.width) return;
  ctx.save();
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  const w = im.width * (scale || 1), h = im.height * (scale || 1);
  ctx.drawImage(im, -w/2, -h/2, w, h);
  ctx.restore();
}

function drawBackdrop() {
  ctx.save();
  if (IMG.bg && IMG.bg.width) ctx.drawImage(IMG.bg, 0, 0, W, H);
  else { ctx.fillStyle = '#120a24'; ctx.fillRect(0, 0, W, H); }
  // slowly turning hypnotic rings
  ctx.translate(240, 300);
  ctx.rotate(currentTick * 0.0016);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(255,100,175,0.055)' : 'rgba(90,240,225,0.06)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, 96 + i * 58, 0.3 + i, 4.2 + i);
    ctx.stroke();
  }
  ctx.restore();
  // drifting light motes
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) {
    const x = (i * 71 + currentTick * 0.22) % W;
    const y = (i * 137 + currentTick * 0.5) % H;
    const a = 0.10 + 0.08 * Math.sin(currentTick * 0.02 + i);
    ctx.fillStyle = `rgba(150,255,240,${a})`;
    ctx.fillRect(x, y, 1.7, 1.7);
  }
  ctx.restore();
}

function drawBeams() {
  for (const b of beams) {
    ctx.save();
    if (b.axis === 'v') {
      if (b.t < b.warn) {
        const a = 0.10 + 0.16 * (b.t % 12) / 12;
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.fillRect(b.x - 1, 0, 2, H);
        ctx.fillStyle = b.col.replace(')', ',0.10)').replace('rgb', 'rgba');
        ctx.globalAlpha = 0.10;
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x - b.width/2, 0, b.width, H);
      } else if (b.t < b.warn + b.active) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x - b.width/2 + 3, 0, b.width - 6, H);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.75;
        ctx.fillRect(b.x - 3, 0, 6, H);
      } else {
        ctx.globalAlpha = 0.22 * (1 - (b.t - b.warn - b.active) / b.fade);
        ctx.fillStyle = b.col;
        ctx.fillRect(b.x - b.width/2, 0, b.width, H);
      }
    }
    ctx.restore();
  }
}

function drawBullets() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of bullets) {
    const s = b.t < 4 ? 0.6 + b.t * 0.12 : 1;
    spr(b.spr, b.x, b.y, s, b.ang, 1);
  }
  ctx.restore();
}

function drawEnemies() {
  for (const e of entities) {
    const bob = Math.sin(e.t * 0.08 + e.i) * 1.6;
    spr(e.tex, e.x, e.y + bob, e.sc, e.rot + Math.sin(e.t * 0.03) * 0.12, 1);
    if (e.flash > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(e.x, e.y + bob, e.r * e.sc, 0, Math.PI*2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawBossSprite() {
  if (!boss.active || boss.hp <= 0) return;
  const bob = Math.sin(boss.t * 0.05) * 3;
  const tilt = Math.sin(boss.t * 0.028) * 0.05;
  spr('boss', boss.x, boss.y + bob, 0.92, tilt, 1);
  if (boss.flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(boss.x, boss.y + bob, 24, 0, Math.PI*2); ctx.fill();
    ctx.restore();
  }
}

function drawShots() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of shots) spr(s.spr, s.x, s.y, 0.72, -Math.PI/2, 1);
  ctx.restore();
}

function drawFx() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of fx) {
    const a = clamp(p.life / p.max, 0, 1);
    ctx.globalAlpha = a;
    if (p.kind === 'wave') {
      const r = p.r0 + (p.r1 - p.r0) * (1 - a);
      ctx.strokeStyle = p.col;
      ctx.lineWidth = 1.6 + 2 * a;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI*2); ctx.stroke();
    } else if (p.kind === 'star') {
      spr('b_star', p.x, p.y, p.sz / 5, p.rot, a);
    } else {
      ctx.fillStyle = p.col;
      ctx.fillRect(p.x - p.sz/2, p.y - p.sz/2, p.sz, p.sz);
    }
  }
  ctx.restore();
}

function drawPlayer() {
  if (player.dead > 0 && (player.dead % 8 < 4)) return;
  let alpha = 1;
  if (player.invuln > 0 && player.invuln % 12 < 5) alpha = 0.45;
  // focus aura
  if (player.focused) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(140,255,240,0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(player.x, player.y, 17 + Math.sin(currentTick*0.1)*2, 0, Math.PI*2); ctx.stroke();
    ctx.restore();
  }
  spr('player', player.x, player.y + 4, 0.92, 0, alpha);
  // hitbox marker - always visible, brighter while focused
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = player.focused ? '#ffffff' : '#8ff5e8';
  ctx.beginPath(); ctx.arc(player.x, player.y, player.focused ? 3.1 : 2.4, 0, Math.PI*2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.arc(player.x, player.y, player.hitbox, 0, Math.PI*2); ctx.stroke();
  ctx.restore();
}

function render() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (shake > 0) {
    ctx.translate(Math.sin(currentTick * 12.9898) * shake * 0.5,
                  Math.cos(currentTick * 7.233) * shake * 0.5);
  }
  drawBackdrop();
  drawBeams();
  if (state === 'stage' || state === 'boss') {
    drawEnemies();
    drawBossSprite();
    drawBullets();
    drawShots();
    drawFx();
    drawPlayer();
  } else if (state === 'dialogue') {
    drawFx();
  } else if (state === 'gameover' || state === 'clear') {
    drawFx();
    drawBossSprite();
    drawBullets();
  }
  ctx.restore();
  drawUI();
  if (flashScreen > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,255,255,${flashScreen / 30})`;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
