// ===========================================================================
//  ENEMIES
//  Every enemy enters from off-screen, takes up a station, fights, and then
//  flies off the top.  Nothing is ever created in the middle of the screen
//  and nothing is ever deleted while it is still on it.
// ===========================================================================
function spawnEnemy(kind, x, y, opts) {
  const def = ENEMY_DEFS[kind];
  const e = {
    kind: kind, spr: def.spr, x: x, y: y, r: def.r,
    hp: def.hp * (opts && opts.hpMul ? opts.hpMul : 1), maxHp: def.hp * (opts && opts.hpMul ? opts.hpMul : 1),
    t: 0, state: 'enter', tx: x, ty: y, spd: (opts && opts.spd) || 3.2,
    life: (opts && opts.life) || 520, fireT: (opts && opts.fire0) || 26,
    mem: {}, hitT: 0, ang: 0, flash: 0,
  };
  if (opts) for (const k in opts) if (k !== 'hpMul') e[k] = opts[k];
  e.tx = (opts && opts.tx !== undefined) ? opts.tx : x;
  e.ty = (opts && opts.ty !== undefined) ? opts.ty : y;
  if (e.y0 === undefined) e.y0 = y;
  entities.push(e);
  return e;
}

// moves e toward (tx,ty); returns true when it has arrived
function moveTo(e, tx, ty, spd) {
  const dx = tx - e.x, dy = ty - e.y;
  const d = Math.sqrt(dx * dx + dy * dy);
  if (d < spd) { e.x = tx; e.y = ty; return true; }
  e.x += dx / d * spd;
  e.y += dy / d * spd;
  return false;
}

// shared entry / exit scaffolding; returns false while still entering
function enterExit(e, spd) {
  if (e.state === 'enter') {
    if (moveTo(e, e.tx, e.ty, spd)) { e.state = 'fight'; e.t = 0; }
    else if (e.mem.enterFire) e.mem.enterFire(e);
    return false;
  }
  if (e.state === 'exit') {
    e.y -= spd * 1.15;
    return false;
  }
  e.t++;
  return true;
}

