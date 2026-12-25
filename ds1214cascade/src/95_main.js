// ============================================================================
//  LAGTRAIN — update() entry, section transitions, core loop, dev hook
// ============================================================================
function updateStage() {
  updatePlayer();
  updatePlayerShots();
  const wi = Math.min(WAVES.length - 1, Math.floor(stageTime / WAVE_LEN));
  G.wave = wi;
  G.waveT = stageTime - wi * WAVE_LEN;
  WAVES[wi].update(G.waveT);
  updateTrainWarnings();
  updateEnemies();
  updateBullets();
  updateParticles();
  if (G.mode !== 'stage') return; // game over triggered inside updateBullets
  stageTime++;
  if (stageTime >= STAGE_LEN) {
    startDialogue();
  }
}

function updateBossMode() {
  updatePlayer();
  updatePlayerShots();
  if (G.declareT > 0) {
    updateDeclaration();
  } else {
    updateBoss();
  }
}

function clearPress() { for (const k in press) press[k] = false; }

function update() {
  if (isPaused) { clearPress(); return; }
  G.uiT++;
  currentTick++;
  if (G.hitFlash > 0) G.hitFlash--;
  if (G.bombFlash > 0) G.bombFlash--;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - 1);

  const shootNow = !!(keys['shoot'] || keys['z'] || keys[' '] || press['z'] || press[' ']);
  const rNow = !!keys['r'] || !!press['r'];
  const mNow = !!keys['m'] || !!press['m'];
  const bNow = !!keys['b'] || !!press['b'];
  if (mNow && !G.prevM) audioToggleMute();
  G.prevM = mNow;

  if (G.mode === 'title') {
    G.titleT++;
    if ((bNow && !G.prevB)) {
      // boss practice: skip the stage, play the dialogue + all six attacks
      resetWorld();
      G.practice = true;
      stageTime = STAGE_LEN;
      startDialogue();
    } else if ((shootNow && !G.prevShoot) || (rNow && !G.prevR)) startRun();
  } else if (G.mode === 'stage') {
    updateStage();
  } else if (G.mode === 'dialogue') {
    updateDialogue();
  } else if (G.mode === 'boss') {
    updateBossMode();
  } else if (G.mode === 'clear') {
    G.clearT++;
    updateBullets();
    updateParticles();
    if (rNow && !G.prevR) startRun();
  } else if (G.mode === 'gameover') {
    G.overT++;
    updateParticles();
    if (rNow && !G.prevR) startRun();
  }
  G.prevShoot = shootNow;
  G.prevR = rNow;
  G.prevB = bNow;
  clearPress();
}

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

