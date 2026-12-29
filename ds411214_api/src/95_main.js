// ===========================================================================
//  MAIN  --  the update() / render() pair the base engine calls
// ===========================================================================
let audioPaused = false;
let endClock = 0;
let rLatch = false;
let contLatch = false;
let bgInit = false;

function anyKeyDown() {
  for (const k in keys) if (keys[k]) return true;
  return false;
}

function resetGame() {
  entities.length = 0; bullets.length = 0; shots.length = 0;
  sparks.length = 0; rings.length = 0;
  rng.state = SEED;
  stageTime = 0; currentTick = 0;
  score = 0; grazeCount = 0; graze = 0;
  waveIndex = -1; waveClock = 0; waveName = WAVES[0].name;
  attackIndex = 0; attackClock = 0; attackDecl = 0;
  boss.active = false; boss.hp = 0; boss.maxHp = 0; boss.phase = 0; boss.timer = 0;
  boss.x = 240; boss.y = 132; boss.phKey = -1; boss.mem = {}; boss.px = 240; boss.py = 132;
  bossMirror.on = false;
  dialogueState.active = false; dialogueState.lineIndex = 0; dialogueState.timer = 0;
  dialogueState.lines = DIALOGUE;
  currentAttackName = WAVES[0].name;
  bannerText = ''; bannerTimer = 0; bannerKind = 0;
  deathClock = 0; clearClock = 0; endClock = 0; screenShake = 0; hitFlash = 0;
  deathCount = 0; playerShotClock = 0; bossDrag = 0;
  advLatch = false; rLatch = false; contLatch = false;
  resetPlayer();
}

// clear the field with a visible puff, never a silent delete
function clearBulletsWithSpark(col) {
  for (let i = bullets.length - 1; i >= 0; i--) {
    addSpark(bullets[i].x, bullets[i].y, 0, -1.3, col || PAL.cyan, 18);
    removeBullet(i);
  }
}

// GAME OVER -> continue from the wave / attack you fell on (3 lives back)
function continueGame() {
  player.lives = 4;
  player.invuln = 190;
  clearBulletsWithSpark(PAL.cyan);
  sparks.length = 0; rings.length = 0;
  deathClock = 0; endClock = 0; hitFlash = 0; screenShake = 0;
  if (stageTime < BOSS_START) {
    entities.length = 0;
    stageTime = Math.max(0, waveIndex) * WAVE_LEN;
    waveIndex = -1;
    gameState = 'stage';
    audioSetTrack('stage');
  } else {
    entities.length = 0;
    gameState = 'boss';
    boss.active = true;
    startAttack(boss.phase);
    stageTime = BOSS_START;
    for (let i = 0; i < boss.phase; i++) stageTime += ATTACKS[i].dur;
  }
  sfx('phase');
}

function startStage() {
  gameState = 'stage';
  stageTime = 0;
  currentAttackName = WAVES[0].name;
  audioSetTrack('stage');
  sfx('phase');
}

function updateStage() {
  const idx = Math.floor((stageTime - 1) / WAVE_LEN);
  const clock = (stageTime - 1) % WAVE_LEN;
  if (idx !== waveIndex) {
    waveIndex = idx;
    waveName = WAVES[idx] ? WAVES[idx].name : '';
    currentAttackName = waveName;
    bannerText = waveName; bannerTimer = 120; bannerKind = 0;
    sfx('wave');
  }
  if (idx >= 0 && idx < WAVES.length) WAVES[idx].step(clock);
  updateEnemies();
  if (stageTime >= STAGE_LEN) startDialogue();
}

function resolveShots() {
  if (boss.active) {
    const bx = boss.x, by = boss.y + 10, br = 27;
    for (let i = shots.length - 1; i >= 0; i--) {
      const s = shots[i];
      const dx = s.x - bx, dy = s.y - by;
      if (dx * dx + dy * dy < (br + 4) * (br + 4)) {
        boss.hp -= s.dmg;
        bossDrag = 3;
        score += 10;
        addSpark(s.x, s.y, 0, -1, PAL.cream, 6);
        sfx('hit');
        const last = shots.length - 1; shots[i] = shots[last]; shots.pop();
      }
    }
    return;
  }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i];
    for (let j = entities.length - 1; j >= 0; j--) {
      const e = entities[j];
      const dx = s.x - e.x, dy = s.y - e.y;
      const rr = e.r + 5;
      if (dx * dx + dy * dy < rr * rr) {
        e.hp -= s.dmg;
        e.hitT = 4;
        addSpark(s.x, s.y, 0, -1.2, PAL.cream, 6);
        sfx('hit');
        const last = shots.length - 1; shots[i] = shots[last]; shots.pop();
        break;
      }
    }
  }
}

