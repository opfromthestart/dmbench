// ============================================================================
//  STAGE: 10 waves (7200 ticks = 2:00). All enemies enter from the top edge or
//  from the side edges, fire from a visible muzzle flash, and exit off-screen.
// ============================================================================
function hoverAI(e) {
  const c = e.cfg;
  const spd = c.spd || 2.6;
  if (e.entering) {
    if (!followPath(e, spd)) return;
    e.entering = false; e.t2 = 0;
    e.baseX = e.x; e.baseY = e.y;
    return;
  }
  if (e.leaving) { followPath(e, e.leaveSpd || 3.4); return; }
  e.t2++;
  if (c.sway) e.x = e.baseX + Math.sin(e.t2 * (c.swayF || 0.02) + e.seed) * c.sway;
  if (c.swayY) e.y = e.baseY + Math.sin(e.t2 * (c.swayYF || 0.03) + e.seed) * c.swayY;
  if (c.leaveAt && e.t2 >= c.leaveAt) { leaveUp(e, c.leaveSpd || 3.4); return; }
  if (c.shoot && e.t2 >= (c.first || 1) && (e.t2 - (c.first || 1)) % (c.period || 60) === 0) {
    e.glow = 6;
    c.shoot(e);
  }
  if (c.tick) c.tick(e);
}
function crossAI(e) {
  const c = e.cfg;
  followPath(e, c.spd || 2.4);
  e.t2++;
  if (c.leaveAt && e.t2 >= c.leaveAt) { e.leaving = true; e.path = [[e.x, -60]]; e.pi = 0; }
  if (e.x > 10 && e.x < W - 10 && c.shoot && e.t2 >= (c.first || 20) && (e.t2 - (c.first || 20)) % (c.period || 76) === 0) {
    e.glow = 6;
    c.shoot(e);
  }
}
function horseAI(e) {
  const c = e.cfg;
  e.t2++;
  e.x += c.dir * (c.spd || 2.4);
  e.y = e.y0 + Math.sin(e.t2 * (c.freq || 0.032) + e.seed) * (c.amp || 66);
  if (e.t2 >= (c.first || 20) && (e.t2 - (c.first || 20)) % (c.period || 9) === 0) {
    e.glow = 5;
    e.spin = (e.spin || 0) + 0.15;
    const n = c.arms || 2;
    for (let k = 0; k < n; k++) spawnBullet(e.x, e.y + 4, e.spin + k * TAU / n, 1.9, 'candy', null);
  }
}
function puppetAI(e) {
  const c = e.cfg;
  if (e.entering) {
    if (!followPath(e, 2.6)) return;
    e.entering = false; e.t2 = 0; e.baseX = e.x; e.baseY = e.y;
    return;
  }
  if (e.leaving) { followPath(e, 3.2); return; }
  e.t2++;
  e.x = e.baseX + Math.sin(e.t2 * 0.022 + e.seed) * (c.sway || 30);
  if (c.leaveAt && e.t2 >= c.leaveAt) { leaveUp(e, 3.2); return; }
  if (e.strFire > 0) {
    e.strFire--;
    if (e.strFire === 0) {
      e.glow = 6;
      for (let k = 0; k < 11; k++) spawnBullet(e.x, e.y + 8, e.aimA, 2.3 + k * 0.3, 'rice', null);
    }
  }
  if (e.t2 >= c.first && (e.t2 - c.first) % c.strPeriod === 0) {
    e.aimA = aimAt(e.x, e.y + 8);
    e.aimT = 34;
    e.strFire = 34;
  }
  if (e.t2 >= c.ringFirst && (e.t2 - c.ringFirst) % c.ringPeriod === 0) {
    e.glow = 5;
    fireRing(e.x, e.y + 6, 10, 1.5, 'spade', { a0: e.seed });
  }
}
function flipTV(e) {
  const c = e.cfg;
  if (!e.entering && !e.leaving) {
    e.t2++;
    if (c.leaveAt && e.t2 >= c.leaveAt) { leaveUp(e, 3.4); return; }
    if (c.tx !== undefined && Math.abs(c.tx - e.x) > 1.2) moveToward(e, c.tx, e.y, 2.2);
  } else if (e.entering) {
    if (followPath(e, 3.0)) { e.entering = false; e.t2 = 0; }
  } else {
    followPath(e, 3.4);
    return;
  }
  if (e.y > FIELD_TOP + 46 && e.t % 38 === (c.fireOff || 30)) {
    e.glow = 5;
    const ch = c.ch || 0;
    if (ch === 0) {
      fireAimed(e.x, e.y + 6, 4, 0.5, 2.9, 'rice');
    } else if (ch === 1) {
      const a = Math.atan2(360 - e.y, W / 2 - e.x);
      fireRing(e.x, e.y + 6, 10, 1.65, 'tv', { gaps: [[a, 0.4]] });
    } else {
      const a0 = c.spin || 0;
      for (let k = 0; k < 3; k++) spawnBullet(e.x, e.y + 6, a0 + k * TAU / 3, 2.2, 'note', null);
    }
  }
}
function telegraphRow(y, gx, half, gapHalf) {
  // golden sparkle line that shows where/when a bullet wall will form
  for (let x = 30; x <= 450; x += 22) {
    if (Math.abs(x - gx) < gapHalf) continue;
    spawnPart(x, y, 0, 0, half, 2, '#ffd24a', 1, 0);
  }
  // the gap glows teal so the safe column reads at a glance
  for (let x = gx - gapHalf + 8; x <= gx + gapHalf - 8; x += 10) {
    spawnPart(x, y, 0, 0, half, 2, '#7ff0e4', 1, 0);
  }
}
function micAI(e) {
  const c = e.cfg;
  if (e.entering) {
    if (!followPath(e, 2.2)) return;
    e.entering = false; e.t2 = 0; e.baseX = e.x; e.baseY = e.y;
    return;
  }
  if (e.leaving) { followPath(e, 3.0); return; }
  e.t2++;
  e.x = e.baseX + Math.sin(e.t2 * 0.013) * 60;
  if (c.leaveAt && e.t2 >= c.leaveAt) { leaveUp(e, 3.0); return; }
  if (e.t2 >= 12 && (e.t2 - 12) % 7 === 0) {
    e.spin = (e.spin || 0) + 0.24;
    for (let k = 0; k < 3; k++) spawnBullet(e.x, e.y + 8, e.spin + k * TAU / 3, 2.15, 'note', null);
  }
  if (e.t2 >= 44 && (e.t2 - 44) % 100 === 0) {
    e.glow = 6;
    fireAimed(e.x, e.y + 8, 5, 0.72, 2.95, 'rice');
  }
  if (e.t2 >= 84 && (e.t2 - 84) % 230 === 0) {
    e.glow = 8;
    const g = e.t2 * 0.012;
    fireRing(e.x, e.y + 8, 20, 1.5, 'orb', { gaps: [[g, 0.30], [g + Math.PI, 0.30]] });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 1 — TEST PATTERN (600): aimed fans, then slow rings
// ---------------------------------------------------------------------------
function wave1Tick(t, m) {
  if (t === 0) {
    spawnEnemy('tv', 130, -34, {
      ai: hoverAI, spd: 3.2, path: [[130, -34], [130, 150]], leaveAt: 440, period: 82, first: 26,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.5, 2.9, 'rice'); }
    });
    spawnEnemy('tv', 350, -34, {
      ai: hoverAI, spd: 3.2, path: [[350, -34], [350, 150]], leaveAt: 440, period: 82, first: 54,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.5, 2.9, 'rice'); }
    });
  }
  if (t === 250) {
    const off = rng.next() * TAU;
    spawnEnemy('tv', 210, -34, {
      ai: hoverAI, spd: 3.2, path: [[210, -34], [210, 120]], leaveAt: 250, period: 88, first: 30,
      shoot(e) { fireRing(e.x, e.y + 6, 14, 1.65, 'orb', { a0: off }); }
    });
    spawnEnemy('tv', 270, -34, {
      ai: hoverAI, spd: 3.2, path: [[270, -34], [270, 120]], leaveAt: 250, period: 88, first: 60,
      shoot(e) { fireRing(e.x, e.y + 6, 14, 1.65, 'orb', { a0: off + TAU / 28 }); }
    });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 2 — STATIC CLING (660): side-to-side TV crossfire + gapped ring
// ---------------------------------------------------------------------------
function wave2Tick(t, m) {
  if (t === 0 || t === 90 || t === 180 || t === 270) {
    const fromLeft = (t === 0 || t === 180);
    const ci = m.cross = (m.cross || 0) + 1;
    const y = [190, 260, 330, 390][ci - 1];
    const x0 = fromLeft ? -44 : W + 44;
    const x1 = fromLeft ? W + 60 : -60;
    spawnEnemy('tv', x0, y, {
      ai: crossAI, spd: 2.6, path: [[x0, y], [x1, y]], first: 24, period: 68,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.44, 3.0, 'rice'); }
    });
  }
  if (t === 150) {
    spawnEnemy('speaker', 240, -34, {
      ai: hoverAI, spd: 3.4, path: [[240, -34], [240, 120]], leaveAt: 380, period: 104, first: 24,
      shoot(e) {
        const gap = Math.PI / 2 + 0.7 * Math.sin(e.t2 * 0.03 + 1.2);
        fireRing(e.x, e.y + 6, 20, 1.75, 'orb', { gaps: [[gap, 0.26]] });
      }
    });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 3 — CARD TRICK (720): card soldiers + moving-gap spade walls
// ---------------------------------------------------------------------------
function wave3Tick(t, m) {
  if (t === 0) {
    spawnEnemy('card', 110, -34, {
      ai: hoverAI, spd: 3.2, path: [[110, -34], [110, 150]], leaveAt: 580, period: 92, first: 26,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.6, 2.3, 'card'); }
    });
    spawnEnemy('card', 370, -34, {
      ai: hoverAI, spd: 3.2, path: [[370, -34], [370, 150]], leaveAt: 580, period: 92, first: 52,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.6, 2.3, 'card'); }
    });
  }
  if (t === 120) {
    m.low = [
      spawnEnemy('card', 110, -34, {
        ai: hoverAI, spd: 3.2, path: [[110, -34], [110, 220]], sway: 18, swayF: 0.024, leaveAt: 500, period: 104, first: 34,
        shoot(e) { fireAimed(e.x, e.y + 6, 2, 0.42, 2.5, 'card'); }
      }),
      spawnEnemy('card', 370, -34, {
        ai: hoverAI, spd: 3.2, path: [[370, -34], [370, 220]], sway: 18, swayF: 0.024, leaveAt: 500, period: 104, first: 66,
        shoot(e) { fireAimed(e.x, e.y + 6, 2, 0.42, 2.5, 'card'); }
      })
    ];
  }
  if (t === 240 || t === 370 || t === 500) {
    const k = m.wall || 0;
    m.wall = k + 1;
    const gx = 240 + 150 * Math.sin(k * 2.2 + 0.9);
    m.gx = gx;
    if (m.low) for (const e of m.low) { if (e && !e.dead && !e.leaving) e.glow = 10; }
    // telegraph sparkles along the wall before it forms (16 ticks)
    m.telegraph = { t: 16, gx: gx, y: 236 };
    telegraphRow(236, gx, 18, 40);
    sfx('warn');
  }
  if (m.telegraph) {
    m.telegraph.t--;
    if (m.telegraph.t === 0) {
      const gx = m.telegraph.gx;
      for (let x = 30; x <= 450; x += 22) {
        if (Math.abs(x - gx) < 40) continue;
        spawnBullet(x, 236, Math.PI / 2, 1.7, 'spade', { spin: 0.05 });
      }
      m.telegraph = null;
    }
  }
}

