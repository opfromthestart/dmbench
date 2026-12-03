
// ============================================================================
//  DIALOGUE
// ============================================================================
const DIALOGUE = [
  { who: 'RIN',  text: 'So this is the top of the avenue. The petals are falling upward. That part is new.' },
  { who: 'MIKU', text: 'You climbed a thousand blossoms to stand here, little fox. Most turn back at the first curtain.' },
  { who: 'RIN',  text: 'I don\u2019t turn back. I break through. Ask anyone.' },
  { who: 'MIKU', text: 'Bold. This stage is mine tonight \u2014 the last spring of Taisho, kept alive on a single song.' },
  { who: 'RIN',  text: 'Kept alive? You are holding the whole festival hostage. The lanterns down there are crying sparks.' },
  { who: 'MIKU', text: 'A festival ends. A song does not. I only asked the blossoms to keep their promise.' },
  { who: 'RIN',  text: 'By freezing the night? You are not a guardian, Miku. You are a music box with a lock on it.' },
  { who: 'MIKU', text: 'And you are a girl with two hands and too much courage. Come, then. Dance the box open.' },
  { who: 'RIN',  text: 'I am not much of a dancer. I do have a fan, though.' },
  { who: 'MIKU', text: 'Then show me the step you would use to end a song. I have waited a hundred springs for a partner.' },
  { who: 'RIN',  text: 'Careful what you wish for. My steps are loud.' },
  { who: 'MIKU', text: 'Loud is good. It is the silence I have been trying to avoid. Now bow \u2014 here come the thousand blossoms.' },
];

let dialogueState = { active: false, lineIndex: 0, timer: 0, lines: [], held: false, done: false };

function startDialogue() {
  state = 'dialogue';
  dialogueState.active = true;
  dialogueState.lines = DIALOGUE;
  dialogueState.lineIndex = 0;
  dialogueState.timer = 0;
  dialogueState.held = !!(keys['z'] || keys['shoot']);
  dialogueState.outro = 0;
  dissolveBullets();
  enemies.length = 0;
  boss.active = false;
  musicMode = 'dialogue';
}

function lineFullTime(line) { return 34 + line.text.length * 0.85; }

function updateDialogue() {
  const d = dialogueState;
  d.timer++;
  const line = d.lines[d.lineIndex];
  if (!line) { d.active = false; startBoss(); return; }
  const held = !!(keys['z'] || keys['shoot']);
  const pressed = held && !d.held;
  d.held = held;
  const full = lineFullTime(line);
  if ((pressed && d.timer > full * 0.5) || (d.timer > full + 100)) {
    d.lineIndex++;
    d.timer = 0;
    if (d.lineIndex >= d.lines.length) {
      d.active = false;
      startBoss();
    }
  }
}
