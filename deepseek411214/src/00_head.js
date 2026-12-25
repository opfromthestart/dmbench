// ============================================================================
//  MESMERIZER ~ Midnight Hypnosis Hour
//  A Touhou-style danmaku stage built on the supplied engine skeleton.
// ----------------------------------------------------------------------------
//  Seed: 42
//  Controls: Arrows/WASD (Move) · Z/Space (Shoot, advance dialogue, start) ·
//            Shift (Focus: slow, tight shot, visible hitbox) · X (Bomb) ·
//            P (Pause) · M (Mute) · R (Restart on end screens)
//  Structure: Title -> 10 stage waves -> 12-line dialogue (clock frozen) ->
//             boss: Nonspell, Spell, Nonspell, Spell, Nonspell, Spell.
//
//  TIMELINE MAP (60 ticks/sec, level clock = stageTime; dialogue excluded)
//  ---------------------------------------------------------------------------
//   00000-07200  STAGE  (2:00) ten waves, 600-780 ticks each:
//                  1 Test Pattern      (600)  two TVs: aimed fans, then rings
//                  2 Static Cling      (660)  side-crossing TVs + gapped ring
//                  3 Card Trick        (720)  card soldiers + moving-gap walls
//                  4 Sound Check       (720)  three boomboxes, gapped rings
//                  5 Lollipop Rain     (780)  splitting candy + edge columns
//                  6 Carousel Run      (720)  sine-flying horses, spirals
//                  7 Marionette Strings(780)  telegraphed aimed strings
//                  8 Channel Flip      (720)  coordinated rotating patterns
//                  9 Broadcast Tower   (780)  mini-boss mic + boomboxes
//                 10 Season Finale     (720)  cards, horses, walls, TVs
//   07200        Dialogue: 12 lines, input-driven, stageTime frozen.
//   07200-18350  BOSS (3:05, 10800 pattern ticks + 350 declaration ticks)
//                Hatsune Miku "Mesmerizer":
//                  NS 1 Test Pattern Panic   (1200)  counter-rotating spiral + aimed fans
//                  S  2 Hypnotic Carousel    (2400)  spoke spiral / side rings / double / finale
//                  NS 3 Channel Surfer       (1200)  three-channel pattern broadcast
//                  S  4 Spotlight Serenade   (2400)  six spotlight poses, sweeps + gapped rings
//                  NS 5 Feedback Loop        (1200)  twin counter spirals, direction flips
//                  S  6 MESMERIZER: Infinite Hypnosis (2400) five sub-phases with breathers
//   18350        Boss down -> STAGE CLEARED. 0 lives -> GAME OVER (Z continues).
//
//  LORE: setting inspired by "Mesmerizer" (Satsuki / 32ki, Hatsune Miku &
//  Kasane Teto). Player: Kasane Teto, chimera, red drills, refusing to be
//  hypnotised. Boss: Hatsune Miku, sweet-voiced host of the Midnight Hypnosis
//  Hour. Motifs: hypnotic spirals, giant eyes, CRT televisions, playing-card
//  soldiers, candy / lollipops, carousel horses, marionettes, microphones.
//
//  HUD: top band = lives (hearts), spell bombs (teal stars), score, boss HP bar
//  (or stage progress), 6 phase stars (or 10 wave squares), current attack /
//  wave name, spell-card countdown + SPELL/NONSPELL tag (boss only).
//  Bottom band = graze counter, level clock, FOCUS indicator, seed.
//
//  Determinism: every random draw comes from the seeded PRNG `rng`; nothing in
//  the game logic reads wall-clock time; rendering never consumes randomness.
//  Same seed + same inputs = identical run.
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

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const TICK_RATE = 60;
const TICK_MS = 1000 / TICK_RATE;
let lastTime = 0, accumulator = 0, currentTick = 0, isPaused = false;

// --- FIELD GEOMETRY ---
const W = 480, H = 640;
const FIELD_TOP = 54, FIELD_BOTTOM = 612;

// --- INPUT ---
const keys = {};
const pressed = {};
function canonKeys(e) {
  const k = e.key;
  const l = k.length === 1 ? k.toLowerCase() : k;
  const out = [];
  if (k === 'ArrowLeft' || l === 'a') out.push('left');
  if (k === 'ArrowRight' || l === 'd') out.push('right');
  if (k === 'ArrowUp' || l === 'w') out.push('up');
  if (k === 'ArrowDown' || l === 's') out.push('down');
  if (l === 'z' || k === ' ') { out.push('shoot'); out.push('z'); out.push('ok'); }
  if (k === 'Enter') out.push('ok');
  if (k === 'Shift') out.push('focus');
  if (l === 'p') out.push('pause');
  if (l === 'm') out.push('mute');
  if (l === 'x') out.push('bomb');
  if (l === 'r') out.push('restart');
  out.push(l);
  return out;
}
window.addEventListener('keydown', e => {
  const ks = canonKeys(e);
  for (let i = 0; i < ks.length; i++) {
    if (!keys[ks[i]]) pressed[ks[i]] = true;
    keys[ks[i]] = true;
  }
  if (e.key === ' ' || e.key.indexOf('Arrow') === 0) e.preventDefault();
});
window.addEventListener('keyup', e => {
  const ks = canonKeys(e);
  for (let i = 0; i < ks.length; i++) keys[ks[i]] = false;
});

// --- GAME STATE ---
let entities = [];
let bullets = [];
let player = {
  x: 240, y: 560, r: 3, hitbox: 2.6, speed: 4.5, focusSpeed: 2.0,
  lives: 3, invuln: 0, shootCooldown: 0,
  focus: false, graze: 0, score: 0, shotT: 0, hitFlash: 0, bombs: 3, bombT: 0
};
let boss = {
  x: 240, y: 120, r: 24, hp: 0, maxHp: 0, phase: 0, timer: 0, active: false,
  atkT: 0, atkDur: 0, declT: 0, invuln: 0, flash: 0, dead: false, sub: 0
};
let stageTime = 0; // in ticks; level clock (dialogue excluded)
let currentAttackName = "Stage Start";
let dialogueState = { active: false, lineIndex: 0, timer: 0, lines: [], reveal: 0, done: false };

// extended state (used by the modules below)
let gameState = 'title';     // title | stage | dialogue | boss | dying | clear | over
let stateT = 0;              // ticks inside the current state
let shake = 0;               // screen shake energy
let flashT = 0;              // full-screen flash ticks
let bgPhase = -1;            // which boss backdrop is showing
let bgFade = 0;              // backdrop crossfade ticks
let waveIndex = -1;          // current stage wave
let bannerT = 0, bannerName = '', bannerSub = '', bannerKind = 'wave';
let GOD = false;             // debug: invulnerable player
let muted = false;

// --- AUDIO CONTEXT (Procedural Music) ---
let audioCtx = null;
function initAudio() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    setupAudioGraph();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
window.addEventListener('keydown', initAudio, { once: true });

// --- COLLISION ---
function circleCollide(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return (dx * dx + dy * dy) < ((a.r || a.hitbox) + (b.r || b.hitbox)) ** 2;
}
