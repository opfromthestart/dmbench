// ============================================================================
//  ASSET LOADING, UPDATE, CORE LOOP
// ============================================================================

let imagesReady = false;
function loadAssets() {
  const names = Object.keys(ASSET_DATA);
  let done = 0;
  const ready = () => { if (++done === names.length) imagesReady = true; };
  for (const n of names) {
    const im = new Image();
    im.onload = ready;
    im.onerror = ready;
    im.src = ASSET_DATA[n];
    IMG[n] = im;
  }
  if (!names.length) imagesReady = true;
}
loadAssets();

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    b.t++;
    if (b.life === 1) { bullets.splice(i, 1); continue; }
    if (b.fn) b.fn(b, b.t);
    b.vx += b.ax; b.vy += b.ay;
    if (b.curve) {
      const c = Math.cos(b.curve), s = Math.sin(b.curve);
      const vx = b.vx * c - b.vy * s;
      b.vy = b.vx * s + b.vy * c; b.vx = vx;
    }
    b.x += b.vx + Math.sin(b.t * 0.07) * b.waveAmp;
    b.y += b.vy + Math.cos(b.t * 0.07) * b.wave;
    b.ang += b.spin;
    if (b.x < -40 || b.x > W + 40 || b.y < -50 || b.y > H + 50) bullets.splice(i, 1);
  }
}

function decayTimers() {
  if (banner.t > 0 && banner.t < 9999) banner.t--;
  if (cardBanner.t > 0) cardBanner.t--;
  if (shake > 0) shake--;
  if (flashScreen > 0) flashScreen--;
}

// --- YOUR GAME LOGIC ---
function update() {
  if (restartPressed) { restartPressed = false; resetGame(); return; }
  if (mutePressed) { mutePressed = false; toggleMute(); }
  if (isPaused) return;

  if (state === 'dialogue') { updateDialogue(); advancePressed = false; return; }

  if (state === 'gameover' || state === 'clear') {
    decayTimers();
    updateFx();
    advancePressed = false;
    return;
  }

  currentTick++;
  stageTime++;
  decayTimers();

  updatePlayer();

  if (state === 'stage') {
    updateWaves();
    updateEnemies();
    updateShots();
    updateBullets();
    updateBeams();
    checkBulletCollisions();
    if (state === 'stage' && stageTime >= STAGE_END) startDialogue();
  } else if (state === 'boss') {
    updateBoss();
    updateShots();
    updateBullets();
    updateBeams();
    checkBulletCollisions();
  }
  updateFx();
  advancePressed = false;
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
requestAnimationFrame(loop);