// ---------------------------------------------------------------------------
//  WAVE 4 — SOUND CHECK (720): three boomboxes, gapped expanding rings + TVs
// ---------------------------------------------------------------------------
function wave4Tick(t, m) {
  if (t === 0 || t === 45 || t === 90) {
    const idx = (t / 45) | 0;
    const xs = [110, 240, 370];
    const ys = [150, 110, 150];
    spawnEnemy('speaker', xs[idx], -34, {
      ai: hoverAI, spd: 3.4, path: [[xs[idx], -34], [xs[idx], ys[idx]]], sway: 22, swayF: 0.02,
      leaveAt: 600, period: 104, first: 22 + idx * 12,
      shoot(e) {
        const gap = Math.PI / 2 + 0.95 * Math.sin(e.t2 * 0.05 + e.seed * 1.3);
        fireRing(e.x, e.y + 6, 20, 1.85, 'orb', { gaps: [[gap, 0.26]] });
      }
    });
  }
  if (t === 120) {
    spawnEnemy('tv', 70, -34, {
      ai: hoverAI, spd: 3.4, path: [[70, -34], [70, 110]], leaveAt: 560, period: 84, first: 22,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.42, 3.15, 'rice'); }
    });
    spawnEnemy('tv', 410, -34, {
      ai: hoverAI, spd: 3.4, path: [[410, -34], [410, 110]], leaveAt: 560, period: 84, first: 48,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.42, 3.15, 'rice'); }
    });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 5 — LOLLIPOP RAIN (780): splitting candy + edge columns