const ENEMY_DEFS = {
  // --- red matryoshka: the bread-and-butter enemy, aimed fans -------------
  doll: {
    spr: 'doll', r: 13, hp: 26,
    ai: function (e) {
      if (e.orbit) {
        // carousel: glide onto the ellipse, then orbit and fire on a shared beat
        if (e.state === 'enter') {
          e.mem.a = (e.mem.a === undefined) ? e.a0 : e.mem.a;
          const tx = e.cx + Math.cos(e.mem.a) * e.orbitRx;
          const ty = e.cy + Math.sin(e.mem.a) * e.orbitRy;
          if (moveTo(e, tx, ty, e.spd)) { e.state = 'fight'; e.t = 0; }
          return;
        }
        if (e.state === 'exit') { e.y -= e.spd * 1.15; return; }
        e.t++;
        if (e.t > e.life) { e.state = 'exit'; return; }
        e.mem.a += e.orbitW;
        e.x = e.cx + Math.cos(e.mem.a) * e.orbitRx;
        e.y = e.cy + Math.sin(e.mem.a) * e.orbitRy;
        if (e.t > e.fire0 && currentTick % e.fireEvery === 0) {
          fireAimedFan(e.x, e.y + 10, 3, 0.26, 2.5, 'doll');
          e.flash = 4;
        }
        return;
      }
      if (!enterExit(e, e.spd)) return;
      if (e.t > e.life) { e.state = 'exit'; return; }
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.fireEvery || 78) === 0) {
        fireAimedFan(e.x, e.y + 12, 3, 0.24, 2.45, 'doll');
        e.flash = 4;
      }
    },
  },
  // --- violet matryoshka: slow rotating rings -----------------------------
  dollV: {
    spr: 'dollV', r: 13, hp: 34,
    ai: function (e) {
      if (!enterExit(e, e.spd)) return;
      if (e.t > e.life) { e.state = 'exit'; return; }
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.fireEvery || 88) === 0) {
        const k = (e.mem.ring = (e.mem.ring || 0) + 1);
        fireRing(e.x, e.y + 8, 10, 2.05, 'orb', { start: k * 0.31 });
        e.flash = 4;
      }
    },
  },
  // --- gold matryoshka: fast aimed needles ---------------------------------
  dollG: {
    spr: 'dollG', r: 13, hp: 30,
    ai: function (e) {
      if (!enterExit(e, e.spd)) return;
      if (e.t > e.life) { e.state = 'exit'; return; }
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.fireEvery || 46) === 0) {
        fireAimedFan(e.x, e.y + 12, 2, 0.12, 3.3, 'rice');
        e.flash = 3;
      }
    },
  },
  // --- gramophone: continuous two-arm spiral -------------------------------
  gramo: {
    spr: 'gramo', r: 16, hp: 56,
    ai: function (e) {
      if (!enterExit(e, e.spd)) return;
      if (e.t > e.life) { e.state = 'exit'; return; }
      const every = e.fireEvery || 9;
      if (e.t >= e.fireT && (e.t - e.fireT) % every === 0) {
        const a = (e.mem.a = (e.mem.a === undefined ? e.ang : e.mem.a + (e.fireCurve || 0.20)));
        const arms = e.arms || 2;
        for (let i = 0; i < arms; i++) fire(e.x, e.y + 10, a + i * TAU / arms, e.fireSpeed || 1.9, 'doll');
        e.flash = 2;
      }
    },
  },
  // --- sewing spool: falls a needle curtain with a moving gap --------------
  spool: {
    spr: 'spool', r: 14, hp: 44,
    ai: function (e) {
      if (!enterExit(e, e.spd)) return;
      if (e.t > e.life) { e.state = 'exit'; return; }
      const gapW = e.gapW || 108;
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.fireEvery || 140) === 0) {
        const k = (e.mem.n = (e.mem.n || 0) + 1);
        const gapX = 240 + Math.sin(k * 1.7 + (e.gapPhase || 0)) * 150;
        fireCurtain(-16, e.fireSpeed || 1.55, 'rice', gapX, gapW, e.spacing || 30);
        e.flash = 4;
      }
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.aimEvery || 84) === 0) {
        fireAimedFan(e.x, e.y + 12, 1, 0, 3.0, 'shard');
      }
    },
  },
  // --- mirror: throws bullets that bounce off the side walls ---------------
  mirror: {
    spr: 'mirror', r: 14, hp: 38,
    ai: function (e) {
      if (!enterExit(e, e.spd)) return;
      if (e.t > e.life) { e.state = 'exit'; return; }
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.fireEvery || 104) === 0) {
        const k = (e.mem.n = (e.mem.n || 0) + 1);
        const side = (k & 1) ? 1 : -1;
        // bank shot: aim at the player's mirror image across the side wall, so
        // the bullet bounces once and comes back through the player's position
        const wallX = side > 0 ? VIEW_W - 8 : 8;
        const refl = clamp(2 * wallX - player.x, -260, VIEW_W + 260);
        const a = Math.atan2(player.y - e.y, refl - e.x);
        fire(e.x, e.y + 10, a, 2.6, 'doll', { bounce: 3 });
        fire(e.x, e.y + 10, a + (e.spread || 0.34) * side, 2.35, 'doll', { bounce: 2 });
        e.flash = 4;
      }
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.ringEvery || 190) === 0) {
        fireRing(e.x, e.y + 8, 8, 1.85, 'orb', { start: e.t * 0.01 });
      }
    },
  },
  // --- spinning top: orbits a point while spiralling ----------------------
  top: {
    spr: 'top', r: 13, hp: 40,
    ai: function (e) {
      if (e.state === 'enter') {
        // spiral inward to the orbit radius, never popping into place
        e.mem.a = (e.mem.a === undefined) ? (e.ang || 0) : e.mem.a + (e.orbitW || 0.017);
        const rad = e.orbitR || 110;
        const tx = (e.cx || 240) + Math.cos(e.mem.a) * rad;
        const ty = (e.cy || 170) + Math.sin(e.mem.a) * rad * (e.orbitSquash || 1);
        const d = Math.hypot(tx - e.x, ty - e.y);
        if (d < 26) e.state = 'fight';
        else { e.x += (tx - e.x) / d * e.spd; e.y += (ty - e.y) / d * e.spd; }
        return;
      }
      if (e.state === 'exit') { e.y -= e.spd * 1.15; return; }
      e.t++;
      if (e.t > e.life) { e.state = 'exit'; return; }
      e.mem.a += (e.orbitW || 0.017);
      const rad = e.orbitR || 110;
      e.x = (e.cx || 240) + Math.cos(e.mem.a) * rad;
      e.y = (e.cy || 170) + Math.sin(e.mem.a) * rad * (e.orbitSquash || 1);
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.fireEvery || 9) === 0) {
        const a = (e.mem.s = (e.mem.s === undefined ? 0 : e.mem.s + (e.fireCurve || 0.16)));
        for (let i = 0; i < (e.arms || 2); i++) fire(e.x, e.y, a + i * TAU / (e.arms || 2), e.fireSpeed || 1.9, 'doll');
        e.flash = 2;
      }
    },
  },
  // --- pale inner twin: sweeps across the field, quick aimed rice ---------
  twin: {
    spr: 'twin', r: 11, hp: 20,
    ai: function (e) {
      if (e.state === 'enter') { e.state = 'fight'; e.t = 0; }
      e.t++;
      if (e.t > e.life) { e.state = 'exit'; return; }
      // travel along a sine path across the width
      e.x += e.vx || 3.0;
      e.y = e.y0 + Math.sin(e.t * 0.045) * (e.sweep || 46);
      if (e.x < -30 || e.x > VIEW_W + 30) { e.state = 'exit'; return; }
      if (e.t >= e.fireT && (e.t - e.fireT) % (e.fireEvery || 44) === 0) {
        fireAimedFan(e.x, e.y, 2, 0.14, 3.0, 'rice');
        e.flash = 3;
      }
    },
  },
};

