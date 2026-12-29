// ===========================================================================
//  STAGE WAVES  --  10 waves x 720 ticks = ticks 0..7200 (0:00 - 2:00)
//  Every enemy enters from off-screen, fights, and leaves over the top; the
//  next wave's enemies are already entering while the last wave's bullets are
//  still crossing the field, so the stage never has dead air.
// ===========================================================================
const WAVE_LEN = 720;

const WAVES = [
  { // ---------------------------------------------------------------- W1
    name: 'First Layer',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('doll', 110, -34, { ty: 150, spd: 3.0, life: 560, fire0: 14, fireEvery: 78 });
        spawnEnemy('doll', 240, -34, { ty: 122, spd: 3.3, life: 560, fire0: 10, fireEvery: 78 });
        spawnEnemy('doll', 370, -34, { ty: 150, spd: 3.0, life: 560, fire0: 14, fireEvery: 78 });
      }
      if (t === 250) {
        spawnEnemy('doll', 70, -34, { ty: 196, spd: 3.5, life: 400, fire0: 18, fireEvery: 74 });
        spawnEnemy('doll', 410, -34, { ty: 196, spd: 3.5, life: 400, fire0: 34, fireEvery: 74 });
      }
      if (t === 130) {
        spawnEnemy('doll', 176, -34, { ty: 186, spd: 3.6, life: 300, fire0: 14, fireEvery: 74 });
        spawnEnemy('doll', 304, -34, { ty: 186, spd: 3.6, life: 300, fire0: 26, fireEvery: 74 });
      }
      if (t === 430) {
        spawnEnemy('doll', 152, -34, { ty: 158, spd: 3.4, life: 240, fire0: 14, fireEvery: 68 });
        spawnEnemy('doll', 240, -34, { ty: 128, spd: 3.6, life: 240, fire0: 12, fireEvery: 68 });
        spawnEnemy('doll', 328, -34, { ty: 158, spd: 3.4, life: 240, fire0: 14, fireEvery: 68 });
      }
    },
  },
  { // ---------------------------------------------------------------- W2
    name: 'Gramophone Row',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('gramo', 108, -36, { ty: 130, spd: 3.2, life: 600, fire0: 20, fireEvery: 8, ang: 0.30, fireSpeed: 1.85, fireCurve: 0.20 });
        spawnEnemy('gramo', 372, -36, { ty: 130, spd: 3.2, life: 600, fire0: 30, fireEvery: 8, ang: 2.10, fireSpeed: 1.85, fireCurve: 0.20 });
      }
      if (t === 210) {
        spawnEnemy('gramo', 240, -36, { ty: 94, spd: 3.5, life: 400, fire0: 22, fireEvery: 9, arms: 1, ang: 1.0, fireSpeed: 1.75, fireCurve: 0.16 });
      }
      if (t === 430) {
        spawnEnemy('doll', 62, -34, { ty: 176, spd: 3.5, life: 230, fire0: 16, fireEvery: 66 });
        spawnEnemy('doll', 418, -34, { ty: 176, spd: 3.5, life: 230, fire0: 30, fireEvery: 66 });
      }
    },
  },
  { // ---------------------------------------------------------------- W3
    name: 'Thread Curtains',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('spool', 84, -36, { ty: 132, spd: 3.2, life: 620, fire0: 24, fireEvery: 138, gapPhase: 0.0, gapW: 108, spacing: 30, aimEvery: 80 });
        spawnEnemy('spool', 396, -36, { ty: 132, spd: 3.2, life: 620, fire0: 96, fireEvery: 138, gapPhase: 1.7, gapW: 108, spacing: 30, aimEvery: 80 });
      }
      if (t === 150) {
        spawnEnemy('doll', 200, -34, { ty: 172, spd: 3.5, life: 290, fire0: 18, fireEvery: 72 });
        spawnEnemy('doll', 280, -34, { ty: 172, spd: 3.5, life: 290, fire0: 30, fireEvery: 72 });
      }
      if (t === 470) {
        spawnEnemy('dollG', 140, -34, { ty: 152, spd: 3.5, life: 240, fire0: 14, fireEvery: 44 });
        spawnEnemy('dollG', 340, -34, { ty: 152, spd: 3.5, life: 240, fire0: 26, fireEvery: 44 });
      }
    },
  },
  { // ---------------------------------------------------------------- W4
    name: 'Mirror Twins',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('twin', -34, 212, { vx: 2.9, sweep: 52, life: 250, fire0: 12, fireEvery: 38 });
        spawnEnemy('twin', 514, 262, { vx: -2.9, sweep: 44, life: 250, fire0: 20, fireEvery: 38 });
      }
      if (t === 150) {
        spawnEnemy('twin', -34, 300, { vx: 3.2, sweep: 40, life: 230, fire0: 12, fireEvery: 36 });
        spawnEnemy('twin', 514, 180, { vx: -3.2, sweep: 40, life: 230, fire0: 20, fireEvery: 36 });
      }
      if (t === 320) {
        spawnEnemy('mirror', 120, -36, { ty: 152, spd: 3.4, life: 340, fire0: 18, fireEvery: 92, ringEvery: 180 });
        spawnEnemy('mirror', 360, -36, { ty: 152, spd: 3.4, life: 340, fire0: 40, fireEvery: 92, ringEvery: 180 });
      }
      if (t === 500) {
        spawnEnemy('twin', -34, 336, { vx: 3.7, sweep: 36, life: 150, fire0: 12, fireEvery: 34 });
        spawnEnemy('twin', 514, 316, { vx: -3.7, sweep: 36, life: 150, fire0: 12, fireEvery: 34 });
      }
    },
  },
  { // ---------------------------------------------------------------- W5
    name: 'Bouncing Shells',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('mirror', 140, -36, { ty: 142, spd: 3.2, life: 600, fire0: 18, fireEvery: 74, ringEvery: 130 });
        spawnEnemy('mirror', 340, -36, { ty: 142, spd: 3.2, life: 600, fire0: 54, fireEvery: 74, ringEvery: 130 });
      }
      if (t === 300) {
        spawnEnemy('top', 240, -36, { cx: 240, cy: 166, orbitR: 116, orbitW: 0.019, spd: 3.0, life: 360, fire0: 22, fireEvery: 7, fireSpeed: 1.9, fireCurve: 0.15, arms: 3, ang: 0 });
      }
      if (t === 540) {
        spawnEnemy('dollV', 100, -34, { ty: 122, spd: 3.5, life: 160, fire0: 12, fireEvery: 78 });
        spawnEnemy('dollV', 380, -34, { ty: 122, spd: 3.5, life: 160, fire0: 30, fireEvery: 78 });
      }
    },
  },
  { // ---------------------------------------------------------------- W6
    name: 'Carousel',
    step: function (t) {
      if (t === 0) {
        for (let i = 0; i < 6; i++) {
          spawnEnemy('doll', 240, -34, {
            orbit: true, cx: 240, cy: 176, orbitRx: 128, orbitRy: 62, a0: i * TAU / 6, orbitW: 0.0125,
            spd: 3.2, life: 560, fire0: 20, fireEvery: 58, burn: true,
          });
        }
      }
      if (t === 330) {
        spawnEnemy('dollV', 240, -34, { ty: 118, spd: 3.6, life: 300, fire0: 16, fireEvery: 84 });
      }
      if (t === 470) {
        spawnEnemy('dollG', 120, -34, { ty: 160, spd: 3.6, life: 200, fire0: 14, fireEvery: 46 });
        spawnEnemy('dollG', 360, -34, { ty: 160, spd: 3.6, life: 200, fire0: 14, fireEvery: 46 });
      }
    },
  },
  { // ---------------------------------------------------------------- W7
    name: 'Spiral Loom',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('top', -36, 190, { cx: 240, cy: 190, orbitR: 198, orbitSquash: 0.55, orbitW: 0.020, spd: 3.2, life: 620, fire0: 26, fireEvery: 9, fireSpeed: 1.85, fireCurve: 0.13, arms: 2, ang: 0 });
        spawnEnemy('top', 516, 210, { cx: 240, cy: 190, orbitR: 198, orbitSquash: 0.55, orbitW: -0.020, spd: 3.2, life: 620, fire0: 34, fireEvery: 9, fireSpeed: 1.85, fireCurve: -0.13, arms: 2, ang: PI });
      }
      if (t === 300) {
        spawnEnemy('twin', -34, 268, { vx: 3.4, sweep: 54, life: 190, fire0: 14, fireEvery: 44 });
        spawnEnemy('twin', 514, 288, { vx: -3.4, sweep: 54, life: 190, fire0: 14, fireEvery: 44 });
      }
      if (t === 520) {
        spawnEnemy('doll', 160, -34, { ty: 150, spd: 3.6, life: 150, fire0: 12, fireEvery: 66 });
        spawnEnemy('doll', 320, -34, { ty: 150, spd: 3.6, life: 150, fire0: 24, fireEvery: 66 });
      }
    },
  },
  { // ---------------------------------------------------------------- W8
    name: 'Nest Unfolding',
    step: function (t) {
      const cols = [104, 240, 376];
      if (t === 0) for (const x of cols) spawnEnemy('doll', x, -34, { ty: 136, spd: 3.4, life: 260, fire0: 18, fireEvery: 70 });
      if (t === 80) for (const x of cols) spawnEnemy('dollG', x, -34, { ty: 196, spd: 3.6, life: 240, fire0: 14, fireEvery: 58 });
      if (t === 300) for (const x of cols) spawnEnemy('doll', x, -34, { ty: 148, spd: 3.6, life: 250, fire0: 16, fireEvery: 66 });
      if (t === 430) {
        spawnEnemy('gramo', 240, -36, { ty: 100, spd: 3.4, life: 230, fire0: 20, fireEvery: 10, ang: 0.6, fireSpeed: 1.8, fireCurve: 0.17 });
      }
      if (t === 560) {
        spawnEnemy('twin', -34, 258, { vx: 3.6, sweep: 42, life: 140, fire0: 12, fireEvery: 42 });
        spawnEnemy('twin', 514, 238, { vx: -3.6, sweep: 42, life: 140, fire0: 20, fireEvery: 42 });
      }
    },
  },
  { // ---------------------------------------------------------------- W9
    name: 'Crossed Threads',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('spool', 70, -36, { ty: 120, spd: 3.2, life: 640, fire0: 22, fireEvery: 160, gapPhase: 0.6, gapW: 108, spacing: 28, aimEvery: 110 });
        spawnEnemy('spool', 410, -36, { ty: 120, spd: 3.2, life: 640, fire0: 100, fireEvery: 160, gapPhase: 2.5, gapW: 108, spacing: 28, aimEvery: 110 });
      }
      if (t === 190) {
        spawnEnemy('doll', 180, -34, { ty: 168, spd: 3.5, life: 280, fire0: 16, fireEvery: 70 });
        spawnEnemy('doll', 300, -34, { ty: 168, spd: 3.5, life: 280, fire0: 28, fireEvery: 70 });
      }
      if (t === 400) {
        spawnEnemy('mirror', 120, -36, { ty: 152, spd: 3.4, life: 280, fire0: 20, fireEvery: 104, ringEvery: 200 });
        spawnEnemy('mirror', 360, -36, { ty: 152, spd: 3.4, life: 280, fire0: 48, fireEvery: 104, ringEvery: 200 });
      }
      if (t === 560) {
        spawnEnemy('doll', 240, -34, { ty: 150, spd: 3.6, life: 120, fire0: 14, fireEvery: 62 });
      }
    },
  },
  { // ---------------------------------------------------------------- W10
    name: 'Matryoshka Gate',
    step: function (t) {
      if (t === 0) {
        spawnEnemy('gramo', 116, -36, { ty: 112, spd: 3.3, life: 620, fire0: 20, fireEvery: 10, ang: 0.2, fireSpeed: 1.85, fireCurve: 0.19 });
        spawnEnemy('gramo', 364, -36, { ty: 112, spd: 3.3, life: 620, fire0: 32, fireEvery: 10, ang: 2.2, fireSpeed: 1.85, fireCurve: 0.19 });
      }
      if (t === 110) {
        spawnEnemy('doll', 200, -34, { ty: 172, spd: 3.6, life: 300, fire0: 16, fireEvery: 66 });
        spawnEnemy('doll', 280, -34, { ty: 172, spd: 3.6, life: 300, fire0: 26, fireEvery: 66 });
      }
      if (t === 250) {
        spawnEnemy('mirror', 82, -36, { ty: 178, spd: 3.5, life: 300, fire0: 18, fireEvery: 100, ringEvery: 190 });
        spawnEnemy('mirror', 398, -36, { ty: 178, spd: 3.5, life: 300, fire0: 42, fireEvery: 100, ringEvery: 190 });
      }
      if (t === 400) {
        spawnEnemy('dollG', 160, -34, { ty: 150, spd: 3.7, life: 190, fire0: 14, fireEvery: 46 });
        spawnEnemy('dollG', 320, -34, { ty: 150, spd: 3.7, life: 190, fire0: 14, fireEvery: 46 });
      }
      if (t === 520) {
        spawnEnemy('top', 240, -36, { cx: 240, cy: 168, orbitR: 118, orbitW: 0.024, spd: 3.2, life: 150, fire0: 16, fireEvery: 8, fireSpeed: 1.95, fireCurve: 0.16, arms: 2, ang: 0 });
      }
    },
  },
];
