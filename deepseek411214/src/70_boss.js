// ============================================================================
//  BOSS: Hatsune Miku "Mesmerizer"
//  Six attacks in the mandated order: NS, S, NS, S, NS, S.
//  Each attack = { kind, name, dur (ticks), hp, decl (declaration ticks),
//                  move(t) -> [x,y], fire(pt, A) with pt = attack-local ticks }
//  Every attack opens with a declaration breather; spell cards are split into
//  named sub-phases separated by 60-tick breathers where the boss repositions.
// ============================================================================

// keyframed position with smooth (easeInOut) transitions + gentle sway
function kfPos(t, keys, swayX, swayY, f1, f2) {
  let x = keys[0][1], y = keys[0][2];
  if (t <= keys[0][0]) { x = keys[0][1]; y = keys[0][2]; }
  else if (t >= keys[keys.length - 1][0]) {
    const k = keys[keys.length - 1]; x = k[1]; y = k[2];
  } else {
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t >= a[0] && t <= b[0]) {
        const u = (t - a[0]) / Math.max(1, b[0] - a[0]);
        const e = easeInOut(u);
        x = lerp(a[1], b[1], e);
        y = lerp(a[2], b[2], e);
        break;
      }
    }
  }
  if (swayX) x += Math.sin(t * (f1 || 0.02)) * swayX;
  if (swayY) y += Math.sin(t * (f2 || 0.013)) * swayY;
  return [x, y];
}

function ringGaps(pt, count, off, hw) {
  const out = [];
  for (let i = 0; i < count; i++) out.push([off + i * Math.PI * 2 / count, hw]);
  return out;
}

// ---------------------------------------------------------------------------
//  ATTACK 1 — NONSPELL: Test Pattern Panic (1200)
// ---------------------------------------------------------------------------
const atk1 = {
  kind: 'NS', name: 'Test Pattern Panic', dur: 1200, hp: 2900, decl: 40,
  init() { this.mem = { spin: 0, dir: 1 }; },
  move(t) { return kfPos(t, [[0, 240, 130], [1200, 240, 130]], 112, 12, 0.011, 0.017); },
  fire(pt, A) {
    const m = A.mem;
    const dir = Math.floor(pt / 300) % 2 === 0 ? 1 : -1;
    if (dir !== m.dir) {
      m.dir = dir;
      sfx('warn');
      ringBurst(boss.x, boss.y + 8, '#7ff0e4', 20, 70, 20);
    }
    if (pt % 9 === 0) {
      m.spin += dir * 0.3;
      for (let k = 0; k < 4; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 4, 1.95, 'orb', null);
      boss.glow = 4;
    }
    if (pt % 50 === 0) {
      fireAimed(boss.x, boss.y + 10, 3, 0.5, 2.85, 'rice');
      boss.glow = 7;
    }
  }
};