function updateEnemies() {
  for (let i = entities.length - 1; i >= 0; i--) {
    const e = entities[i];
    e.flash = e.flash > 0 ? e.flash - 1 : 0;
    if (e.hitT > 0) e.hitT--;
    ENEMY_DEFS[e.kind].ai(e);
    if (e.state === 'exit' && (e.y < -70 || e.x < -70 || e.x > VIEW_W + 70)) { removeEnemy(i); continue; }
    if (e.y > VIEW_H + 90) { removeEnemy(i); continue; }
    if (e.hp <= 0) { killEnemy(e); removeEnemy(i); continue; }
  }
}
function removeEnemy(i) {
  const last = entities.length - 1;
  entities[i] = entities[last];
  entities.pop();
}
function killEnemy(e) {
  score += 800 + Math.round(e.maxHp * 30);
  burst(e.x, e.y, PAL.pinkL, 12, 2.6, 26);
  addRing(e.x, e.y, 6, 34, 14, PAL.pinkL);
  sfx('kill');
}

function renderEnemies(g) {
  for (let i = 0; i < entities.length; i++) {
    const e = entities[i];
    const bob = Math.sin((currentTick + i * 37) * 0.07) * 1.5;
    // soft shadow under the sprite so it sits on the field
    g.fillStyle = css(PAL.n0, 0.35);
    for (let k = 0; k < 3; k++) {
      const w = Math.round(e.r * 2 - k * 5);
      g.fillRect(Math.round(e.x - w / 2), Math.round(e.y + e.r * 0.9 + k), w, 2);
    }
    drawSpr(g, e.spr, e.x, e.y + bob);
    if (e.hitT > 0) drawSpr(g, e.spr, e.x, e.y + bob, 0.75);   // hit flash
    if (e.flash > 0) {
      g.fillStyle = css(PAL.cream, e.flash / 10);
      g.fillRect(Math.round(e.x) - 2, Math.round(e.y) - e.r - 3, 4, 3);
    }
  }
}
