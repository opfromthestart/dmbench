// ============================================================================
//  DIALOGUE - twelve lines, stage clock frozen
// ============================================================================

const DIALOGUE = [
  { who: 'MIKU', text: 'Ah... a guest who slipped past the spell. How rude~' },
  { who: 'LEN',  text: 'Snap out of it! This whole stage is your hypnosis.' },
  { who: 'MIKU', text: 'Ehehe~ It is not hypnosis if you are enjoying it.' },
  { who: 'LEN',  text: 'I am not enjoying being a puppet. Look at my baton.' },
  { who: 'MIKU', text: 'But everyone is dancing. Can you hear the spiral?' },
  { who: 'LEN',  text: 'I hear a loop. Loops can be broken.' },
  { who: 'MIKU', text: 'Bold words. My microphone turns hearts into candy.' },
  { who: 'LEN',  text: 'Then I will shatter the candy, note by note.' },
  { who: 'MIKU', text: 'Such a serious face. Let me show you six little tricks.' },
  { who: 'LEN',  text: 'Bring them on. I will take every one.' },
  { who: 'MIKU', text: 'One, two, three~ By six you will be mine, Len.' },
  { who: 'LEN',  text: 'We will see. Curtain up, Mesmerizer.' },
];

function startDialogue() {
  state = 'dialogue';
  bullets = []; beams = []; shots = []; entities = []; fx = [];
  dialogueState = { active: true, lineIndex: 0, timer: 0, lines: DIALOGUE };
  advancePressed = false;
  sfxDialogue();
}

function updateDialogue() {
  if (!dialogueState.active) return;
  dialogueState.timer++;
  const enough = dialogueState.timer > 138 || advancePressed;
  advancePressed = false;
  if (!enough) return;
  dialogueState.lineIndex++;
  dialogueState.timer = 0;
  sfxTalk();
  if (dialogueState.lineIndex >= dialogueState.lines.length) {
    dialogueState.active = false;
    startBoss();
  }
}