// ---------------------------------------------------------------------------
//  ATTACK 2 — SPELL: Hypnotic Carousel (2400)
// ---------------------------------------------------------------------------
const atk2 = {
  kind: 'S', name: 'Hypnotic Carousel', dur: 2400, hp: 5800, decl: 70,
  subs: [[0, 'CAROUSEL SPOKES'], [480, 'LEFT ROUND'], [960, 'RIGHT ROUND'], [1440, 'TWIN CAROUSEL'], [1920, 'FINALE TROT'], [2280, 'CURTAIN CALL']],
  init() { this.mem = { spin: 0, spinCW: 0, spinCCW: 0 }; },
  move(t) {
    return kfPos(t, [
      [0, 240, 130], [420, 240, 130], [480, 110, 150], [900, 110, 150],
      [960, 370, 150], [1380, 370, 150], [1440, 240, 130], [2400, 240, 130]
    ], 8, 9, 0.023, 0.017);
  },
  fire(pt, A) {
    const m = A.mem;
    if (pt < 420) {
      // P1: six-spoke candy spiral + gapped star ring
      if (pt % 5 === 0) {
        m.spin += 0.1;
        for (let k = 0; k < 6; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 6, 2.0, 'candy', null);
        boss.glow = 4;
      }
      if (pt % 120 === 0) {
        const g = pt * 0.004;
        fireRing(boss.x, boss.y + 8, 24, 1.6, 'star', { gaps: [[g, 0.3], [g + Math.PI, 0.3]] });
        boss.glow = 8;
      }
    } else if (pt >= 480 && pt < 900) {
      // P2: boss at left — gapped orb rings + aimed card fans
      const q = pt - 480;
      if (q % 70 === 0) {
        const gap = Math.PI / 2 + 0.45 * Math.sin(q * 0.02);
        fireRing(boss.x, boss.y + 8, 22, 1.55, 'orb', { gaps: [[gap, 0.24]] });
        boss.glow = 7;
      }
      if (q % 90 === 45) {
        fireAimed(boss.x, boss.y + 8, 3, 0.5, 2.6, 'card');
        boss.glow = 6;
      }
    } else if (pt >= 960 && pt < 1380) {
      // P3: boss at right — mirror with note rings + candy fans
      const q = pt - 960;
      if (q % 70 === 0) {
        const gap = Math.PI / 2 + 0.45 * Math.sin(q * 0.02 + Math.PI);
        fireRing(boss.x, boss.y + 8, 22, 1.55, 'note', { gaps: [[gap, 0.24]] });
        boss.glow = 7;
      }
      if (q % 90 === 45) {
        fireAimed(boss.x, boss.y + 8, 3, 0.5, 2.6, 'candy');
        boss.glow = 6;
      }
    } else if (pt >= 1440 && pt < 1860) {
      // P4: twin counter-rotating carousels + four-gap ring
      const q = pt - 1440;
      if (q % 8 === 0) {
        m.spinCW += 0.14; m.spinCCW -= 0.14;
        for (let k = 0; k < 4; k++) spawnBullet(boss.x, boss.y + 8, m.spinCW + k * TAU / 4, 1.9, 'star', null);
        for (let k = 0; k < 4; k++) spawnBullet(boss.x, boss.y + 8, m.spinCCW + k * TAU / 4, 1.9, 'candy', null);
        boss.glow = 4;
      }
      if (q % 100 === 50) {
        const g = q * 0.003;
        fireRing(boss.x, boss.y + 8, 20, 1.55, 'orb', { gaps: [[g, 0.26], [g + Math.PI / 2, 0.26], [g + Math.PI, 0.26], [g + Math.PI * 1.5, 0.26]] });
        boss.glow = 8;
      }
    } else if (pt >= 1920 && pt < 2280) {
      // P5: finale trot — fast spoke spiral + aimed rice fans
      const q = pt - 1920;
      if (q % 6 === 0) {
        m.spin += 0.13;
        for (let k = 0; k < 6; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 6, 2.15, 'orb', null);
        boss.glow = 4;
      }
      if (q % 80 === 40) {
        fireAimed(boss.x, boss.y + 8, 5, 0.65, 3.0, 'rice');
        boss.glow = 8;
      }
    }
    // pt 420-480, 900-960, 1380-1440, 1860-1920, 2280-2400: breathers
  }
};

