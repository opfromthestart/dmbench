// ===========================================================================
//  DIALOGUE  --  10 lines between GUMI (the diver) and MIKU (the outer doll).
//  The scene freezes the level clock (the base engine returns before
//  stageTime++ while dialogueState.active).  Lines type on, Z / Space / Enter
//  finishes and advances the line, and a line advances by itself a moment
//  after it has finished typing, so the scene can neither stall nor be
//  skipped by accident.
// ===========================================================================
const DIALOGUE = [
  { who: 'miku', text: "So the diver made it all the way down. Welcome to the innermost layer, little GUMI." },
  { who: 'gumi', text: "Three shells, four shells, all humming the same tune. Of course I came - the noise was driving me up the wall." },
  { who: 'miku', text: "Every doll I open holds a smaller one. Every shell I crack sings a note higher than the last." },
  { who: 'gumi', text: "And the smallest one is you? Cute. That sounds like a very tidy excuse." },
  { who: 'miku', text: "It is not an excuse. It is a chord. You have been humming it since the very first layer." },
  { who: 'gumi', text: "Sure I have. My headphones will not stop ringing, so let us see if you dance as well as you rhyme." },
  { who: 'miku', text: "Then spin with me - one, two, one, two. Lose the beat and the seam splits right open." },
  { who: 'gumi', text: "Do not worry about me. I brought two little dolls of my own to keep time." },
  { who: 'miku', text: "Then open wide, diver! Every layer at once - the outer shell and the innermost me!" },
  { who: 'gumi', text: "Twelve layers and all of them loud. Fine. Let us dance." },
];
const DIALOG_CPS = 0.62;     // characters revealed per tick
const DIALOG_HOLD = 80;      // ticks to wait after a line has fully typed

let advLatch = false;

function startDialogue() {
  dialogueState.active = true;
  dialogueState.lineIndex = 0;
  dialogueState.timer = 0;
  dialogueState.lines = DIALOGUE;
  gameState = 'dialogue';
  currentAttackName = 'Dialogue';
  boss.x = 240; boss.y = 132; boss.active = false;
  // the field folds away: every bullet becomes a spark, never a silent delete
  for (let i = bullets.length - 1; i >= 0; i--) {
    addSpark(bullets[i].x, bullets[i].y, 0, -1.4, PAL.tealL, 22);
    removeBullet(i);
  }
  entities.length = 0;
  shots.length = 0;
  audioSetTrack('dialogue');
  bannerTimer = 0;
}

function dialogueChars(idx) {
  const line = DIALOGUE[idx];
  return Math.min(line.text.length, Math.floor(dialogueState.timer * DIALOG_CPS));
}

function updateDialogueTick() {
  dialogueState.timer++;
  const line = DIALOGUE[dialogueState.lineIndex];
  const typeTicks = Math.ceil(line.text.length / DIALOG_CPS);
  const adv = !!(keys['z'] || keys[' '] || keys['enter']);
  const fresh = adv && !advLatch;
  advLatch = adv;
  const shown = Math.floor(dialogueState.timer * DIALOG_CPS);

  if (fresh && shown < line.text.length) {          // first press: finish typing
    dialogueState.timer = typeTicks;
    return;
  }
  if (fresh || dialogueState.timer >= typeTicks + DIALOG_HOLD) {
    dialogueState.lineIndex++;
    dialogueState.timer = 0;
    if (dialogueState.lineIndex >= DIALOGUE.length) {
      dialogueState.active = false;
      startBossFight();
    } else {
      sfx('item');
    }
  }
}

function startBossFight() {
  gameState = 'boss';
  boss.active = true;
  stageTime = BOSS_START;      // the level clock resumes at 2:00
  attackIndex = 0;
  startAttack(0);
}

function wrapText(str, maxChars) {
  const out = [];
  let cur = '';
  const words = str.split(' ');
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (cur.length === 0) cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else { out.push(cur); cur = w; }
  }
  if (cur.length) out.push(cur);
  return out;
}

function renderDialogue(g) {
  const line = DIALOGUE[dialogueState.lineIndex];
  if (!line) return;
  const isMiku = line.who === 'miku';
  const px = 16, py = 400, pw = 448, ph = 200;

  // semi-transparent panel
  g.fillStyle = 'rgba(10,6,20,0.55)';
  g.fillRect(px - 4, py - 4, pw + 8, ph + 8);
  g.fillStyle = 'rgba(14,9,28,0.78)';
  g.fillRect(px, py, pw, ph);
  g.fillStyle = css(isMiku ? PAL.teal : PAL.mint, 0.95);
  g.fillRect(px, py, pw, 2);
  g.fillRect(px, py + ph - 2, pw, 2);
  g.fillStyle = css(PAL.ink3, 0.9);
  g.fillRect(px, py + 2, 1, ph - 4);
  g.fillRect(px + pw - 1, py + 2, 1, ph - 4);

  // portrait: the same sprite as in the fight, scaled up crisply
  const cx = px + 60, cy = py + 104;
  const sc = isMiku ? 1.45 : 2.35;
  const spr = SPR[isMiku ? 'miku' : 'gumi'];
  if (spr) {
    g.fillStyle = css(isMiku ? PAL.tealDD : PAL.mintDD, 0.45);
    g.fillRect(Math.round(cx - 46), Math.round(cy - 66), 92, 132);
    const w = Math.round(spr.width * sc), h = Math.round(spr.height * sc);
    g.drawImage(spr, Math.round(cx - w / 2), Math.round(cy - h / 2), w, h);
  }

  // name plate: name on the first row, role under it
  const nameX = px + 6, nameY = py + 6;
  g.fillStyle = css(isMiku ? PAL.tealD : PAL.mintDD, 0.95);
  g.fillRect(nameX, nameY, 76, 30);
  drawText(g, isMiku ? 'MIKU' : 'GUMI', nameX + 6, nameY + 4, '#fff3d6', 2);
  drawText(g, isMiku ? 'OUTER DOLL' : 'DIVER', nameX + 6, nameY + 21, css(PAL.cream), 1);

  // body text, typed on, wrapped to 27 columns
  const shown = dialogueChars(dialogueState.lineIndex);
  const full = line.text;
  const visible = full.slice(0, shown);
  const rows = wrapText(full, 27);
  const tx = px + 124;
  let ty = py + 44;
  let left = visible.length;
  for (let i = 0; i < rows.length && left > 0; i++) {
    drawText(g, rows[i].slice(0, left), tx, ty, '#f6f0ff', 2);
    left -= rows[i].length + 1;
    ty += 22;
  }
  // caret while typing, advance prompt when the line is done
  if (shown < full.length) {
    if ((currentTick >> 3) & 1) {
      const row = Math.min(rows.length - 1, Math.floor(visible.length / 27));
      g.fillStyle = '#8ff4e8';
      g.fillRect(tx + 2, py + 44 + row * 22 + 17, 8, 2);
    }
  } else {
    const blink = (currentTick >> 4) & 1;
    drawTextR(g, 'Z >', px + pw - 12, py + ph - 26, blink ? '#ffd75e' : '#c8912a', 2);
  }
  drawTextR(g, (dialogueState.lineIndex + 1) + '/' + DIALOGUE.length, px + pw - 12, py + 10, css(PAL.grey), 1);
}