// ---------------------------------------------------------------------------
function wave5Tick(t, m) {
  if (t === 0) {
    // four lollipop drones rain candy columns, cutting the field into lanes
    const cols = [80, 170, 310, 400];
    for (let i = 0; i < cols.length; i++) {
      spawnEnemy('lolli', cols[i], -34, {
        ai: hoverAI, spd: 3.4, path: [[cols[i], -34], [cols[i], 88]], sway: 8, swayF: 0.03,
        leaveAt: 680, period: 24, first: 12,
        shoot(e) {
          if (e.t2 > 520) return;
          spawnBullet(e.x, e.y + 10, Math.PI / 2 + 0.1 * Math.sin(e.t2 * 0.07 + i), 1.85, 'candy', { spin: 0.06 });
        }
      });
    }
  }
  if (t === 30 || t === 70 || t === 110) {
    const idx = ((t - 30) / 40) | 0;
    const xs = [130, 240, 350];
    const ys = [150, 120, 150];
    spawnEnemy('lolli', xs[idx], -34, {
      ai: hoverAI, spd: 3.4, path: [[xs[idx], -34], [xs[idx], ys[idx]]], sway: 16, swayF: 0.032,
      leaveAt: 600, period: 42, first: 24 + idx * 12,
      shoot(e) {
        const q = e.t2;
        if ((q - 24 - idx * 12) % 168 === 0) {
          // signature: lollipop that bursts into an aimed candy ring mid-flight
          const a = aimAt(e.x, e.y + 10);
          spawnBullet(e.x, e.y + 10, a, 2.2, 'lolli', {
            split: { at: 44, n: 8, spd: 2.3, kind: 'candy', aim: true, a0: 0.2, color: '#ffb0d8' }
          });
        } else {
          fireAimed(e.x, e.y + 10, 5, 0.85, 2.9, 'candy');
        }
      }
    });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 6 — CAROUSEL RUN (720): sine-flying horses with spirals + card fans
// ---------------------------------------------------------------------------
function wave6Tick(t, m) {
  if (t === 0) {
    spawnEnemy('horse', -56, 220, {
      ai: horseAI, dir: 1, spd: 2.4, amp: 66, freq: 0.032, first: 10, period: 9, arms: 2
    });
  }
  if (t === 200) {
    spawnEnemy('horse', W + 56, 250, {
      ai: horseAI, dir: -1, spd: 2.4, amp: 60, freq: 0.03, first: 10, period: 9, arms: 2
    });
  }
  if (t === 80) {
    spawnEnemy('card', 170, -34, {
      ai: hoverAI, spd: 3.4, path: [[170, -34], [170, 105]], leaveAt: 520, period: 98, first: 24,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.55, 2.3, 'card'); }
    });
    spawnEnemy('card', 310, -34, {
      ai: hoverAI, spd: 3.4, path: [[310, -34], [310, 105]], leaveAt: 520, period: 98, first: 54,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.55, 2.3, 'card'); }
    });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 7 — MARIONETTE STRINGS (780): telegraphed aimed strings + slow rings