// ---------------------------------------------------------------------------
//  ATTACK 3 — NONSPELL: Channel Surfer (1200)
// ---------------------------------------------------------------------------
const atk3 = {
  kind: 'NS', name: 'Channel Surfer', dur: 1200, hp: 2900, decl: 40,
  init() { this.mem = { spin: 0, ch: -1 }; },
  move(t) { return [240 + 150 * Math.sin(t * 0.0065), 128 + 10 * Math.sin(t * 0.017)]; },
  fire(pt, A) {
    const m = A.mem;
    const ch = Math.floor(pt / 100) % 3;
    if (ch !== m.ch) {
      m.ch = ch;
      if (pt > 0) {
        sfx('warn');
        ringBurst(boss.x, boss.y + 8, ch === 0 ? '#ff5a6e' : (ch === 1 ? '#7ff0e4' : '#ffd24a'), 20, 76, 20);
        flashT = Math.max(flashT, 4);
      }
    }
    if (ch === 0) {
      // aimed 5-fan of fast rice + a wide pair to keep lanes moving
      if (pt % 36 === 30) {
        fireAimed(boss.x, boss.y + 10, 5, 0.62, 2.9, 'rice');
        fireFan(boss.x, boss.y + 10, aimAt(boss.x, boss.y) + 1.15, 1, 0, 2.5, 'card');
        fireFan(boss.x, boss.y + 10, aimAt(boss.x, boss.y) - 1.15, 1, 0, 2.5, 'card');
        boss.glow = 7;
      }
    } else if (ch === 1) {
      // rotating-gap ring
      if (pt % 38 === 16) {
        const g = pt * 0.012;
        fireRing(boss.x, boss.y + 8, 20, 1.65, 'orb', { gaps: [[g, 0.26]] });
        boss.glow = 8;
      }
    } else {
      // 3-arm spiral + aimed 2-fan cards
      if (pt % 6 === 0) {
        m.spin += 0.2;
        for (let k = 0; k < 3; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 3, 2.15, 'note', null);
        boss.glow = 4;
      }
      if (pt % 60 === 30) {
        fireAimed(boss.x, boss.y + 8, 2, 0.42, 2.75, 'card');
        boss.glow = 6;
      }
    }
  }
};

