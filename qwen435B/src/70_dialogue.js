// ============================================================================
//  DIALOGUE — 10 lines between Kido and Momo on the riverbank at dusk.
//  The gameplay clock (stageTime) is frozen here; this section adds wall-time
//  but never level time. Z/Space fast-forwards or advances.
// ============================================================================
const DIALOGUE_LINES = [
  { who: 'momo', text: 'Wow wow~ What an audience! This idol\'s private concert was NOT on the schedule, you know~?' },
  { who: 'kido', text: '...The whole town is heatstroke victims. Your "concert" ends here, Kisaragi.' },
  { who: 'momo', text: 'Heatstroke? Huh? No no~ This is STARDOM! See? The sky is blushing just for me!' },
  { who: 'kido', text: 'That sky is burning because your eye won\'t close. The snakes spread because you\'re afraid of the curtain call.' },
  { who: 'momo', text: '...Afraid? This idol has never been afraid! ...Maybe a little. But still—' },
  { who: 'kido', text: 'Then take your medicine. My staff doesn\'t do half-measures.' },
  { who: 'momo', text: 'Fine, fine! If you can keep up with THIS tempo—' },
  { who: 'kido', text: '...You call that tempo? Please don\'t step on the beat.' },
  { who: 'momo', text: 'Oh, you\'re asking for it! Heatstroke Eye— ACTIVATING!' },
  { who: 'kido', text: '(That eye is burning... I have to end this before the whole town melts away.)' },
];

let prevAdv = false; // Z-edge latch for dialogue

function startDialogue() {
  state = ST.DIALOGUE;
  dialogueState.active = true;
  dialogueState.lineIndex = 0;
  dialogueState.timer = 0;
  dialogueState.lines = DIALOGUE_LINES;
  announceText = '';
  // the field stands down: everything dissolves into dusk-light before the talk
  for (const b of bullets) addFx({ type: 'p', x: b.x, y: b.y, vx: 0, vy: -0.8, color: '#ffd9a0', life: 20, size: 2 });
  bullets.length = 0;
  for (const e of enemies) burst(e.x, e.y, '#ffd9a0', 6, 2.4, 22);
  enemies.length = 0;
  items.length = 0;
  for (const sh of shots) addFx({ type: 'p', x: sh.x, y: sh.y, vx: 0, vy: -0.8, color: '#bfffdf', life: 16, size: 2 });
  shots.length = 0;
  currentAttackName = 'Conversation';
  stopTrack();
  startTrack('dialogue');
}

function lineDuration(line) { return 66 + Math.floor(line.text.length * 1.35); }

function updateDialogue() {
  const ds = dialogueState;
  if (!ds.active) return;
  ds.timer++;
  const line = ds.lines[ds.lineIndex];
  const full = lineDuration(line);
  const advHeld = !!keys['shoot'];
  const advEdge = advHeld && !prevAdv;
  prevAdv = advHeld;
  // Z while typing reveals the whole line; Z when complete advances
  if (advEdge && ds.timer < full) ds.timer = full;
  else if (advEdge && ds.timer >= full) { nextLine(); return; }
  if (ds.timer >= full + 34) nextLine(); // brief reading pause after typing
}
function nextLine() {
  const ds = dialogueState;
  ds.lineIndex++;
  ds.timer = 0;
  if (ds.lineIndex >= ds.lines.length) {
    ds.active = false;
    startBoss(0);
  }
}

// --- rendering ---------------------------------------------------------------
function wrapText(text, maxChars) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur ? cur + ' ' : '') + w;
  }
  if (cur) lines.push(cur);
  return lines;
}

function renderDialogue() {
  const ds = dialogueState;
  if (!ds.active) return;
  const line = ds.lines[ds.lineIndex];
  // dim first...
  ctx.fillStyle = 'rgba(8,4,14,0.55)';
  ctx.fillRect(0, 0, W, H);
  // ...then the two-shot on top: Kido left, Momo right, under spotlights
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  glowDotCtx(100, 402, 60, 'rgba(140,255,190,0.16)');
  glowDotCtx(380, 386, 74, 'rgba(255,140,190,0.16)');
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.96;
  // grounding shadows so the two-shot doesn't float
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(100, 434, 20, 5, 0, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(380, 434, 26, 6, 0, 0, TAU); ctx.fill();
  ctx.drawImage(SPR.player, 100 - 17, 402 - 30);
  ctx.drawImage(SPR.boss, 380 - 34, 386 - 46);
  ctx.restore();
  // box
  const bx = 24, by = 430, bw = W - 48, bh = 176;
  ctx.fillStyle = 'rgba(16,8,24,0.82)';
  roundRect(bx, by, bw, bh, 10); ctx.fill();
  ctx.strokeStyle = line.who === 'momo' ? '#ff5fae' : '#5ad97e';
  ctx.lineWidth = 2;
  roundRect(bx, by, bw, bh, 10); ctx.stroke();
  // portrait
  const port = line.who === 'momo' ? SPR.port_momo : SPR.port_kido;
  ctx.drawImage(port, bx + 12, by + 14, 76, 76);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  roundRect(bx + 12, by + 14, 76, 76, 6); ctx.stroke();
  // name tag
  ctx.font = 'bold 15px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = line.who === 'momo' ? '#ff8fc2' : '#8fe8b0';
  ctx.fillText(line.who === 'momo' ? 'MOMO KISARAGI' : 'KIDO TSUBOMI', bx + 102, by + 30);
  // typewriter text
  const chars = Math.floor(ds.timer * 1.5);
  const shown = line.text.slice(0, chars);
  const lines = wrapText(shown, 40);
  ctx.font = '14px "Courier New", monospace';
  ctx.fillStyle = '#f2ecdf';
  for (let i = 0; i < Math.min(lines.length, 3); i++) {
    ctx.fillText(lines[i], bx + 102, by + 56 + i * 22);
  }
  // advance indicator
  if (ds.timer >= lineDuration(line)) {
    if (currentTick % 40 < 26) {
      ctx.fillStyle = '#ffd94a';
      ctx.fillText('▼ Z', bx + bw - 52, by + bh - 14);
    }
  }
  // line counter
  ctx.fillStyle = 'rgba(242,236,223,0.5)';
  ctx.font = '11px "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillText((ds.lineIndex + 1) + ' / ' + ds.lines.length, bx + bw - 14, by + 24);
  ctx.textAlign = 'left';
}
function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}