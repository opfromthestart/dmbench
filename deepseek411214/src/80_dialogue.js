// ============================================================================
//  DIALOGUE: 12 lines between Kasane Teto and Hatsune Miku.
//  The level clock is frozen while dialogueState.active. Lines only advance on
//  player input (Z / Space / Enter): first press completes the typewriter,
//  second press moves on. Nothing is ever skipped automatically.
// ============================================================================
const DIALOGUE_LINES = [
  { who: 'miku', face: 'miku_smug_p', text: "Welcome, welcome, to the Midnight Hypnosis Hour! Tonight's special guest is... YOU!" },
  { who: 'teto', face: 'teto_p', text: "Tch. A hypnosis variety show? You dragged me all the way to this studio for THAT?" },
  { who: 'miku', face: 'miku_hypno_p', text: "Don't be shy! One little spin of the spiral and every worry just melts away~" },
  { who: 'teto', face: 'teto_angry_p', text: "My worries aren't the problem! The whole city is glued to your channel!" },
  { who: 'miku', face: 'miku_smug_p', text: "Glued? They're delighted! Ninety-nine percent viewer satisfaction, and rising!" },
  { who: 'teto', face: 'teto_p', text: "That's a rating, not a smile. And nobody who watches your show comes back out." },
  { who: 'miku', face: 'miku_hypno_p', text: "Oh, they leave eventually. After the finale. After the encore. After... forever~" },
  { who: 'teto', face: 'teto_angry_p', text: "Then the broadcast ends tonight. I'll tear that antenna down myself!" },
  { who: 'miku', face: 'miku_smug_p', text: "Such spirit! Do you know how hard it is to find a guest who still has opinions?" },
  { who: 'teto', face: 'teto_p', text: "I'm a chimera, remember? Half human, half beast. Neither half watches your show." },
  { who: 'miku', face: 'miku_hypno_p', text: "Then let's give the viewers a finale they can't look away from. Ready, Teto-chan?" },
  { who: 'teto', face: 'teto_angry_p', text: "Cut the sweet talk! I'm smashing your ratings AND your remote!" }
];
const DIALOG_WRAP = 26;

function startDialogue() {
  gameState = 'dialogue';
  stateT = 0;
  dialogueState.active = true;
  dialogueState.lineIndex = 0;
  dialogueState.timer = 0;
  dialogueState.lines = DIALOGUE_LINES;
  dialogueState.reveal = 0;
  dialogueState.typeAcc = 0;
  dialogueState.done = false;
  dialogueState.blipT = 0;
  currentAttackName = 'INTERMISSION';
  entities.length = 0;
  if (bulletCount > 0) { clearAllBullets(); sfx('fizz'); }
  bgPhase = -1; bgFade = 0;
  playTrack('dialogue');
  sfx('select');
}
function finishDialogue() {
  dialogueState.active = false;
  dialogueState.done = true;
  stageTime = STAGE_END;
  gameState = 'boss';
  stateT = 0;
  startBoss();
}
function updateDialogue(P) {
  const d = dialogueState;
  d.timer++;
  const line = d.lines[d.lineIndex];
  if (!line) { finishDialogue(); return; }
  const full = line.text.length;
  if (d.reveal < full) {
    d.typeAcc += 0.7;
    while (d.typeAcc >= 1 && d.reveal < full) {
      d.typeAcc -= 1;
      d.reveal++;
      if (d.reveal % 4 === 0) sfx('dialog');
    }
  }
  if (P.ok || P.shoot || P.z) {
    if (d.reveal < full) {
      d.reveal = full;
      d.typeAcc = 0;
      sfx('dialog');
    } else {
      d.lineIndex++;
      d.reveal = 0;
      d.typeAcc = 0;
      d.timer = 0;
      sfx('select');
      if (d.lineIndex >= d.lines.length) finishDialogue();
    }
  }
}
function renderDialogue() {
  const d = dialogueState;
  const line = d.lines[d.lineIndex];
  if (!line) return;
  const t = d.timer;
  // dim the stage
  ctx.save();
  ctx.fillStyle = 'rgba(8,4,22,0.5)';
  ctx.fillRect(0, FIELD_TOP, W, FIELD_BOTTOM - FIELD_TOP);
  // the two performers on stage (speaker highlighted)
  const tetoTalk = line.who === 'teto';
  const bobT = tetoTalk ? Math.sin(t * 0.08) * 3 : 0;
  const bobM = !tetoTalk ? Math.sin(t * 0.08) * 3 : 0;
  drawSpr(ctx, 'teto', 100, 336 + bobT, { s: 1.8, a: tetoTalk ? 1 : 0.5 });
  drawSpr(ctx, 'miku', 362, 306 + bobM, { s: 1.75, a: tetoTalk ? 0.5 : 1 });
  ctx.restore();

  // ---- dialogue box (semi-transparent) ----
  const bx = 12, by = 438, bw = 456, bh = 196;
  ctx.save();
  ctx.globalAlpha = 0.86;
  ctx.fillStyle = '#0e0820';
  ctx.fillRect(bx, by, bw, bh);
  ctx.globalAlpha = 1;
  const accent = tetoTalk ? '#ff5a6e' : '#2fd4c8';
  ctx.fillStyle = '#180a20';
  ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
  ctx.fillStyle = accent;
  ctx.fillRect(bx, by, bw, 2);
  ctx.fillRect(bx, by + bh - 2, bw, 2);
  ctx.fillRect(bx, by, 2, bh);
  ctx.fillRect(bx + bw - 2, by, 2, bh);
  ctx.fillStyle = 'rgba(255,246,238,0.12)';
  ctx.fillRect(bx + 4, by + 4, bw - 8, 1);
  // portrait panel
  const px = bx + 8, py = by + 10, pw = 112, ph = 162;
  ctx.fillStyle = '#150a2c';
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, pw - 1, ph - 1);
  ctx.fillStyle = accent;
  ctx.globalAlpha = 0.18;
  ctx.fillRect(px, py, pw, 16);
  ctx.globalAlpha = 1;
  drawSpr(ctx, line.face, px + pw / 2, py + ph / 2 + 6, { s: 0.86 });
  // name plate
  const nx = px + pw + 12;
  drawText(ctx, line.who === 'teto' ? 'KASANE TETO' : 'HATSUNE MIKU', nx, by + 12, accent, 1, { shadow: true });
  drawText(ctx, (d.lineIndex + 1) + ' / ' + d.lines.length, bx + bw - 12, by + 12, '#8a7a9a', 1, { align: 'right', shadow: true });
  // text
  const lines = wrapText(line.text, DIALOG_WRAP);
  const shown = line.text.slice(0, d.reveal);
  let remaining = shown.length;
  for (let i = 0; i < lines.length && i < 5; i++) {
    const ln = lines[i];
    const part = remaining >= ln.length ? ln : ln.slice(0, Math.max(0, remaining));
    remaining -= ln.length + 1;
    if (part.length) {
      drawText(ctx, part, nx, by + 34 + i * 26, '#fff6ee', 2, { shadow: true, spacing: 1 });
    }
  }
  // prompt arrow when line fully revealed
  if (d.reveal >= line.text.length) {
    const blink = Math.floor(t / 16) % 2 === 0;
    if (blink) {
      drawSpr(ctx, 'ic_arrow', bx + bw - 26, by + bh - 20, { a: 1 });
      drawText(ctx, 'Z', bx + bw - 44, by + bh - 26, '#ffd24a', 1, { shadow: true });
    }
  } else {
    drawText(ctx, '...', bx + bw - 30, by + bh - 24, '#8a7a9a', 1, {});
  }
  ctx.restore();
}