// ---------------------------------------------------------------------------
//  ATTACK 4 — SPELL: Spotlight Serenade (2400) — six spotlight poses
// ---------------------------------------------------------------------------
const atk4 = {
  kind: 'S', name: 'Spotlight Serenade', dur: 2400, hp: 5800, decl: 70,
  subs: [[0, 'CROSSWALK'], [460, 'LEFT SPOTLIGHT SWEEP'], [900, 'RIGHT SPOTLIGHT SWEEP'], [1340, 'CENTER CROSS'], [1780, 'LOW LEFT WALTZ'], [2260, 'CURTAIN CALL']],
  // spotlight destinations shown (telegraphed) while the boss travels
  markers: [[460, 110, 150], [900, 370, 150], [1340, 240, 230], [1780, 120, 260], [2260, 240, 140]],
  init() { this.mem = { spin: 0, spin2: 0 }; },
  move(t) {
    return kfPos(t, [
      [0, 240, 120], [360, 240, 120], [460, 110, 150], [800, 110, 150], [900, 370, 150],
      [1240, 370, 150], [1340, 240, 230], [1680, 240, 230], [1780, 120, 260], [2120, 120, 260],
      [2260, 240, 140], [2400, 240, 140]
    ], 6, 6, 0.021, 0.016);
  },
  fire(pt, A) {
    const m = A.mem;
    if (pt < 360) {
      // S0 CROSSWALK (breather 0-60)
      if (pt >= 60) {
        const q = pt - 60;
        if (q % 80 === 0) {
          const g = pt * 0.003;
          fireRing(boss.x, boss.y + 8, 24, 1.55, 'orb', { gaps: [[g + Math.PI / 4, 0.22], [g + Math.PI * 0.75, 0.22], [g + Math.PI * 1.25, 0.22], [g + Math.PI * 1.75, 0.22]] });
          boss.glow = 8;
        }
        if (q % 60 === 30) {
          fireAimed(boss.x, boss.y + 8, 3, 0.45, 2.8, 'star');
          boss.glow = 6;
        }
      }
    } else if (pt >= 460 && pt < 800) {
      // S1 LEFT SPOTLIGHT SWEEP: a fan of stars sweeping across the field
      const q = pt - 460;
      if (q % 4 === 0) {
        const u = (q % 150) / 150;
        const a = 0.35 + 1.15 * u;
        spawnBullet(boss.x, boss.y + 8, a, 2.75, 'star', null);
        spawnBullet(boss.x, boss.y + 8, a + 0.16, 2.2, 'orb', null);
        boss.glow = 3;
      }
      if (q % 100 === 50) {
        const gap = Math.PI / 2 + 0.5 * Math.sin(q * 0.03);
        fireRing(boss.x, boss.y + 8, 16, 1.6, 'candy', { gaps: [[gap, 0.34]] });
        boss.glow = 7;
      }
    } else if (pt >= 900 && pt < 1240) {
      // S2 RIGHT SPOTLIGHT SWEEP (mirror)
      const q = pt - 900;
      if (q % 4 === 0) {
        const u = (q % 150) / 150;
        const a = Math.PI - 0.35 - 1.15 * u;
        spawnBullet(boss.x, boss.y + 8, a, 2.75, 'note', null);
        spawnBullet(boss.x, boss.y + 8, a - 0.16, 2.2, 'candy', null);
        boss.glow = 3;
      }
      if (q % 100 === 50) {
        const gap = Math.PI / 2 + 0.5 * Math.sin(q * 0.03 + Math.PI);
        fireRing(boss.x, boss.y + 8, 16, 1.6, 'heart', { gaps: [[gap, 0.34]] });
        boss.glow = 7;
      }
    } else if (pt >= 1340 && pt < 1680) {
      // S3 CENTER CROSS (breather 0-40)
      const q = pt - 1340;
      if (q >= 40) {
        const r = q - 40;
        if (r % 8 === 0) {
          m.spin += 0.15;
          for (let k = 0; k < 5; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 5, 2.1, 'orb', null);
          boss.glow = 4;
        }
        if (r % 90 === 40) {
          const g = r * 0.01;
          fireRing(boss.x, boss.y + 8, 18, 1.6, 'star', { gaps: [[g, 0.28], [g + Math.PI, 0.28]] });
          boss.glow = 8;
        }
        if (r % 75 === 65) {
          fireAimed(boss.x, boss.y + 8, 3, 0.42, 2.9, 'rice');
          boss.glow = 6;
        }
      }
    } else if (pt >= 1780 && pt < 2120) {
      // S4 LOW LEFT WALTZ (breather 0-40)
      const q = pt - 1780;
      if (q >= 40) {
        const r = q - 40;
        if (r % 7 === 0) {
          m.spin2 -= 0.16;
          for (let k = 0; k < 4; k++) spawnBullet(boss.x, boss.y + 8, m.spin2 + k * TAU / 4, 2.1, 'candy', null);
          boss.glow = 4;
        }
        if (r % 100 === 50) {
          const g = r * 0.009;
          fireRing(boss.x, boss.y + 8, 16, 1.6, 'orb', { gaps: [[g, 0.3], [g + Math.PI, 0.3]] });
          boss.glow = 7;
        }
        if (r % 70 === 60) {
          fireAimed(boss.x, boss.y + 8, 2, 0.4, 2.8, 'rice');
          boss.glow = 5;
        }
      }
    } else if (pt >= 2260 && pt < 2400) {
      // S5 CURTAIN CALL: alternating aimed fans and gapped rings
      const q = pt - 2260;
      if (q % 34 === 0) {
        if (Math.floor(q / 34) % 2 === 0) {
          fireAimed(boss.x, boss.y + 8, 5, 0.6, 3.1, 'rice');
          boss.glow = 8;
        } else {
          const g = q * 0.02;
          fireRing(boss.x, boss.y + 8, 20, 1.75, 'orb', { gaps: [[g, 0.26], [g + Math.PI, 0.26]] });
          boss.glow = 8;
        }
      }
    }
  }
};

// ---------------------------------------------------------------------------
//  ATTACK 5 — NONSPELL: Feedback Loop (1200)
// ---------------------------------------------------------------------------
const atk5 = {
  kind: 'NS', name: 'Feedback Loop', dur: 1200, hp: 2900, decl: 40,
  init() { this.mem = { spinA: 0, spinB: 0, dir: 1 }; },
  move(t) { return [240 + 44 * Math.sin(t * 0.019), 138 + 10 * Math.sin(t * 0.013)]; },
  fire(pt, A) {
    const m = A.mem;
    const dir = Math.floor(pt / 300) % 2 === 0 ? 1 : -1;
    if (dir !== m.dir) {
      m.dir = dir;
      sfx('warn');
      ringBurst(boss.x, boss.y + 8, '#ff7ab8', 24, 84, 22);
    }
    if (pt % 8 === 0) {
      m.spinA += dir * 0.17;
      m.spinB -= dir * 0.17;
      for (let k = 0; k < 2; k++) spawnBullet(boss.x, boss.y + 8, m.spinA + k * Math.PI, 1.95, 'orb', null);
      for (let k = 0; k < 2; k++) spawnBullet(boss.x, boss.y + 8, m.spinB + k * Math.PI, 1.95, 'note', null);
      boss.glow = 4;
    }
    if (pt % 48 === 24) {
      fireAimed(boss.x, boss.y + 10, 3, 0.5, 3.0, 'rice');
      boss.glow = 7;
    }
    if (pt % 200 === 100) {
      const g = pt * 0.008;
      fireRing(boss.x, boss.y + 8, 16, 1.5, 'orb', { gaps: [[g, 0.3], [g + Math.PI, 0.3]] });
      boss.glow = 8;
    }
  }
};