// --- dev/debug hook (used by tools/*; has no effect on normal play) --------
window.__DMB = {
  tick: function (n) { for (let i = 0; i < (n || 1); i++) update(); },
  render: function () { render(); },
  state: function () {
    return {
      mode: G.mode, stageTime: stageTime, wave: G.wave, waveT: G.waveT,
      bossAtk: G.bossAtk, bossT: G.bossT, declareT: G.declareT,
      lives: player.lives, bombs: player.bombs, hp: boss.hp, maxHp: boss.maxHp,
      bullets: bullets.length, enemies: entities.length,
      score: G.score, graze: G.graze, deaths: G.deaths,
      attacksCleared: G.attacksCleared, attacksCaptured: G.attacksCaptured,
      px: player.x, py: player.y, line: dialogueState.lineIndex,
      designated: dialogueState.active, attackName: currentAttackName,
      clearTicks: G.clearTicks || 0, invuln: player.invuln,
    };
  },
  hash: function () {
    // gameplay-state hash (for determinism checks)
    let h = 2166136261 >>> 0;
    function mix(v) { h ^= (v | 0); h = Math.imul(h, 16777619) >>> 0; }
    mix(stageTime); mix(G.mode === 'boss' ? 2 : G.mode === 'stage' ? 1 : 0);
    mix(Math.round(player.x * 100)); mix(Math.round(player.y * 100)); mix(player.lives); mix(player.bombs);
    mix(Math.round(boss.hp * 10)); mix(Math.round(boss.x * 100)); mix(Math.round(boss.y * 100));
    mix(G.score); mix(G.graze); mix(G.bossAtk); mix(G.bossT); mix(G.declareT);
    mix(rng.state);
    mix(bullets.length);
    for (let i = 0; i < bullets.length; i += 7) {
      const b = bullets[i]; mix(Math.round(b.x * 50)); mix(Math.round(b.y * 50)); mix(b.kind.charCodeAt(0));
    }
    mix(entities.length);
    for (let i = 0; i < entities.length; i++) { const e = entities[i]; mix(Math.round(e.x * 50)); mix(Math.round(e.y * 50)); mix(Math.round(e.hp * 10)); }
    return h >>> 0;
  },
  world: function () {
    const bl = [];
    for (let i = 0; i < bullets.length; i++) {
      const b = bullets[i];
      bl.push([b.id, b.x, b.y, b.vx, b.vy, b.r, b.shape === 'rect' ? 1 : 0, b.hw, b.hh, b.kind.charCodeAt(0), b.cleared ? 1 : 0, b.angVel, b.ax, b.ay]);
    }
    const en = [];
    for (let i = 0; i < entities.length; i++) {
      const e = entities[i];
      en.push([e.id, e.x, e.y, e.hitR, e.hp]);
    }
    return {
      tick: currentTick, stageTime: stageTime, mode: G.mode,
      px: player.x, py: player.y, focus: player.focus ? 1 : 0, lives: player.lives,
      invuln: player.invuln, bombs: player.bombs, bossHp: boss.hp,
      bossX: boss.x, bossY: boss.y, bossActive: boss.active ? 1 : 0,
      bullets: bl, enemies: en, gateWarn: G.gateWarn || 0,
      wave: G.wave, waveT: G.waveT, bossAtk: G.bossAtk, bossT: G.bossT, declareT: G.declareT,
    };
  },
  setKeys: function (obj) { for (const k in obj) keys[k] = obj[k]; },
  god: function (v) { G.simGod = !!v; },
  start: function () { startRun(); },
  jumpWave: function (i) {
    resetWorld();
    G.mode = 'stage';
    stageTime = i * WAVE_LEN;
    rng.state = (SEED + 7919 * (i + 1)) | 0;
    initStage();
    audioSetMode('stage');
  },
  jumpBoss: function (i) {
    resetWorld();
    G.mode = 'boss';
    stageTime = STAGE_LEN;
    rng.state = (SEED + 104729 * (i + 1)) | 0;
    startBossAttack(i);
    audioSetMode(i === 5 ? 'final' : 'boss');
  },
  setBossHp: function (v) { boss.hp = v; },
  setPos: function (x, y) { player.x = x; player.y = y; },
  hurt: function () { player.invuln = 0; hitPlayer(); },
  togglePause: function () { isPaused = !isPaused; return isPaused; },
  structure: function () {
    return {
      attacks: ATTACKS.map(function (a) { return { name: a.name, spell: a.spell, timeout: a.timeout, hp: a.hp }; }),
      waves: WAVE_NAMES.length, waveNames: WAVE_NAMES.slice(),
      dialogue: DIALOGUE.map(function (l) { return { who: l.who, text: l.text }; }),
      stageLen: STAGE_LEN, waveLen: WAVE_LEN, bossLen: BOSS_LEN,
      seed: SEED,
    };
  },
  skipDeclaration: function () { if (G.declareT > 0) { G.declareT = 1; updateDeclaration(); } },
  audio: function () { return { ctx: !!audioCtx, engine: !!A, mode: audioMode, muted: audioMuted }; },
  offlineAudio: function (mode, sec) { return audioOfflineRender(mode, sec); },
};

requestAnimationFrame(loop);
