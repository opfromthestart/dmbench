// ============================================================================
//  MAIN — state machine, HUD, overlays. The core loop at the bottom is the
//  supplied skeleton, unmodified.
// ============================================================================
let prevM = false;

function update() {
  pumpAudio(); // audio free-runs on its own clock; never feeds gameplay state
  if (isPaused) return;

  // mute toggle (edge)
  const mMute = !!keys['m'];
  if (mMute && !prevM) {
    muted = !muted;
    if (masterGain) masterGain.gain.value = muted ? 0 : 0.6;
  }
  prevM = mMute;

  // --- end screens ---
  if (state === ST.OVER || state === ST.CLEAR) {
    endT++;
    updateFx();
    if (state === ST.CLEAR && endT % 9 === 0) {
      burst(rng.range(60, W - 60), rng.range(80, 300), rng.next() < 0.5 ? '#ffd94a' : '#ff8fc2', 10, 3.4, 36);
    }
    if (keys['r'] && typeof location !== 'undefined') location.reload();
    return;
  }

  // --- ready countdown ---
  if (state === ST.READY) {
    currentTick++;
    readyT++;
    if (readyT > 100) { state = ST.STAGE; startTrack('stage'); }
    updateFx();
    return;
  }

  // --- dialogue: gameplay clock (stageTime) is FROZEN here ---
  if (state === ST.DIALOGUE) {
    currentTick++;           // cosmetic ticks only (blinks), level time untouched
    updateDialogue();
    updateFx();
    return;
  }

  // --- live gameplay ---
  currentTick++;
  stageTime++;
  if (announceT > 0) announceT--;
  if (cardBannerT > 0) cardBannerT--;
  if (bombFlash > 0) bombFlash = Math.max(0, bombFlash - 0.07);
  if (shake > 0) { shake *= 0.86; if (shake < 0.3) shake = 0; }

  updatePlayer();
  if (state === ST.STAGE) {
    updateStage();               // may flip state to DIALOGUE at 7,200
    if (state === ST.STAGE) updateEnemies();
  } else if (state === ST.BOSS) {
    updateBoss();
  }
  updateBullets();
  updateItems();
  updateFx();
}