// ---------------------------------------------------------------------------
//  ATTACK 6 — FINAL SPELL: MESMERIZER: Infinite Hypnosis (2400)
// ---------------------------------------------------------------------------
const atk6 = {
  kind: 'S', name: 'MESMERIZER: Infinite Hypnosis', dur: 2400, hp: 5800, decl: 90,
  subs: [[0, 'KALEIDOSCOPE'], [540, 'CARD SHUFFLE'], [1080, 'CAROUSEL WALTZ'], [1620, "MESMERIZER'S EYE"], [2160, 'GRAND FINALE']],
  init() { this.mem = { spin: 0, spinB: 0, spinBig: 0, wallT: -1, wallK: 0, wallGx: 0 }; },
  move(t) {
    if (t >= 1080 && t < 1560) {
      const a = (t - 1080) * 0.0048;
      return [240 + 120 * Math.sin(a), 130 + 50 * (1 - Math.cos(a))];
    }
    return kfPos(t, [[0, 240, 130], [1080, 240, 130], [1560, 329, 213], [1620, 240, 130], [2400, 240, 130]], 5, 4, 0.021, 0.017);
  },
  fire(pt, A) {
    const m = A.mem;
    if (pt < 480) {
      // S1 KALEIDOSCOPE
      if (pt % 9 === 0) {
        m.spin += 0.11;
        for (let k = 0; k < 4; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 4, 1.8, 'eye', null);
        boss.glow = 4;
      }
      if (pt % 110 === 0) {
        const g = pt * 0.006;
        fireRing(boss.x, boss.y + 8, 20, 1.5, 'orb', { gaps: [[g, 0.28], [g + Math.PI, 0.28]] });
        boss.glow = 8;
      }
      if (pt % 100 === 50) {
        fireAimed(boss.x, boss.y + 8, 3, 0.44, 2.8, 'note');
        boss.glow = 6;
      }
    } else if (pt >= 540 && pt < 1020) {
      // S2 CARD SHUFFLE: telegraph + descending card walls with a moving gap, plus aimed cards
      const q = pt - 540;
      if (q === 20 || q === 130 || q === 240 || q === 350 || q === 460) {
        m.wallT = 16;
        m.wallK++;
        m.wallGx = 240 + 140 * Math.sin(m.wallK * 1.6 + 0.5);
        boss.glow = 10;
        telegraphRow(boss.y + 44, m.wallGx, 18, 40);
        sfx('warn');
      }
      if (m.wallT > 0) {
        m.wallT--;
        if (m.wallT === 0) {
          for (let x = 30; x <= 450; x += 22) {
            if (Math.abs(x - m.wallGx) < 40) continue;
            spawnBullet(x, boss.y + 44, Math.PI / 2, 1.75, 'spade', { spin: 0.05 });
          }
        }
      }
      if (q % 70 === 35) {
        fireAimed(boss.x, boss.y + 8, 2, 0.45, 2.7, 'card');
        boss.glow = 5;
      }
    } else if (pt >= 1080 && pt < 1560) {
      // S3 CAROUSEL WALTZ: 6-arm heart spiral + gapped rings while circling
      const q = pt - 1080;
      if (q % 7 === 0) {
        m.spin += 0.13;
        for (let k = 0; k < 6; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 6, 2.0, 'heart', null);
        boss.glow = 4;
      }
      if (q % 90 === 45) {
        const g = q * 0.01;
        fireRing(boss.x, boss.y + 8, 18, 1.6, 'orb', { gaps: [[g, 0.28], [g + Math.PI, 0.28]] });
        boss.glow = 8;
      }
    } else if (pt >= 1620 && pt < 2100) {
      // S4 MESMERIZER'S EYE: slow big eye orbs + fast note spiral + aimed fans
      const q = pt - 1620;
      if (q % 24 === 0) {
        m.spinBig += 0.08;
        spawnBullet(boss.x, boss.y + 8, m.spinBig, 1.35, 'orbBig', null);
        spawnBullet(boss.x, boss.y + 8, m.spinBig + Math.PI, 1.35, 'orbBig', null);
        boss.glow = 7;
      }
      if (q % 8 === 0) {
        m.spinB += 0.17;
        for (let k = 0; k < 4; k++) spawnBullet(boss.x, boss.y + 8, m.spinB + k * TAU / 4, 2.1, 'note', null);
        boss.glow = 4;
      }
      if (q % 90 === 45) {
        fireAimed(boss.x, boss.y + 8, 5, 0.6, 3.1, 'rice');
        boss.glow = 8;
      }
      if (q % 120 === 60) {
        const g = q * 0.007;
        fireRing(boss.x, boss.y + 8, 16, 1.5, 'candy', { gaps: [[g, 0.3], [g + Math.PI, 0.3]] });
        boss.glow = 7;
      }
    } else if (pt >= 2160) {
      // S5 GRAND FINALE
      const q = pt - 2160;
      if (q % 6 === 0) {
        if (Math.floor(q / 6) % 2 === 0) {
          m.spin += 0.15;
          for (let k = 0; k < 5; k++) spawnBullet(boss.x, boss.y + 8, m.spin + k * TAU / 5, 2.0, 'orb', null);
        } else {
          m.spinB -= 0.15;
          for (let k = 0; k < 5; k++) spawnBullet(boss.x, boss.y + 8, m.spinB + k * TAU / 5, 2.0, 'star', null);
        }
        boss.glow = 4;
      }
      if (q % 60 === 30) {
        const g = q * 0.02;
        fireRing(boss.x, boss.y + 8, 24, 1.7, 'orb', { gaps: [[g, 0.2], [g + Math.PI / 2, 0.2], [g + Math.PI, 0.2], [g + Math.PI * 1.5, 0.2]] });
        boss.glow = 8;
      }
      if (q % 50 === 25) {
        fireAimed(boss.x, boss.y + 8, 3, 0.45, 3.0, 'rice');
        boss.glow = 7;
      }
    }
  }
};

