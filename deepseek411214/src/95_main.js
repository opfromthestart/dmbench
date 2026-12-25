// ============================================================================
//  MAIN: state machine, update(), render(), boot, debug hooks
// ============================================================================
let clearTime = 0;
let overFrom = 'stage';   // where the player fell: 'stage' | 'boss'

// --- core loop (from the supplied skeleton, unmodified) ---
function loop(timestamp) {
  if (window.__DEEP_FREEZE) { lastTime = timestamp; accumulator = 0; requestAnimationFrame(loop); return; } // test hook only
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

function resetAll() {
  rng.state = SEED;
  PART_I = 0;
  ENEMY_SERIAL = 0;
  entities.length = 0;
  for (let i = 0; i < MAX_BULLETS; i++) bullets[i].on = false;
  bulletCount = 0; bulletCursor = 0;
  for (let i = 0; i < MAX_SHOTS; i++) shots[i].on = false;
  for (let i = 0; i < MAX_PARTS; i++) parts[i].on = false;
  partCursor = 0;
  resetPlayer();
  player.invuln = 60;
  boss.x = 240; boss.y = 130; boss.hp = 0; boss.maxHp = 0;
  boss.phase = -1; boss.timer = 0; boss.active = false;
  boss.atkT = 0; boss.atkDur = 0; boss.declT = 0; boss.invuln = 0;
  boss.flash = 0; boss.glow = 0; boss.dead = false; boss.sub = -1;
  stageTime = 0;
  currentTick = 0;
  stateT = 0;
  waveIndex = -1;
  bgPhase = -1; bgFade = 0;
  bannerT = 0; bannerName = ''; bannerSub = ''; bannerKind = 'wave';
  shake = 0; flashT = 0;
  dialogueState.active = false;
  dialogueState.lineIndex = 0;
  dialogueState.timer = 0;
  dialogueState.reveal = 0;
  dialogueState.typeAcc = 0;
  dialogueState.done = false;
  currentAttackName = 'TEST PATTERN';
  isPaused = false;
  clearTime = 0;
  gameState = 'stage';
  playTrack('stage');
  sfx('select');
}
function enterOver() {
  overFrom = (boss.phase >= 0 && boss.active) ? 'boss' : 'stage';
  gameState = 'over';
  stateT = 0;
  stopMusic();
  playTrack('over');
  setMuted(muted);
}
// arcade continue: retry the current wave (stage) or the current attack (boss)
function continueGame() {
  player.lives = 3; player.bombs = 3;
  player.invuln = 150; player.hitFlash = 0; player.deadT = 0;
  player.x = 240; player.y = 560;
  clearAllBullets();
  for (let i = 0; i < MAX_PARTS; i++) parts[i].on = false;
  stateT = 0;
  bannerT = 0;
  sfx('select');
  if (overFrom === 'boss' && boss.phase >= 0) {
    const ph = boss.phase;
    gameState = 'boss';
    stageTime = Math.max(stageTime, boss.phaseStart);
    boss.dead = false;
    startAttack(ph);
    playTrack(ph === 5 ? 'boss2' : 'boss');
  } else {
    const wi = clamp(waveIndex, 0, WAVES.length - 1);
    const w = WAVES[wi];
    entities.length = 0;
    stageTime = w.start;
    waveIndex = -1;
    w.mem = {};
    gameState = 'stage';
    currentAttackName = w.name;
    playTrack('stage');
  }
}
function enterClear() {
  clearTime = stageTime;
  gameState = 'clear';
  stateT = 0;
  playTrack('clear');
  sfx('phase');
}

// ---------------------------------------------------------------------------
//  UPDATE
// ---------------------------------------------------------------------------
function update() {
  const P = {};
  for (const k in pressed) { P[k] = true; delete pressed[k]; }
  if (P.mute) toggleMute();
  if (P.pause && (gameState === 'stage' || gameState === 'boss' || gameState === 'dialogue')) {
    isPaused = !isPaused;
    if (audioCtx) {
      if (isPaused) audioCtx.suspend();
      else audioCtx.resume();
    }
  }
  currentTick++;
  if (isPaused) return;
  stateT++;
  if (shake > 0) { shake *= 0.86; if (shake < 0.3) shake = 0; }
  if (flashT > 0) flashT--;
  if (bgFade > 0) bgFade--;
  if (bannerT > 0) bannerT--;

  if (gameState === 'title') {
    if (P.ok) { sfx('select'); resetAll(); }
    audioUpdate();
    return;
  }
  if (gameState === 'over') {
    if (P.restart) { resetAll(); audioUpdate(); return; }
    if (P.ok) { continueGame(); audioUpdate(); return; }
    updateParts();
    audioUpdate();
    return;
  }
  if (gameState === 'clear') {
    if (P.restart) { resetAll(); audioUpdate(); return; }
    updateParts();
    audioUpdate();
    return;
  }
  if (gameState === 'dialogue') {
    updateDialogue(P);
    updateParts();
    audioUpdate();
    return;
  }
  if (gameState === 'dying') {
    updateParts();
    if (stateT >= 110) enterOver();
    audioUpdate();
    return;
  }
  // playing: stage or boss
  if (gameState === 'stage') {
    updateWaves();            // sees stageTime = 0 on the very first stage tick
    stageTime++;
    if (stageTime >= STAGE_END) {
      // wave 10 has exited; clean any straggler with its explosion
      for (let i = 0; i < entities.length; i++) if (!entities[i].dead) killEnemy(entities[i]);
      startDialogue();
      updateParts();
      audioUpdate();
      return;
    }
  } else if (gameState === 'boss') {
    updateBoss();
    stageTime++;
    if (gameState !== 'boss') {
      updateParts();
      audioUpdate();
      return;
    }
  }
  if (P.bomb && (gameState === 'stage' || gameState === 'boss')) useBomb();
  updatePlayer();
  updateEnemies();
  updateShots();
  updateBullets();
  collidePlayerBullets();
  updateParts();
  audioUpdate();
}

// ---------------------------------------------------------------------------
//  RENDER
// ---------------------------------------------------------------------------
function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, W, H);
  renderBackground();
  if (gameState === 'title') {
    renderTitle();
    return;
  }
  if (gameState === 'dialogue') {
    renderHUD();
    renderDialogue();
    if (isPaused) renderPause();
    return;
  }
  // shake the gameplay layer
  ctx.save();
  if (shake > 0.3) {
    const sx = (hash(currentTick * 7) - 0.5) * shake * 2;
    const sy = (hash(currentTick * 13 + 5) - 0.5) * shake * 2;
    ctx.translate(Math.round(sx), Math.round(sy));
  }
  if (gameState === 'stage' || gameState === 'boss' || gameState === 'dying') {
    renderEnemies();
    renderBoss();
    renderShots();
    renderPlayer();
    renderBullets();
    renderHitbox();
    renderParts();
  } else if (gameState === 'clear') {
    renderPlayer();
    renderParts();
  } else {
    renderParts();
  }
  ctx.restore();
  drawFrame();
  renderHUD();
  if (gameState === 'stage' || gameState === 'boss') renderBanners();
  if (flashT > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,246,238,' + (flashT / 14 * 0.32) + ')';
    ctx.fillRect(0, FIELD_TOP, W, FIELD_BOTTOM - FIELD_TOP);
    ctx.restore();
  }
  if (bgFade > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,246,238,' + (bgFade / 44 * 0.45) + ')';
    ctx.fillRect(0, FIELD_TOP, W, FIELD_BOTTOM - FIELD_TOP);
    ctx.restore();
  }
  if (isPaused) renderPause();
  if (gameState === 'clear') renderClear();
  if (gameState === 'over') renderOver();
}

