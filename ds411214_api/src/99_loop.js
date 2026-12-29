// --- (added) extra keys: mute, audio unlock, stop arrow/space scrolling ---
window.addEventListener('keydown', function (e) {
  const k = e.key.toLowerCase();
  if (k === 'm') audioSetMuted(!AUDIO.muted);
  if (audioCtx && !AUDIO.ready) audioInit();
  if (k === ' ' || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') {
    if (e.preventDefault) e.preventDefault();
  }
});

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