// ---------------------------------------------------------------------------
function wave7Tick(t, m) {
  if (t === 0 || t === 30 || t === 60) {
    const idx = (t / 30) | 0;
    const xs = [100, 240, 380];
    const ys = [140, 110, 140];
    spawnEnemy('puppet', xs[idx], -34, {
      ai: puppetAI, spd: 3.4, path: [[xs[idx], -34], [xs[idx], ys[idx]]],
      leaveAt: 700, sway: 30, first: 4 + idx * 16, strPeriod: 190,
      ringFirst: 14 + idx * 14, ringPeriod: 145
    });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 8 — CHANNEL FLIP (720): four coordinated TVs broadcasting 3 patterns
// ---------------------------------------------------------------------------
function wave8Tick(t, m) {
  if (t === 0) {
    const spots = [[120, 170], [360, 170], [120, 330], [360, 330]];
    m.tvs = spots.map((p, i) => spawnEnemy('tv', p[0], -34, {
      ai: flipTV, spd: 3.0, path: [[p[0], -34], [p[0], p[1]]],
      leaveAt: 630, ch: 0, spin: 0, tx: p[0], homeX: p[0], otherX: spots[i ^ 1][0], fireOff: 8 + i * 9
    }));
    m.ch = -1; m.spin = 0;
  }
  if (!m.tvs) return;
  const ch = Math.floor(t / 110) % 3;
  const flip = Math.floor(t / 220) % 2 === 1;
  const spin = t * 0.05;
  if (ch !== m.ch) {
    m.ch = ch;
    if (t > 0) sfx('warn');
    for (const e of m.tvs) { if (!e.dead) e.glow = 10; }
  }
  for (const e of m.tvs) {
    e.cfg.ch = ch;
    e.cfg.spin = spin;
    e.cfg.tx = flip ? e.cfg.otherX : e.cfg.homeX;
  }
}

// ---------------------------------------------------------------------------
//  WAVE 9 — BROADCAST TOWER (780): mini-boss microphone + two boomboxes
// ---------------------------------------------------------------------------
function wave9Tick(t, m) {
  if (t === 0) {
    spawnEnemy('mic', 240, -46, { ai: micAI, spd: 2.2, path: [[240, -46], [240, 130]], leaveAt: 640 });
  }
  if (t === 0 || t === 80) {
    const idx = (t === 80) ? 1 : 0;
    const xs = [90, 390];
    spawnEnemy('speaker', xs[idx], -34, {
      ai: hoverAI, spd: 3.4, path: [[xs[idx], -34], [xs[idx], 96]], leaveAt: 620, period: 116, first: 20,
      shoot(e) {
        const gap = Math.atan2(300 - e.y, W / 2 - e.x) + 0.5 * Math.sin(e.t2 * 0.025 + e.seed);
        fireRing(e.x, e.y + 6, 14, 1.6, 'orb', { gaps: [[gap, 0.32]] });
      }
    });
  }
}

// ---------------------------------------------------------------------------
//  WAVE 10 — SEASON FINALE (720): cards, horses, spade walls, corner TVs
// ---------------------------------------------------------------------------
function wave10Tick(t, m) {
  if (t === 0) {
    m.cards = [
      spawnEnemy('card', 120, -34, {
        ai: hoverAI, spd: 3.4, path: [[120, -34], [120, 105]], leaveAt: 560, period: 86, first: 22,
        shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.55, 2.4, 'card'); }
      }),
      spawnEnemy('card', 360, -34, {
        ai: hoverAI, spd: 3.4, path: [[360, -34], [360, 105]], leaveAt: 560, period: 86, first: 50,
        shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.55, 2.4, 'card'); }
      })
    ];
  }
  if (t === 100) {
    spawnEnemy('horse', -56, 230, {
      ai: horseAI, dir: 1, spd: 2.5, amp: 60, freq: 0.034, first: 10, period: 9, arms: 2
    });
  }
  if (t === 420) {
    spawnEnemy('horse', W + 56, 260, {
      ai: horseAI, dir: -1, spd: 2.5, amp: 54, freq: 0.032, first: 10, period: 9, arms: 2
    });
  }
  if (t === 160) {
    spawnEnemy('tv', 70, -34, {
      ai: hoverAI, spd: 3.4, path: [[70, -34], [70, 110]], leaveAt: 560, period: 90, first: 22,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.45, 3.0, 'rice'); }
    });
    spawnEnemy('tv', 410, -34, {
      ai: hoverAI, spd: 3.4, path: [[410, -34], [410, 110]], leaveAt: 560, period: 90, first: 50,
      shoot(e) { fireAimed(e.x, e.y + 6, 3, 0.45, 3.0, 'rice'); }
    });
  }
  if (t === 240 || t === 430) {
    const k = m.wall || 0;
    m.wall = k + 1;
    const gx = k === 0 ? 140 : 340;
    if (m.cards) for (const e of m.cards) { if (!e.dead && !e.leaving) e.glow = 10; }
    m.telegraph = { t: 16, gx: gx };
    telegraphRow(150, gx, 18, 40);
    sfx('warn');
  }
  if (m.telegraph) {
    m.telegraph.t--;
    if (m.telegraph.t === 0) {
      const gx = m.telegraph.gx;
      for (let x = 30; x <= 450; x += 22) {
        if (Math.abs(x - gx) < 40) continue;
        spawnBullet(x, 150, Math.PI / 2, 1.75, 'spade', { spin: 0.05 });
      }
      m.telegraph = null;
    }
  }
}

