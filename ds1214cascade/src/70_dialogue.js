// ============================================================================
//  LAGTRAIN — 10-line pre-boss dialogue (clock frozen, not counted in level time)
// ============================================================================
const DIALOGUE = [
  { who: 'yuki', name: 'Kaai Yuki',   text: "The clock has said 5:00 for hours... The last train isn't coming, is it." },
  { who: 'miku', name: 'Hatsune Miku', text: "Welcome to Platform 5~! ♪ The 5:00 Lagtrain is right on schedule — forever and ever!" },
  { who: 'yuki', name: 'Kaai Yuki',   text: "You're the Conductor. You're the one holding the signal down." },
  { who: 'miku', name: 'Hatsune Miku', text: "If the train leaves, everyone goes home! The rain, the puddles, the waiting — isn't it nicer when the song never ends?" },
  { who: 'yuki', name: 'Kaai Yuki',   text: "My homework is getting soggy and my bento has gone cold. I'm getting on that train." },
  { who: 'miku', name: 'Hatsune Miku', text: "Then let's play! Dodge the drops, dodge the clock hands — beat me and I'll pull the lever myself!" },
  { who: 'yuki', name: 'Kaai Yuki',   text: "...Fine. But when I win, you let the 5:00 leave. Promise?" },
  { who: 'miku', name: 'Hatsune Miku', text: "Promise~! Spell card, declared! ♪ Eternity Sign 「Delayed Departure」! Try not to get stuck in the rain." },
  { who: 'yuki', name: 'Kaai Yuki',   text: "Sixty seconds a minute, sixty minutes an hour... I'll break this loop myself." },
  { who: 'miku', name: 'Hatsune Miku', text: "Ahaha! Then here comes the last train! Lag Sign 「The 5:00 That Never Comes」!!" },
];
const DIALOGUE_SIDE = { yuki: 'left', miku: 'right' };

function startDialogue() {
  G.mode = 'dialogue';
  clearBullets(false); // time freezes; leftover drops shatter as sparkles
  dialogueState = {
    active: true, lineIndex: 0, timer: 0, lines: DIALOGUE,
    lineT: 0, chars: 0, hold: 0, done: false, popT: 0,
  };
  G.prevShoot = true; // require a fresh press to advance
  G.dialoguePopped = false;
  audioSetMode('dialogue');
  sfx('page');
}

function dialogueAdvance() {
  const d = dialogueState;
  const line = d.lines[d.lineIndex];
  if (!d.done) {
    d.chars = line.text.length;
    d.done = true;
    d.hold = 0;
  } else if (d.hold > 8) {
    d.lineIndex++;
    d.lineT = 0; d.chars = 0; d.hold = 0; d.done = false; d.popT = 8;
    sfx('page');
    if (d.lineIndex >= d.lines.length) {
      dialogueState.active = false;
      G.mode = 'boss';
      startBossAttack(0);
    }
  }
}

function updateDialogue() {
  const d = dialogueState;
  if (!d.active) return;
  const line = d.lines[d.lineIndex];
  d.lineT++;
  if (d.popT > 0) d.popT--;
  if (!d.done) {
    // typewriter: ~1.6 chars per tick, finish instantly with Z/Space
    d.chars = Math.min(line.text.length, d.chars + 1.6);
    if (d.chars >= line.text.length) { d.done = true; d.hold = 0; }
  } else {
    d.hold++;
  }
  const shootNow = keys['shoot'] || keys['z'] || keys[' '] || press['z'] || press[' '];
  if (shootNow && !G.prevShoot) dialogueAdvance();
  G.prevShoot = !!shootNow;
  // auto-advance so no input can ever skip a line before it is shown
  if (d.done && d.hold > 80) dialogueAdvance();
  // frozen-time leftovers: sparkle fades and ambient particles keep drifting
  updateBullets();
  updateParticles();
}
