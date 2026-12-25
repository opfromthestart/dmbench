// ============================================================================
//  KAGEROU DAZE ~ Serpent of the Endless Dusk
//  A stage-4-style danmaku built on the supplied engine skeleton.
//
//  Seed: 42
//  Controls: Arrows/WASD (Move) · Z/Space (Shoot, advance dialogue)
//            Shift (Focus/Slow - "Eye of Stillness") · X (Bomb)
//            P (Pause) · M (Mute) · R (Restart after GAME OVER / CLEARED)
//
//  Lore: staged in Jin's "Kagerou Daze" (Hatsune Miku, 2011) - the town is
//        trapped in an endless summer dusk, a heat-haze loop where snakes
//        slip out of opened eyes. Player: KIDO TSUBOMI of the Mekakushi-dan,
//        staff in hand, wielder of the Eye of Stillness. Boss: MOMO KISARAGI,
//        self-proclaimed idol, her Heatstroke Eye leaking snakes into the
//        dusk - she thinks the apocalypse is her concert. Motifs: wiggling
//        snake bullets,mekakushi eye sigils, cicadas, riverbank at sunset,
//        streetlamp spotlights, heat haze, idol hearts and stars, mic drops.
//
//  Structure: 10 stage waves -> 10-line dialogue (clock frozen) -> boss with
//             exactly 6 attacks: Nonspell, Spell, Nonspell, Spell, Nonspell,
//             Spell. All randomness comes from the seeded PRNG below; the
//             same seed + same inputs always produces the same run.
//
//  Timeline map (60 ticks/s). The gameplay clock is stageTime; dialogue is
//  frozen and NOT counted. Stage + the six attack budgets total exactly
//  18,000 ticks; spell declarations (495t) and the boss death sequence
//  (150t) also run on the clock, so a full clear reads ~18,650t ≈ 5:10 —
//  inside the 16k–20k target. Same seed + same inputs = identical run.
//  ---------------------------------------------------------------------------
//  00:00 - 02:00   STAGE      7,200 ticks, 10 waves
//     w1     0 -  700   Cicada Chorus        (sine sweeps, loose notes)
//     w2   700 - 1400   Bottle Roll          (rolling bursts, line dodge)
//     w3  1400 - 2100   Fan Serenade         (hovering uchiwa spreads)
//     w4  2100 - 2900   Serpent Column       (sine-column weave, jabs)
//     w5  2900 - 3700   Streetlamp Vigil     (sweeping lamp beams: restrict)
//     w6  3700 - 4500   Eye of Heatstroke    (telegraphed homing gazes)
//     w7  4500 - 5300   Pincer March         (two-sided crossfire, mid gap)
//     w8  5300 - 6100   Snake Wall           (descending wall, moving gap)
//     w9  6100 - 6700   Heat Haze Storm      (layered ring pressure)
//     w10 6700 - 7200   Serpent Prelude      (Constrictor mini-boss)
//  02:00            DIALOGUE   10 lines, stage clock frozen (~25 s wall time)
//  02:00 - ~05:10   BOSS       six attacks, 10,800 attack ticks + declarations
//     A1 nonspell 1,400t  Dusk Patrol
//     A2 spell    2,000t  Heat Sign "Sasurring Sun-Snake"
//     A3 nonspell 1,550t  Spotlight Sweep
//     A4 spell    2,100t  Idol Sign "Curtain Call Fever"
//     A5 nonspell 1,650t  Heatstroke Swarm
//     A6 spell    2,100t  Daze Sign "Eternal Kagerou Loop"
//  Each attack also ends early if its HP pool empties; the countdown shown in
//  the HUD is the remaining tick budget. Every spell opens with a declaration
//  freeze (its breather) and every spell has mid-pattern breathers.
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

// --- GAME STATE ---
let entities = [];
let bullets = [];
let player = { x: 240, y: 550, r: 3, hitbox: 2.5, speed: 4.5, focusSpeed: 2.0, lives: 3, invuln: 0, shootCooldown: 0 };
let boss = { x: 240, y: 120, r: 24, hp: 0, maxHp: 0, phase: 0, timer: 0, active: false };
let stageTime = 0; // in ticks
let currentAttackName = "Stage Start";
let dialogueState = { active: false, lineIndex: 0, timer: 0, lines: [] };

// --- EXTENDED STATE (added around the skeleton, skeleton untouched) ---
const W = 480, H = 640;
const ST = { READY: 0, STAGE: 1, DIALOGUE: 2, BOSS: 3, CLEAR: 4, OVER: 5 };
let state = ST.READY;          // game phase machine
let score = 0;
let bombs = 3;
let enemies = [];              // stage enemies + mini-boss
let shots = [];                // player projectiles
let items = [];                // point items dropped by enemies
let fx = [];                   // cosmetic particles / rings / flashes
let waveIndex = -1;            // current stage wave (-1 before start)
let readyT = 0;                // pre-stage countdown
let endT = 0;                  // ticks spent in CLEAR/OVER screens
let shake = 0;                 // screen shake magnitude (ticks-driven, no wall clock)
let muted = false;
let bombFlash = 0;             // white flash alpha when a bomb fires
let prevShoot = false, prevBomb = false; // edge-detect latches