function syncMusic() {
  if (!AUDIO.ready) return;
  let want = 'none';
  if (gameState === 'title') want = 'title';
  else if (dialogueState.active) want = 'dialogue';
  else if (gameState === 'stage') want = 'stage';
  else if (gameState === 'boss') want = (boss.phase === 5 ? 'final' : 'boss');
  else if (gameState === 'clear') want = 'clear';
  else if (gameState === 'over') want = 'over';
  audioSetTrack(want);
}

function update() {
  if (isPaused !== audioPaused) { audioPaused = isPaused; audioSuspend(isPaused); }
  if (audioCtx && !AUDIO.ready) audioInit();
  syncMusic();

  if (isPaused || dialogueState.active) {
    if (dialogueState.active) {
      updateDialogueTick();
    }
    return;
  }
  advLatch = !!(keys['z'] || keys[' '] || keys['enter']);

  if (gameState === 'title') {
    currentTick++;
    updateEffects();
    if (anyKeyDown()) startStage();
    return;
  }
  if (gameState === 'over' || gameState === 'clear') {
    currentTick++;
    endClock++;
    if (keys['r'] && !rLatch) { rLatch = true; resetGame(); startStage(); return; }
    if (!keys['r']) rLatch = false;
    if ((keys['z'] || keys[' ']) && !contLatch) { contLatch = true; continueGame(); return; }
    if (!(keys['z'] || keys[' '])) contLatch = false;
    updateEffects();
    return;
  }

  currentTick++;
  stageTime++;

  if (gameState === 'stage') updateStage();
  else if (gameState === 'boss' && boss.active) updateBoss();

  updatePlayer();
  updateShots();
  resolveShots();
  updateBullets();
  updateEffects();

  if (deathClock > 0) {
    deathClock--;
    if (deathClock === 0 && player.lives <= 0) {
      gameState = 'over';
      endClock = 0;
      sfx('over');
    }
  }
  if (screenShake > 0) screenShake--;
  if (hitFlash > 0) hitFlash--;
  if (bannerTimer > 0) bannerTimer--;
}

function render() {
  if (!bgInit) { bakeSprites(); bakeBackgrounds(); bgInit = true; }
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  frameCount++;
  renderBg(ctx);

  if (gameState === 'title') {
    renderBossless();
    renderTitle(ctx);
    return;
  }

  const sh = screenShake > 0 ? Math.round(Math.sin(currentTick * 1.7) * (screenShake / 5)) : 0;
  const sv = screenShake > 0 ? Math.round(Math.cos(currentTick * 2.3) * (screenShake / 6)) : 0;
  ctx.save();
  ctx.translate(sh, sv);
  renderEnemies(ctx);
  renderBoss(ctx);
  renderShots(ctx);
  renderPlayer(ctx);
  renderBullets(ctx);
  renderEffects(ctx);
  renderPlayerHitbox(ctx);
  ctx.restore();

  renderHUD(ctx);
  renderBanners(ctx);
  if (dialogueState.active) renderDialogue(ctx);
  if (gameState === 'over') renderOver(ctx);
  if (gameState === 'clear') renderClear(ctx);
  if (isPaused) renderPause(ctx);

  if (hitFlash > 0) {
    ctx.fillStyle = css(PAL.pink, hitFlash / 40);
    ctx.fillRect(0, HUD_TOP, VIEW_W, HUD_BOT - HUD_TOP);
  }
}
function renderBossless() { /* title: nothing else to draw */ }

// ---- boot ---------------------------------------------------------------
function initGame() {
  ctx.imageSmoothingEnabled = false;
  bakeSprites();
  bakeBackgrounds();
  bgInit = true;
  resetGame();
  gameState = 'title';
  audioSetTrack('title');
}
initGame();
