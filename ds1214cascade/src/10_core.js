// --- HEADER COMMENT ---
// ============================================================================
//  LAGTRAIN — "The 5:00 That Never Comes"      (danmaku_bench entry: ds1214cascade)
// ============================================================================
//  Seed      : 42. Every gameplay random draw comes from the single PRNG
//              defined below (`rng`, the exact mulberry-style generator from
//              the base engine).  The unseeded random function is never
//              used anywhere in this file (grep the build to confirm).
//              Decorative particles and audio noise use separate fixed PRNGs so
//              they can never perturb the gameplay sequence.  Physics, spawns
//              and patterns read only currentTick / stageTime and counters kept
//              on entities — never wall-clock time.  Same seed + same inputs =
//              identical run (tools/sim.js replays and compares state hashes).
//
//  Controls  : Arrows / WASD ... move             Z or Space ... shoot (hold)
//              Shift ............ focus: slow move, tight strong shot,
//                                  visible hitbox ring and precise hitbox dot
//              X ................ bomb: clears bullets, hurts everything,
//                                  short invulnerability (3 per run)
//              Z / Space ........ during dialogue: finish line / next line
//              P ................ pause            M ... mute / unmute music
//              B ................ on the title: boss practice (dialogue + boss only)
//              R ................ refresh / replay from the title or end screen
//
//  Theme     : A rain-soaked rural station whose clock is stuck at 5:00,
//              inspired by Inabakumori's vocal-synth song "Lagtrain" (Kaai
//              Yuki / "Osage-chan").  The last train never comes because its
//              Conductor keeps the signal down.
//              Player: Kaai Yuki — weary schoolgirl with long dark hair and a
//                      red ribbon, escaping the endless wait.
//              Boss  : Hatsune Miku — "The 5:00 Conductor", teal twintails and
//                      conductor cap, who refuses to let the music end.
//              Motifs: the station clock, signal semaphores, crossing gates,
//                      umbrellas and rain, luggage, ticket gates, pigeons,
//                      paper cranes, stationmaster's aide Kasane Teto, and the
//                      passing train itself.
//
//  Structure & 4-minute timeline map (60 ticks/s; 18,000 gameplay ticks):
//   STAGE   ticks     0 –  7,200  (2:00) — 10 named waves, 720 ticks (12 s) each:
//     W1  Five O'Clock Pigeons    (pigeons sweep in from both sides)
//     W2  Waiting Passengers      (umbrella passengers walk in and stop to fire)
//     W3  Semaphore Maintenance   (two signal lamps, sweeping arms, Teto crosses)
//     W4  Luggage Claim           (rolling luggage carts, paired ring waves)
//     W5  Ticket Gate Gauntlet    (three gates stamp descending ticket columns)
//     W6  Clock Tower Pinwheel    (two clocks spin counter-rotating spirals)
//     W7  Passing Rain Shower     (rain clouds drift across and drop columns)
//     W8  Paper Crane Wish        (cranes loop on curves, fire orbiting wind)
//     W9  Rush Hour Crossing      (trains telegraph and sweep, lamps + gates)
//     W10 Stationmaster's Aide    (Kasane Teto's drill spiral + fan duel)
//   DIALOGUE 10 lines, back-and-forth between Yuki and Miku.  The level clock
//             is FROZEN here (this section does not count toward level time).
//   BOSS    ticks  7,200 – 18,000 (3:00) — exactly 6 attacks, NS S NS S NS S:
//     1. Nonspell  "Platform 5:00"                     (timeout 1,200 ticks)
//     2. SPELL     Eternity Sign 「Delayed Departure」   (timeout 2,100)
//     3. Nonspell  "Crossing Gate"                     (timeout 1,380)
//     4. SPELL     Rain Sign 「Umbrella Downpour」       (timeout 2,100)
//     5. Nonspell  "Last Train Rush"                   (timeout 1,560)
//     6. SPELL     Lag Sign 「The 5:00 That Never Comes」 (timeout 2,460, final)
//   Every spell has an announced declaration card; spell declarations and the
//   dialogue pause the level clock.  Attack timeouts sum to 10,800 ticks, so a
//   full run ends at stageTime = 18,000 (~5:00 plus declarations = ~5:08).
//   Capturing an attack early shortens it a little; the run always stays inside
//   the 16,000–20,000 tick window.  CLEAR and GAME OVER overlays instruct the
//   player to press R / refresh.
// ============================================================================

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
// Decorative-only streams (never used for gameplay decisions).
const fxRng = new PRNG(0x51F15E);
const audioRng = new PRNG(0xA0D10);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const TICK_RATE = 60;
const TICK_MS = 1000 / TICK_RATE;
let lastTime = 0, accumulator = 0, currentTick = 0, isPaused = false;

// --- INPUT ---
const keys = {};
const press = {}; // latched keydowns so a very quick tap is never missed between frames
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (!e.repeat) press[k] = true;
  if (k === 'p' && !e.repeat) isPaused = !isPaused;
  if (k === 'z' || e.key === ' ') keys['shoot'] = true;
  if (k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright' || e.key === ' ') e.preventDefault();
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  keys[k] = false;
  if (k === 'z' || e.key === ' ') keys['shoot'] = false;
});

// --- GAME STATE ---
let entities = [];
let bullets = [];
let player = { x: 240, y: 550, r: 3, hitbox: 2.5, speed: 4.5, focusSpeed: 2.0, lives: 3, invuln: 0, shootCooldown: 0 };
let boss = { x: 240, y: 120, r: 24, hp: 0, maxHp: 0, phase: 0, timer: 0, active: false };
let stageTime = 0; // in ticks
let currentAttackName = "Stage Start";
let dialogueState = { active: false, lineIndex: 0, timer: 0, lines: [] };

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