// ---------------------------------------------------------------------------
//  DEBUG / TEST HOOKS (used by tools/, never by gameplay)
// ---------------------------------------------------------------------------
// Jump to a point inside a stage wave (t = absolute stage tick). The jump
// replays the wave from its start through the real update(), so enemies,
// bullets and particles are exactly what a player would see at that tick.
function jumpStage(t) {
  resetAll();
  let wi = 0;
  for (let i = 0; i < WAVES.length; i++) if (t >= WAVES[i].start && t < WAVES[i].end) wi = i;
  const w = WAVES[wi];
  stageTime = w.start;
  waveIndex = -1;
  bannerT = 0;
  const oldGOD = GOD;
  GOD = true;
  const n = t - w.start;
  for (let k = 0; k < n; k++) update();
  GOD = oldGOD;
  bannerT = 0;
  player.invuln = 0;
  stateT = 0;
  currentAttackName = WAVES[wi].name;
  WAVES[wi].mem = WAVES[wi].mem || {};
  waveIndex = wi;
}
function jumpDialogue(t) {
  resetAll();
  gameState = 'dialogue';
  stageTime = STAGE_END;
  entities.length = 0;
  clearAllBullets();
  startDialogue();
  dialogueState.reveal = 0;
  stateT = 0;
  player.invuln = 0;
}
// Jump into a boss attack. localT counts ticks from the start of the attack
// (including its declaration). undefined = stay at the declaration start.
function jumpBoss(i, localT) {
  resetAll();
  gameState = 'boss';
  entities.length = 0;
  clearAllBullets();
  stageTime = STAGE_END;
  for (let k = 0; k < i; k++) stageTime += BOSS_ATTACKS[k].decl + BOSS_ATTACKS[k].dur;
  startAttack(i);
  const oldGOD = GOD;
  GOD = true;
  const n = localT === undefined ? 0 : localT;
  for (let k = 0; k < n; k++) update();
  GOD = oldGOD;
  if (n > 0) bannerT = 0;
  player.invuln = 0;
  stateT = 0;
}