// --- TIMELINE CONSTANTS ---
const STAGE_TICKS = 7200;                    // 10 waves, 02:00
const DIALOGUE_TICKS = 999999;               // frozen clock placeholder
const BOSS_TICKS = 10800;                    // six attacks, 03:00

// --- SMALL HELPERS (all tick/PRNG driven; unseeded randomness never appears) ---
const TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
function lerp(a, b, t) { return a + (b - a) * t; }
function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
function angTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }

// Spawn a bullet. o: {x,y,vx,vy,r,type,life,homing,turn,grav, data:{...}}
function spawnBullet(o) {
  if (bullets.length > 1400) return null;
  const b = {
    x: o.x, y: o.y, vx: o.vx || 0, vy: o.vy || 0,
    r: o.r || 4, type: o.type || 'orb', age: 0,
    life: o.life || 900, homing: o.homing || 0, turn: o.turn || 0,
    grazed: false, dead: false, data: o.data || null, spin: o.spin || 0,
  };
  bullets.push(b);
  return b;
}
// velocity vector toward a point at given speed
function aimVec(x, y, tx, ty, speed) {
  const a = angTo(x, y, tx, ty);
  return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
}
// ring of n bullets around (x,y) at speed s, optional angle offset
function ring(x, y, n, s, off, type, r, data) {
  for (let i = 0; i < n; i++) {
    const a = off + i * TAU / n;
    spawnBullet({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, type, r, data });
  }
}
// aimed fan of n bullets centered on the player
function fan(x, y, n, spread, s, type, r, tx, ty, data) {
  const base = angTo(x, y, tx === undefined ? player.x : tx, ty === undefined ? player.y : ty);
  for (let i = 0; i < n; i++) {
    const a = base + (n === 1 ? 0 : (i / (n - 1) - 0.5) * spread);
    spawnBullet({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, type, r, data });
  }
}

// --- FX helpers (spawned only from update(); render never touches rng) ---
function addFx(o) { if (fx.length < 500) fx.push(Object.assign({ age: 0, life: 30 }, o)); }
function burst(x, y, color, n, spd, life) {
  for (let i = 0; i < n; i++) {
    const a = rng.range(0, TAU), v = rng.range(spd * 0.3, spd);
    addFx({ type: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, life: rng.int(life * 0.6, life), size: rng.range(1.5, 3.5) });
  }
}
function ringFx(x, y, color, maxR, life) { addFx({ type: 'ring', x, y, color, maxR, life }); }

// --- ITEMS (point motes; drift down, magnet toward player) ---
function dropItems(x, y, n, val) {
  for (let i = 0; i < n; i++) {
    items.push({ x: x + rng.range(-14, 14), y: y + rng.range(-10, 10), vx: rng.range(-0.6, 0.6), vy: rng.range(-1.6, -0.4), val: val || 100, age: 0 });
  }
}

// --- COLLISION (player hitbox is tiny: player.hitbox, not player.r) ---
// Base-engine helper, kept verbatim from the brief; used for shot vs enemy/boss.
function circleCollide(a, b) {
  const dx = a.x - b.x, dy = a.y - b.y;
  return (dx*dx + dy*dy) < ((a.r || a.hitbox) + (b.r || b.hitbox)) ** 2;
}
function playerHitBy(b) {
  const rr = b.r + player.hitbox;
  return dist2(b.x, b.y, player.x, player.y) < rr * rr;
}
function grazeCheck(b) {
  if (b.grazed) return;
  const rr = b.r + player.hitbox + 11;
  if (dist2(b.x, b.y, player.x, player.y) < rr * rr) {
    b.grazed = true; score += 50;
    addFx({ type: 'graze', x: player.x, y: player.y, life: 14 });
  }
}

// --- DEBUG / TEST HOOK (used by tools/; inert during normal play) ---
window.__DMB = {
  get state() { return state; }, set state(v) { state = v; },
  get stageTime() { return stageTime; }, set stageTime(v) { stageTime = v; },
  get currentTick() { return currentTick; },
  keys, bullets, enemies, shots, items, fx, player, boss, rng,
  get score() { return score; },
  get bombs() { return bombs; },
  get waveIndex() { return waveIndex; },
  get atks() { return ATKS; },
  get waves() { return WAVES; },
  get dialogue() { return dialogueState; },
  get announce() { return announceText; },
  render: () => render(),
  tick(n) { for (let i = 0; i < n; i++) update(); },
  setKeys(o) { Object.assign(keys, o); },
  god(v) { player.invuln = v ? 1e9 : 0; },
  jumpBoss(i) { startBoss(i || 0); },
  jumpStage(t) { stageTime = t; },
};