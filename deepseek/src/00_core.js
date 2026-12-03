// ============================================================================
//  SENBONZAKURA ~ A Thousand Blossoms Bloom
//  A danmaku stage built on the supplied engine skeleton.
//
//  Seed: 42
//  Controls: Arrows/WASD move · Z/Space shoot · Shift focus/slow · P pause
//            Z/Space also advances dialogue · M mute · R restarts the run
//
//  Lore: staged on Kurosa-P's "Senbonzakura" (Hatsune Miku, 2011) - a Taisho
//        roman festival night kept from ending. Player: Kagamine Rin. Boss:
//        Hatsune Miku, the blossom keeper. Motifs: paper lanterns, kitsune
//        masks, festival doves, cherry petals, sen coins, war fans, katana.
//  Art: 11 procedural textures drawn in tools/gen_art*.py (flat woodblock
//       fills, ink contours, paper grain) and inlined here as data URIs.
//       3 enemy sprites, 6 bullet sprites, player, boss, background, branches.
//
//  Structure: 10 stage waves -> conversation -> 6-phase boss
//             (Nonspell, Spell, Nonspell, Spell, Nonspell, Spell)
//
//  Timeline map, 60 ticks per second, 18,100 gameplay ticks = 5:01
//  ---------------------------------------------------------------------------
//  00:00 – 01:55   STAGE      6,900 ticks, 10 named waves
//                             wave 1    0 –  600  Lantern Vigil
//                             wave 2  600 – 1260  Foxfire Procession
//                             wave 3 1260 – 1920  Dove Sortie
//                             wave 4 1920 – 2640  Blossom Screen   (moving gap)
//                             wave 5 2640 – 3360  Coin Serenade
//                             wave 6 3360 – 4080  Pinwheel Verse
//                             wave 7 4080 – 4860  Festival March
//                             wave 8 4860 – 5580  Crossfire
//                             wave 9 5580 – 6300  Petal Pentagon
//                             wave 10 6300 – 6900 Thousand Blossoms
//  01:55           DIALOGUE   12 lines, game clock frozen, timer not counted
//  01:55 – 05:01   BOSS       11,200 ticks, six attacks
//                             1 nonspell 1600  First Movement  ~ Roman March
//                             2 spell    2000  Senbonzakura
//                             3 nonspell 1700  Second Movement ~ War Fan
//                             4 spell    2100  Kagura of Twin Blades
//                             5 nonspell 1750  Third Movement  ~ Pigeon Relay
//                             6 spell    2050  Cho Senbonzakura
//  Every attack ends early when its HP pool empties; otherwise the on-screen
//  countdown runs out and the fight moves on. Each attack begins with a short
//  silence for the card declaration, which doubles as the inter-phase breather.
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
let rng = new PRNG(SEED);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const TICK_RATE = 60;
const TICK_MS = 1000 / TICK_RATE;
let lastTime = 0, accumulator = 0, currentTick = 0, isPaused = false;

// --- INPUT ---
const keys = {};
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === 'p') isPaused = !isPaused;
  if (k === 'z' || e.key === ' ') keys['shoot'] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  keys[k] = false;
  if (k === 'z' || e.key === ' ') keys['shoot'] = false;
});

/*__ASSETS__*/

const W = 480, H = 640;
const BX0 = 8, BX1 = 472, BY0 = 18, BY1 = 632;

const INK = '#171325';
const CREAM = '#f4ead6';
const VERM = '#cc3b33';
const GOLD = '#e0b154';
const PINK = '#f6b3c4';
const TEAL = '#3fc0b4';

let imagesReady = false;
function loadAssets() {
  const names = Object.keys(ASSET_DATA);
  let done = 0;
  glowSprite = makeGlow();
  for (const n of names) {
    const im = new Image();
    im.onload = () => { if (++done === names.length) imagesReady = true; };
    im.onerror = () => { if (++done === names.length) imagesReady = true; };
    im.src = ASSET_DATA[n];
    IMG[n] = im;
  }
}
const IMG = {};

function resetRng() { rng = new PRNG(SEED); }