window.__DMB = {
  get gameState() { return gameState; },
  get stateT() { return stateT; },
  get stageTime() { return stageTime; },
  get bulletCount() { return bulletCount; },
  get bullets() { return bullets; },
  get bulletPool() { return bullets; },
  get shots() { return shots; },
  get parts() { return parts; },
  get entities() { return entities; },
  get player() { return player; },
  get boss() { return boss; },
  get atks() { return BOSS_ATTACKS; },
  get waves() { return WAVES; },
  get waveIndex() { return waveIndex; },
  get dialogue() { return dialogueState; },
  get dialogueLines() { return DIALOGUE_LINES; },
  get currentAttackName() { return currentAttackName; },
  get banner() { return { t: bannerT, kind: bannerKind, name: bannerName, sub: bannerSub }; },
  get sprites() { return SPR; },
  get tracks() { return TRACK_RAW; },
  get clearTime() { return clearTime; },
  get audio() { return { ready: AUDIO.ready, state: audioCtx ? audioCtx.state : 'none', track: MUS.name, step: MUS.step, time: audioCtx ? +audioCtx.currentTime.toFixed(2) : 0, muted: muted }; },
  get physics() { return { W: W, H: H, FIELD_TOP: FIELD_TOP, FIELD_BOTTOM: FIELD_BOTTOM, MAX_BULLETS: MAX_BULLETS }; },
  get keys() { return keys; },
  tick(n) { n = n || 1; for (let i = 0; i < n; i++) update(); },
  render() { render(); },
  key(k) { pressed[k] = true; },
  down(k) { if (!keys[k]) pressed[k] = true; keys[k] = true; },
  up(k) { keys[k] = false; },
  releaseAll() { for (const k in keys) keys[k] = false; },
  start() { resetAll(); },
  reset() { resetAll(); },
  god(on) { GOD = !!on; },
  jumpStage(t) { jumpStage(t); },
  jumpDialogue() { jumpDialogue(0); },
  jumpBoss(i, t) { jumpBoss(i, t || 0); },
  enterClear() { enterClear(); },
  enterOver() { enterOver(); },
  continueGame() { continueGame(); },
  get overFrom() { return overFrom; },
  setMuted(m) { setMuted(m); },
  noAudio() { AUDIO.ready = false; },
  sfxTest() { ['shot','hit','boom','bigboom','bosshit','graze','spell','warn','pose','break','playerHit','death','dialog','select','fizz','phase','extend'].forEach(function (n) { sfx(n); }); return 'sfx-ok'; }
};

// ---------------------------------------------------------------------------
//  BOOT
// ---------------------------------------------------------------------------
function boot() {
  buildSprites();
  buildBackgrounds();
  composeMusic();
  resetPlayer();
  player.invuln = 0;
  gameState = 'title';
  stateT = 0;
  stageTime = 0;
  waveIndex = -1;
  bgPhase = -1;
  currentAttackName = 'STAGE START';
  requestAnimationFrame(loop);
}
boot();
