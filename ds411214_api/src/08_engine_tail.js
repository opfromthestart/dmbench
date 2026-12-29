// --- AUDIO CONTEXT (Procedural Music) ---
let audioCtx = null;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
window.addEventListener('keydown', initAudio, { once: true });

// --- COLLISION ---
function circleCollide(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return (dx*dx + dy*dy) < ((a.r || a.hitbox) + (b.r || b.hitbox)) ** 2;
}