function render() {
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  // screen shake: deterministic wobble from currentTick (render never uses rng)
  if (shake > 0.3) {
    ctx.translate(Math.sin(currentTick * 7.31) * shake, Math.cos(currentTick * 9.17) * shake * 0.7);
  }
  renderBackground();
  renderItems();
  renderEnemies();
  renderBoss();
  renderShots();
  renderPlayer();
  renderBullets();   // bullets above the player: readability first
  renderFx();
  ctx.restore();

  if (bombFlash > 0) {
    ctx.fillStyle = `rgba(220,255,235,${(bombFlash * 0.55).toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }

  renderHUD();
  if (dialogueState.active) renderDialogue();
  renderCardBanner();
  renderOverlays();
}

// --- HUD ----------------------------------------------------------------------
function fmtTime(ticks) {
  const s = Math.floor(ticks / 60);
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
function renderHUD() {
  ctx.save();
  ctx.font = 'bold 12px "Courier New", monospace';
  // score + level timer (bottom-right; clear of the boss HP bar up top)
  ctx.textAlign = 'right';
  ctx.fillStyle = '#f2ecdf';
  ctx.fillText('SCORE ' + String(score).padStart(8, '0'), W - 10, H - 20);
  ctx.fillStyle = 'rgba(242,236,223,0.75)';
  ctx.fillText('TIME ' + fmtTime(Math.min(stageTime, STAGE_TICKS + BOSS_TICKS)), W - 10, H - 6);

  // lives & bombs (bottom-left)
  for (let i = 0; i < player.lives; i++) ctx.drawImage(SPR.life, 10 + i * 20, H - 26);
  for (let i = 0; i < bombs; i++) ctx.drawImage(SPR.bombIcon, 10 + i * 20, H - 12);
  ctx.textAlign = 'left';
  ctx.font = '10px "Courier New", monospace';
  ctx.fillStyle = 'rgba(242,236,223,0.55)';
  if (keys['shift']) ctx.fillText('EYE OF STILLNESS', 76, H - 8);

  if (state === ST.BOSS && boss.active) {
    const a = ATKS[boss.phase];
    // HP bar
    const bw = W - 60, bx = 30;
    ctx.fillStyle = 'rgba(10,6,16,0.7)';
    ctx.fillRect(bx - 2, 6, bw + 4, 11);
    const frac = clamp(boss.hp / boss.maxHp, 0, 1);
    const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
    grad.addColorStop(0, '#ff5fae'); grad.addColorStop(1, '#ffd94a');
    ctx.fillStyle = grad;
    ctx.fillRect(bx, 8, bw * frac, 7);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 2, 6, bw + 4, 11);
    // phase pips (6 attacks)
    for (let i = 0; i < 6; i++) {
      const px = bx + 8 + i * ((bw - 16) / 5);
      ctx.fillStyle = i < boss.phase ? 'rgba(255,217,74,0.35)' : (i === boss.phase ? '#ffd94a' : 'rgba(255,255,255,0.25)');
      ctx.beginPath();
      ctx.moveTo(px, 20); ctx.lineTo(px + 4, 24); ctx.lineTo(px, 28); ctx.lineTo(px - 4, 24);
      ctx.closePath(); ctx.fill();
    }
    // attack name
    ctx.textAlign = 'center';
    ctx.font = 'bold 13px "Courier New", monospace';
    ctx.fillStyle = a.kind === 'S' ? '#ff8fc2' : '#ffca7a';
    ctx.fillText(a.name, W / 2, 46);
    // spell-card countdown (boss only, per spec)
    const remain = Math.max(0, a.dur - boss.atkT);
    const cwid = 200;
    ctx.fillStyle = 'rgba(10,6,16,0.7)';
    ctx.fillRect(W / 2 - cwid / 2 - 1, 52, cwid + 2, 6);
    ctx.fillStyle = a.kind === 'S' ? '#ff8fc2' : '#ffca7a';
    ctx.fillRect(W / 2 - cwid / 2, 53, cwid * (remain / a.dur), 4);
    ctx.font = '10px "Courier New", monospace';
    ctx.fillStyle = '#f2ecdf';
    ctx.fillText((remain / 60).toFixed(1) + 's', W / 2 + cwid / 2 + 24, 58);
    ctx.textAlign = 'left';
  } else if (state === ST.STAGE && waveIndex >= 0) {
    // small persistent wave label
    ctx.textAlign = 'center';
    ctx.font = '10px "Courier New", monospace';
    ctx.fillStyle = 'rgba(255,233,176,0.6)';
    ctx.fillText(`WAVE ${waveIndex + 1}/10 · ${WAVES[waveIndex].name}`, W / 2, 16);
    ctx.textAlign = 'left';
  }
  renderAnnounce();
  ctx.restore();
}

// --- overlays -------------------------------------------------------------------
function renderOverlays() {
  ctx.save();
  ctx.textAlign = 'center';
  if (state === ST.READY) {
    ctx.font = 'bold 30px "Courier New", monospace';
    ctx.fillStyle = '#ffd94a';
    ctx.shadowColor = '#ff8c3c'; ctx.shadowBlur = 12;
    ctx.fillText('READY?', W / 2, H / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.font = '12px "Courier New", monospace';
    ctx.fillStyle = '#f2ecdf';
    ctx.fillText('KAGEROU DAZE ~ Serpent of the Endless Dusk', W / 2, H / 2);
    ctx.fillStyle = 'rgba(242,236,223,0.7)';
    ctx.fillText('ARROWS/WASD move · Z shoot · SHIFT focus · X bomb', W / 2, H - 60);
  } else if (isPaused && state !== ST.OVER && state !== ST.CLEAR) {
    ctx.fillStyle = 'rgba(5,2,10,0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.font = 'bold 26px "Courier New", monospace';
    ctx.fillStyle = '#f2ecdf';
    ctx.fillText('PAUSED', W / 2, H / 2);
    ctx.font = '12px "Courier New", monospace';
    ctx.fillText('press P to resume', W / 2, H / 2 + 26);
  } else if (state === ST.OVER) {
    const a = clamp(endT / 50, 0, 0.8);
    ctx.fillStyle = `rgba(10,2,6,${a})`;
    ctx.fillRect(0, 0, W, H);
    if (endT > 20) {
      ctx.font = 'bold 34px "Courier New", monospace';
      ctx.fillStyle = '#ff4d6d';
      ctx.shadowColor = '#8d1f52'; ctx.shadowBlur = 16;
      ctx.fillText('GAME OVER', W / 2, H / 2 - 30);
      ctx.shadowBlur = 0;
      ctx.font = '12px "Courier New", monospace';
      ctx.fillStyle = '#f2ecdf';
      ctx.fillText('The daze swells. The river keeps no one.', W / 2, H / 2 + 4);
      ctx.fillText('SCORE ' + String(score).padStart(8, '0'), W / 2, H / 2 + 28);
      if (endT % 60 < 40) {
        ctx.fillStyle = '#ffd94a';
        ctx.fillText('Press R to refresh and try again', W / 2, H / 2 + 62);
      }
    }
  } else if (state === ST.CLEAR) {
    const a = clamp(endT / 50, 0, 0.7);
    ctx.fillStyle = `rgba(20,12,2,${a})`;
    ctx.fillRect(0, 0, W, H);
    if (endT > 20) {
      ctx.font = 'bold 30px "Courier New", monospace';
      ctx.fillStyle = '#ffd94a';
      ctx.shadowColor = '#ff8c3c'; ctx.shadowBlur = 16;
      ctx.fillText('STAGE CLEARED!', W / 2, H / 2 - 46);
      ctx.shadowBlur = 0;
      ctx.font = '12px "Courier New", monospace';
      ctx.fillStyle = '#f2ecdf';
      ctx.fillText('The Heatstroke Eye sleeps. The dusk finally ends.', W / 2, H / 2 - 14);
      ctx.fillText('Momo: "…Encore? I mean — HOW DARE YOU—"', W / 2, H / 2 + 8);
      ctx.fillStyle = '#ffd94a';
      ctx.fillText('SCORE ' + String(score).padStart(8, '0') + '  (lives & bombs bonus included)', W / 2, H / 2 + 36);
      if (endT % 60 < 40) {
        ctx.fillStyle = '#f2ecdf';
        ctx.fillText('Press R to play again — or refresh the page', W / 2, H / 2 + 70);
      }
    }
  }
  ctx.restore();
}

// --- boot -------------------------------------------------------------------------
buildSprites();
buildBackground();
buildFireflies();

// --- CORE LOOP (DO NOT MODIFY) ---
function loop(timestamp) {
  if (!lastTime) lastTime = timestamp;
  const delta = timestamp - lastTime;
  lastTime = timestamp;
  accumulator += delta;
  
  while (accumulator >= TICK_MS) {
    update();
    accumulator -= TICK_MS;
  }
  
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);