const BOSS_ATTACKS = [atk1, atk2, atk3, atk4, atk5, atk6];
// each attack's tick budget = declaration breather + pattern duration
const BOSS_TOTAL = BOSS_ATTACKS.reduce((a, b) => a + b.decl + b.dur, 0);
const BOSS_END = STAGE_END + BOSS_TOTAL;

// ---------------------------------------------------------------------------
//  BOSS STATE MACHINE
// ---------------------------------------------------------------------------
function startBoss() {
  entities.length = 0;
  clearAllBullets();
  boss.active = true;
  boss.dead = false;
  boss.phase = -1;
  boss.x = 240; boss.y = 130;
  boss.sub = -1;
  startAttack(0);
  // opening card: who is on stage
  bannerKind = 'bossintro';
  bannerT = 150;
  bannerName = 'HATSUNE MIKU';
  bannerSub = 'THE MESMERIZER';
}
function startAttack(i) {
  const A = BOSS_ATTACKS[i];
  boss.phase = i;
  boss.atkT = 0;
  boss.atkDur = A.decl + A.dur;
  boss.hp = A.hp;
  boss.maxHp = A.hp;
  boss.declT = A.decl;
  boss.declMax = A.decl;
  boss.invuln = A.decl;
  boss.flash = 0;
  boss.dead = false;
  boss.active = true;
  boss.glow = 0;
  boss.sub = -1;
  boss.phaseStart = stageTime;
  A.init();
  currentAttackName = A.name;
  bannerKind = A.kind === 'S' ? 'spell' : 'attack';
  bannerT = A.decl + 46;
  bannerName = A.name;
  bannerSub = A.kind === 'S' ? 'SPELL CARD' : 'NONSPELL';
  bgPhase = i;
  bgFade = 44;
  flashT = Math.max(flashT, 6);
  sfx(A.kind === 'S' ? 'spell' : 'warn');
  if (i === 5) playTrack('boss2');
  else if (MUS.name !== 'boss') playTrack('boss');
}
function endAttack() {
  const i = boss.phase;
  if (i >= BOSS_ATTACKS.length - 1) {
    // final attack over: boss defeated
    boss.dead = true;
    boss.active = false;
    clearAllBullets();
    const bx = boss.x, by = boss.y;
    sparkBurst(bx, by, 60, '#7ff0e4', 7, 50, 4);
    sparkBurst(bx, by, 40, '#ffd24a', 5, 60, 3);
    sparkBurst(bx, by, 30, '#ff7ab8', 6, 50, 3);
    ringBurst(bx, by, '#fff6ee', 10, 260, 40);
    ringBurst(bx, by, '#ff9aa8', 10, 180, 30);
    confettiBurst(bx, by, 60);
    shake = 20;
    flashT = 14;
    sfx('bigboom');
    player.score += 100000;
    enterClear();
    return;
  }
  clearAllBullets();
  sfx('break');
  flashT = Math.max(flashT, 10);
  shake = Math.max(shake, 8);
  startAttack(i + 1);
}
function hurtBoss(dmg) {
  if (boss.invuln > 0 || boss.dead || !boss.active) return;
  boss.hp -= dmg;
  if (boss.hp < 0) boss.hp = 0;
  boss.flash = 2;
  player.score += 12;
  if (currentTick % 5 === 0) sfx('bosshit');
}
function updateBoss() {
  if (!boss.active || boss.dead) return;
  const A = BOSS_ATTACKS[boss.phase];
  if (!A) return;
  boss.atkT++;
  if (boss.flash > 0) boss.flash--;
  if (boss.glow > 0) boss.glow--;
  if (boss.invuln > 0) boss.invuln--;
  if (boss.declT > 0) boss.declT--;
  const ptMove = Math.max(0, boss.atkT - A.decl);   // movement keyframes use pattern time
  const pos = A.move(ptMove);
  boss.x = pos[0]; boss.y = pos[1];
  const pt = boss.atkT - A.decl;
  if (boss.declT > 0) {
    if (boss.atkT % 5 === 0) {
      const a = rng.range(0, TAU);
      spawnPart(boss.x + Math.cos(a) * 48, boss.y + Math.sin(a) * 30,
        Math.cos(a + 1.5) * 1.4, Math.sin(a + 1.5) * 1.4 - 0.4, 24, 2, '#ffb0d8', 1, 0);
    }
  } else if (pt >= 0) {
    A.fire(pt, A);
    if (A.subs) {
      let s = 0;
      for (let i = 0; i < A.subs.length; i++) if (pt >= A.subs[i][0]) s = i;
      if (s !== boss.sub) {
        boss.sub = s;
        bannerKind = 'sub';
        bannerT = 96;
        bannerName = A.subs[s][1];
        bannerSub = 'PHASE ' + (s + 1) + ' / ' + A.subs.length;
        if (s > 0) sfx('dialog');
      }
    }
  }
  if (boss.hp <= 0 || (pt >= 0 && pt >= A.dur)) endAttack();
}