// ---------------------------------------------------------------------------
//  WAVE TABLE
// ---------------------------------------------------------------------------
const WAVES = [
  { name: 'TEST PATTERN', start: 0, end: 600, tick: wave1Tick },
  { name: 'STATIC CLING', start: 600, end: 1260, tick: wave2Tick },
  { name: 'CARD TRICK', start: 1260, end: 1980, tick: wave3Tick },
  { name: 'SOUND CHECK', start: 1980, end: 2700, tick: wave4Tick },
  { name: 'LOLLIPOP RAIN', start: 2700, end: 3480, tick: wave5Tick },
  { name: 'CAROUSEL RUN', start: 3480, end: 4200, tick: wave6Tick },
  { name: 'MARIONETTE STRINGS', start: 4200, end: 4980, tick: wave7Tick },
  { name: 'CHANNEL FLIP', start: 4980, end: 5700, tick: wave8Tick },
  { name: 'BROADCAST TOWER', start: 5700, end: 6480, tick: wave9Tick },
  { name: 'SEASON FINALE', start: 6480, end: 7200, tick: wave10Tick }
];
const STAGE_END = 7200;

function updateWaves() {
  let idx = -1;
  for (let i = 0; i < WAVES.length; i++) {
    if (stageTime >= WAVES[i].start && stageTime < WAVES[i].end) { idx = i; break; }
  }
  if (idx !== waveIndex) {
    waveIndex = idx;
    if (idx >= 0) {
      const w = WAVES[idx];
      w.mem = {};
      bannerKind = 'wave';
      bannerT = 130;
      bannerName = w.name;
      bannerSub = 'WAVE ' + (idx + 1) + ' / ' + WAVES.length;
      currentAttackName = w.name;
      sfx('dialog');
    }
  }
  if (idx >= 0) {
    const w = WAVES[idx];
    w.tick(stageTime - w.start, w.mem);
  }
}
