// --- GAME STATE ---
let entities = [];
let bullets = [];
let player = { x: 240, y: 550, r: 3, hitbox: 2.5, speed: 4.5, focusSpeed: 2.0, lives: 3, invuln: 0, shootCooldown: 0 };
let boss = { x: 240, y: 120, r: 24, hp: 0, maxHp: 0, phase: 0, timer: 0, active: false };
let stageTime = 0; // in ticks
let currentAttackName = "Stage Start";
let dialogueState = { active: false, lineIndex: 0, timer: 0, lines: [] };

// --- (added) BOOKKEEPING FOR THE STAGE ABOVE ---
// The base objects keep their original fields; the extras below only add data.
const VIEW_W = 480, VIEW_H = 640;
const STAGE_LEN = 7200;     // stage clock 0..7200   (2:00)
const BOSS_START = 7200;     // dialogue ends, boss begins
const BOSS_LEN = 10800;    // boss clock 7200..18000 (3:00)
const LEVEL_LEN = 18000;   // 5:00 total gameplay time
const PLAYER_TOP = 76, PLAYER_BOT = 584, PLAYER_LEFT = 12, PLAYER_RIGHT = 468;

let shots = [];       // player projectiles
let sparks = [];       // cosmetic particles (never read by gameplay)
let rings = [];       // cosmetic shockwaves
let score = 0, grazeCount = 0, graze = 0;
let gameState = 'title';   // title | stage | dialogue | boss | clear | over
let waveIndex = 0, waveClock = 0, waveName = 'First Layer';
let attackIndex = 0, attackClock = 0, attackDecl = 0;
let bossMirror = { x: 240, y: 120, on: false, alpha: 1, dir: 1 };   // A4 second image
let bossDrag = 0;          // cosmetic: boss hit flash
let playerShotClock = 0;
let playerFocus = false;
let screenShake = 0;
let deathClock = 0;
let clearClock = 0;
let bannerText = '', bannerTimer = 0, bannerKind = 0;
let musicTrack = 'none';
let frameCount = 0;
let godMode = false;       // test hook only -- set by tools, never by gameplay
let autoShoot = false;     // test hook only
let hitFlash = 0;
let lastHitReason = '';
let lastHitType = '';
let lastHitAt = '';
let deathCount = 0;
let stageEvents = [];