// ---------------------------------------------------------------------------
//  BOSS RENDER
// ---------------------------------------------------------------------------
function drawSpellCircle(x, y, r, rot, spell) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(rot);
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = spell ? '#ff7ab8' : '#7ff0e4';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, TAU); ctx.stroke();
  const n = spell ? 6 : 4;
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    ctx.globalAlpha = 0.25;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(px, py); ctx.stroke();
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = spell ? '#ffd24a' : '#7ff0e4';
    ctx.beginPath(); ctx.arc(px, py, 2.6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
function renderBoss() {
  if (!boss.active || boss.dead) return;
  const A = BOSS_ATTACKS[boss.phase];
  const t = currentTick;
  const bx = boss.x, by = boss.y;
  // spotlight cone for the Spotlight Serenade
  if (boss.phase === 3) {
    ctx.save();
    ctx.globalAlpha = 0.1 + 0.03 * Math.sin(t * 0.1);
    const grd = ctx.createLinearGradient(0, FIELD_TOP, 0, by + 40);
    grd.addColorStop(0, '#ffe89a');
    grd.addColorStop(1, 'rgba(255,232,154,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.moveTo(bx - 22, FIELD_TOP);
    ctx.lineTo(bx + 22, FIELD_TOP);
    ctx.lineTo(bx + 64, by + 44);
    ctx.lineTo(bx - 64, by + 44);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // telegraph markers for upcoming spotlight destinations
    if (A.markers) {
      const ptn = Math.max(0, boss.atkT - A.decl);
      for (let i = 0; i < A.markers.length; i++) {
        const mk = A.markers[i];
        const lead = mk[0] - ptn;
        if (lead > 0 && lead < 110) {
          const k = 1 - lead / 110;
          ctx.save();
          ctx.globalAlpha = 0.3 + 0.5 * k * (0.6 + 0.4 * Math.sin(t * 0.3));
          ctx.strokeStyle = '#ffe89a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(mk[1], mk[2], 30 - k * 10, 0, TAU);
          ctx.stroke();
          ctx.globalAlpha = 0.5 * k;
          ctx.beginPath();
          ctx.moveTo(mk[1] - 14, mk[2]); ctx.lineTo(mk[1] + 14, mk[2]);
          ctx.moveTo(mk[1], mk[2] - 14); ctx.lineTo(mk[1], mk[2] + 14);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }
  // aura
  const pulse = 0.5 + 0.5 * Math.sin(t * 0.08);
  ctx.save();
  ctx.globalAlpha = 0.16 + 0.08 * pulse;
  const rg = ctx.createRadialGradient(Math.round(bx), Math.round(by + 4), 4, Math.round(bx), Math.round(by + 4), 74);
  rg.addColorStop(0, A.kind === 'S' ? '#ff9aa8' : '#7ff0e4');
  rg.addColorStop(1, 'rgba(20,10,40,0)');
  ctx.fillStyle = rg;
  ctx.beginPath(); ctx.arc(bx, by + 4, 76, 0, TAU); ctx.fill();
  ctx.restore();
  // magic circle
  drawSpellCircle(bx, by + 16, 42 + 3 * pulse, t * 0.02, A.kind === 'S');
  // shadow
  ctx.save();
  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#080414';
  ctx.beginPath();
  ctx.ellipse(Math.round(bx), Math.round(by + 46), 30, 7, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
  // sprite (gentle bob + sway)
  const bob = Math.sin(t * 0.05) * 3;
  const rot = Math.sin(t * 0.03) * 0.035;
  drawSpr(ctx, 'miku', bx, by + bob + 6, { rot: rot });
  // declaration flare
  if (boss.declT > 0) {
    const k = boss.declT / boss.declMax;
    ctx.save();
    ctx.globalAlpha = 0.7 * k;
    ctx.strokeStyle = A.kind === 'S' ? '#ffd24a' : '#7ff0e4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bx, by + 6, 46 + (1 - k) * 64, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.35 * k;
    ctx.beginPath();
    ctx.arc(bx, by + 6, 30 + (1 - k) * 40, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }
  // muzzle glow
  if (boss.glow > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.28 * (boss.glow / 10);
    ctx.fillStyle = '#ffe89a';
    ctx.beginPath(); ctx.arc(bx, by + 24, 38, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // hit flash
  if (boss.flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    drawSpr(ctx, 'miku', bx, by + bob + 6, { a: 0.4 * (boss.flash / 2), rot: rot });
    ctx.restore();
  }
}
