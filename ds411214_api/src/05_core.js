// --- DETERMINISM & CORE ---
const SEED = 42;
class PRNG {
  constructor(seed) { this.state = seed; }
  next() {
    this.state = (this.state + 0x6D2B79F5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(min, max) { return min + this.next() * (max - min); }
  int(min, max) { return Math.floor(this.range(min, max + 1)); }
}
const rng = new PRNG(SEED);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const TICK_RATE = 60;
const TICK_MS = 1000 / TICK_RATE;
let lastTime = 0, accumulator = 0, currentTick = 0, isPaused = false;

// --- INPUT ---
const keys = {};
window.addEventListener('keydown', e => {
  keys[e.key.toLowerCase()] = true;
  if(e.key.toLowerCase() === 'p') isPaused = !isPaused;
  if(e.key.toLowerCase() === 'z' || e.key === ' ') keys['shoot'] = true;
});
window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
  if(e.key.toLowerCase() === 'z' || e.key === ' ') keys['shoot'] = false;
});
