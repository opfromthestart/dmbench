// ===========================================================================
//  AUDIO  --  procedural Web Audio music + SFX
//  Every track is a 16th-note step sequencer written in note names:
//    lead  : hand-written melody, 16 tokens per bar
//    bass  : generated from the bar's chord (root / fifth / octave bounce)
//    arp   : generated chord-tone 16ths (music box)
//    pad   : generated held triad
//    drum  : generated kick / snare / hat pattern
//  Instruments: pulse lead through a lowpass, triangle bass, sine "music box"
//  bells (the doll-house theme), noise percussion.  A short delay gives the
//  whole thing the air of a music box in a big wooden shell.
//  No browser randomness: percussion noise is filled from dhash().
// ===========================================================================
const NOTE_BASE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
function noteFreq(name) {
  const m = /^([a-g])([#b]?)(\d)$/.exec(name);
  if (!m) return 0;
  let midi = 12 * (parseInt(m[3], 10) + 1) + NOTE_BASE[m[1]];
  if (m[2] === '#') midi++;
  else if (m[2] === 'b') midi--;
  return 440 * Math.pow(2, (midi - 69) / 12);
}
const CHORDS = {
  Em: { r: 'e', t: 'g', f: 'b' }, C: { r: 'c', t: 'e', f: 'g' }, G: { r: 'g', t: 'b', f: 'd' },
  D: { r: 'd', t: 'f#', f: 'a' }, Am: { r: 'a', t: 'c', f: 'e' }, F: { r: 'f', t: 'a', f: 'c' },
  Bm: { r: 'b', t: 'd', f: 'f#' }, A: { r: 'a', t: 'c#', f: 'e' }, E: { r: 'e', t: 'g#', f: 'b' },
};

// ---- melody: 16 tokens per bar, '-' holds, '.' rests ----------------------
function parseBars(bars, chan) {
  const out = [];
  let step = 0;
  for (let bi = 0; bi < bars.length; bi++) {
    const toks = bars[bi].trim().split(/\s+/);
    if (toks.length !== 16) throw new Error('music: bar ' + bi + ' of ' + chan + ' has ' + toks.length + ' steps (need 16)');
    for (let t = 0; t < 16; t++) {
      const tok = toks[t];
      if (tok === '-' || tok === '.') continue;
      const f = noteFreq(tok);
      if (!f) throw new Error('music: bad note "' + tok + '" in ' + chan + ' bar ' + bi);
      // length: count following '-' tokens
      let len = 1;
      while (t + len < 16 && toks[t + len] === '-') len++;
      out.push({ step: step + t, freq: f, dur: len });
    }
    step += 16;
  }
  return out;
}
function genBass(chords, oct) {
  const out = [];
  for (let b = 0; b < chords.length; b++) {
    const c = CHORDS[chords[b]];
    const r = noteFreq(c.r + oct), f = noteFreq(c.f + oct), o = noteFreq(c.r + (oct + 1));
    const pat = [[0, r], [2, r], [4, f], [6, r], [8, o], [10, r], [12, f], [14, f]];
    for (let i = 0; i < pat.length; i++) out.push({ step: b * 16 + pat[i][0], freq: pat[i][1], dur: 2 });
  }
  return out;
}
// the music-box arpeggio walks the chord tones, but turns the order around
// every bar so it never sounds like a stuck loop
const ARP_SHAPES = [
  [0, 1, 2, 1], [0, 2, 1, 3], [2, 1, 0, 1], [0, 1, 3, 2],
  [1, 2, 3, 2], [0, 3, 2, 1],
];
function genArp(chords, from, to, every) {
  const out = [];
  for (let b = 0; b < chords.length; b++) {
    const c = CHORDS[chords[b]];
    const nt = [
      noteFreq(c.r + '4'), noteFreq(c.t + '4'), noteFreq(c.f + '4'),
      noteFreq(c.r + '5'),           // the octave up, used as a sparkle
    ];
    const shape = ARP_SHAPES[b % ARP_SHAPES.length];
    let k = 0;
    for (let s = from; s < to; s += every, k++) {
      out.push({ step: b * 16 + s, freq: nt[shape[k % 4]], dur: every });
    }
  }
  return out;
}
function genPad(chords) {
  const out = [];
  for (let b = 0; b < chords.length; b++) {
    const c = CHORDS[chords[b]];
    for (const s of [0, 8]) {
      out.push({ step: b * 16 + s, freq: noteFreq(c.r + '3'), dur: 8, pad: true });
      out.push({ step: b * 16 + s, freq: noteFreq(c.t + '3'), dur: 8, pad: true });
      out.push({ step: b * 16 + s, freq: noteFreq(c.f + '3'), dur: 8, pad: true });
    }
  }
  return out;
}
function genDrums(bars, hatEvery, kickEvery) {
  const out = [];
  for (let b = 0; b < bars; b++) {
    for (let s = 0; s < 16; s += hatEvery) out.push({ step: b * 16 + s, drum: 'h', vel: (s % 4 === 0) ? 1 : 0.55 });
    for (let s = 0; s < 16; s += kickEvery) out.push({ step: b * 16 + s, drum: 'k', vel: 1 });
    out.push({ step: b * 16 + 4, drum: 's', vel: 0.9 });
    out.push({ step: b * 16 + 12, drum: 's', vel: 0.9 });
    if (b % 2 === 1) out.push({ step: b * 16 + 14, drum: 'k', vel: 0.7 });
    // a small snare/hat fill closes every fourth bar
    if (b % 4 === 3) {
      for (let s = 13; s < 16; s++) out.push({ step: b * 16 + s, drum: 's', vel: 0.35 + (s - 13) * 0.18 });
      out.push({ step: b * 16 + 15, drum: 'h', vel: 0.9 });
    }
  }
  return out;
}

// ---- the music ------------------------------------------------------------
const MEL = {
  stageA: [
    'e5 - - b4 - e5 - g5 - f#5 - e5 - b4 - -',
    'e5 - - b4 - e5 - g5 - a5 - g5 - e5 - -',
    'c5 - - g4 - c5 - e5 - d5 - c5 - g4 - -',
    'c5 - - g4 - c5 - e5 - g5 - e5 - d5 - -',
    'd5 - - a4 - d5 - f#5 - e5 - d5 - a4 - -',
    'd5 - - a4 - d5 - f#5 - a5 - f#5 - d5 - -',
    'b4 - - - d5 - - e5 - - f#5 - - - a5 -',
    'g5 - f#5 - e5 - d5 - e5 - - - . . . .',
  ],
  stageB: [
    'g5 - - e5 - - c5 - - - g4 - - - . .',
    'g5 - - e5 - - d5 - - - c5 - - - . .',
    'b4 - - d5 - - g5 - - - f#5 - - - . .',
    'e5 - - d5 - - b4 - - - g4 - - - . .',
    'a4 - - c5 - - e5 - - - d5 - - - . .',
    'e5 - - c5 - - a4 - - - e5 - - - . .',
    'b4 - - e5 - - g5 - - - f#5 - - - e5 -',
    'd5 - e5 - f#5 - g5 - - - - - . . . .',
  ],
  stageA2: [
    'e5 - - b4 - e5 - g5 - f#5 - e5 - b4 - -',
    'e5 - - b4 - e5 - b5 - a5 - g5 - e5 - -',
    'c5 - - g4 - c5 - e5 - g5 - e5 - c5 - -',
    'c5 - - g4 - c5 - g5 - a5 - g5 - e5 - -',
    'd5 - - a4 - d5 - f#5 - a5 - f#5 - d5 - -',
    'd5 - - a4 - d5 - a5 - b5 - a5 - f#5 - -',
    'b4 - - e5 - g5 - b5 - e6 - b5 - g5 - -',
    'e5 - d5 - c5 - b4 - e5 - - - . . . .',
  ],
  bossA: [
    'e5 e5 - b4 - e5 e5 - g5 - f#5 e5 - b4 - -',
    'g4 - - d5 - g5 - - f#5 - e5 - d5 - - -',
    'd5 d5 - a4 - d5 d5 - f#5 - e5 d5 - a4 - -',
    'c5 - - g4 - c5 - e5 - g5 - e5 - c5 - -',
    'e5 e5 - b4 - e5 e5 - g5 - a5 g5 - e5 - -',
    'g4 - - d5 - g5 - - a5 - g5 - d5 - - -',
    'a4 - - e5 - a5 - - g5 - e5 - c5 - - -',
    'd5 - e5 - f#5 - a5 - - - - - . . . .',
  ],
  bossA2: [
    'e5 e5 - b4 - e5 e5 - g5 - a5 g5 - e5 - -',
    'g4 - - d5 - g5 - - b5 - a5 - g5 - - -',
    'd5 d5 - a4 - d5 d5 - a5 - f#5 d5 - a4 - -',
    'c5 - - g4 - c5 - g5 - e5 - c5 - g4 - -',
    'e5 e5 - b4 - e5 e5 - b5 - a5 g5 - e5 - -',
    'g4 - - d5 - g5 - - a5 - b5 - g5 - - -',
    'a4 - - e5 - a5 - - c6 - a5 - e5 - - -',
    'd5 - f#5 - a5 - d6 - - - . . . . . .',
  ],
  finalA: [
    'e5 b4 e5 g5 b5 g5 e5 b4 e5 b4 e5 g5 a5 g5 f#5 e5',
    'g4 d5 g5 b5 g5 d5 g4 d5 g4 d5 g5 b5 a5 g5 d5 g4',
    'd5 a4 d5 f#5 a5 f#5 d5 a4 d5 a4 d5 f#5 e5 d5 a4 c5',
    'c5 g4 c5 e5 g5 e5 c5 g4 c5 g4 c5 e5 d5 c5 g4 e5',
    'e5 b4 e5 g5 b5 g5 e5 b4 e5 b4 e5 g5 a5 b5 a5 g5',
    'g4 d5 g5 b5 a5 g5 d5 g4 g4 d5 g5 b5 d6 b5 g5 d5',
    'a4 e5 a5 c6 a5 e5 a4 e5 a4 e5 a5 c6 b5 a5 e5 c5',
    'd5 f#5 a5 d6 a5 f#5 d5 a4 d5 f#5 a5 d6 . . . .',
  ],
  finalB: [
    'b5 a5 g5 f#5 e5 f#5 g5 b5 e6 d6 b5 g5 a5 b5 g5 e5',
    'd5 g5 b5 d6 b5 g5 d5 g5 b5 d6 b5 g5 a5 g5 d5 b4',
    'c5 e5 g5 c6 e6 c6 g5 e5 c5 e5 g5 c6 b5 a5 g5 e5',
    'e5 b4 e5 g5 b5 g5 e5 b4 g5 a5 b5 d6 e6 d6 b5 a5',
    'g5 d5 g5 b5 d6 b5 g5 d5 g5 b5 d6 e6 f#6 e6 d6 b5',
    'a5 e5 a5 c6 e6 c6 a5 e5 a5 c6 e6 c6 b5 a5 g5 e5',
    'd5 f#5 a5 d6 f#6 d6 a5 f#5 d5 f#5 a5 d6 e6 d6 a5 f#5',
    'e5 g5 b5 e6 b5 g5 e5 g5 b5 e6 . . . . . .',
  ],
  dialogueA: [
    'b4 - - - - - g4 - - - - - e4 - - -',
    'e4 - - - - - - - g4 - - - - - - -',
    'g4 - - - - - e4 - - - - - c4 - - -',
    'd4 - - - - - - - - - . . . . . .',
    'b4 - - - - - g4 - - - - - e4 - - -',
    'e4 - - - - - - - a4 - - - - - - -',
    'a4 - - - - - g4 - - - - - e4 - - -',
    'd4 - - - - - - - - - - - . . . .',
  ],
  clearA: [
    'c5 - e5 - g5 - c6 - - - g5 - e5 - - -',
    'b4 - d5 - g5 - b5 - - - g5 - d5 - - -',
    'a4 - c5 - e5 - a5 - - - e5 - c5 - - -',
    'f4 - a4 - c5 - f5 - a5 - - - - - . .',
  ],
  overA: [
    'a5 - - g5 - - f5 - - e5 - - d5 - - -',
    'c5 - - b4 - - a4 - - - . . . . . .',
    'a4 - - c5 - - e5 - - d5 - - c5 - - -',
    'b4 - - a4 - - g4 - - - . . . . . .',
  ],
};
const MUSIC_SRC = {
  title: {
    bpm: 84, arp: { every: 4, vol: 0.5 }, drums: 0, bassVol: 0.5, padVol: 1,
    blocks: [{ mel: 'dialogueA', prog: ['Em', 'C', 'G', 'D', 'Em', 'C', 'Am', 'D'] }],
  },
  dialogue: {
    bpm: 84, arp: { every: 4, vol: 0.62 }, drums: 0, bassVol: 0.55, padVol: 1,
    blocks: [{ mel: 'dialogueA', prog: ['Em', 'Em', 'C', 'C', 'G', 'G', 'Am', 'D'] }],
  },
  stage: {
    bpm: 140, arp: { every: 4, vol: 0.5 }, drums: 1, bassVol: 1, padVol: 0.7,
    blocks: [
      { mel: 'stageA', prog: ['Em', 'Em', 'C', 'C', 'G', 'G', 'D', 'D'] },
      { mel: 'stageB', prog: ['C', 'C', 'G', 'G', 'Am', 'Am', 'Em', 'Em'] },
      { mel: 'stageA2', prog: ['Em', 'Em', 'C', 'C', 'G', 'G', 'D', 'D'] },
    ],
  },
  boss: {
    bpm: 158, arp: { every: 2, vol: 0.55 }, drums: 1, bassVol: 1, padVol: 0.6,
    blocks: [
      { mel: 'bossA', prog: ['Em', 'G', 'D', 'C', 'Em', 'G', 'Am', 'D'] },
      { mel: 'bossA2', prog: ['Em', 'G', 'D', 'C', 'Em', 'G', 'Am', 'D'] },
    ],
  },
  final: {
    bpm: 172, arp: { every: 2, vol: 0.6 }, drums: 2, bassVol: 1.05, padVol: 0.7,
    blocks: [
      { mel: 'finalA', prog: ['Em', 'G', 'D', 'C', 'Em', 'G', 'Am', 'D'] },
      { mel: 'finalB', prog: ['Em', 'G', 'C', 'Am', 'G', 'Am', 'D', 'Em'] },
    ],
  },
  clear: {
    bpm: 120, arp: { every: 4, vol: 0.5 }, drums: 1, bassVol: 0.9, padVol: 0.9,
    blocks: [{ mel: 'clearA', prog: ['C', 'G', 'Am', 'F'] }],
  },
  over: {
    bpm: 96, arp: { every: 4, vol: 0.45 }, drums: 0, bassVol: 0.8, padVol: 1,
    blocks: [{ mel: 'overA', prog: ['Am', 'Am', 'F', 'Em'] }],
  },
};

// ---- compile a track into per-step event tables ---------------------------
function compileTrack(name) {
  const src = MUSIC_SRC[name];
  const blocks = src.blocks || [{ mel: null, prog: src.prog }];
  const chords = [];
  const lead = [];
  for (const b of blocks) {
    for (const c of b.prog) chords.push(c);
    if (b.mel) lead.push(...parseBars(MEL[b.mel], name + ':' + b.mel));
  }
  const bars = chords.length;
  const steps = bars * 16;
  const at = (arr) => {
    const t = new Array(steps).fill(null);
    const multi = [];
    for (const e of arr) {
      if (e.step >= steps) continue;
      if (t[e.step] === null) t[e.step] = e; else multi.push(e);
    }
    return { single: t, extra: multi };
  };
  const arpFrom = src.arp ? src.arp.every : 4;
  return {
    name, bpm: src.bpm, steps,
    lead: at(lead),
    bass: at(genBass(chords, '2')),
    arp: at(genArp(chords, 0, 16, arpFrom)),
    pad: at(genPad(chords)),
    drums: at(src.drums ? genDrums(bars, src.drums === 2 ? 1 : 2, 8) : []),
    vol: src,
  };
}

// ---- the engine ----------------------------------------------------------
const AUDIO = {
  ctx: null, master: null, delay: null, noise: null,
  ready: false, muted: false, want: 'none', playing: 'none',
  track: null, step: 0, nextTime: 0, timer: null, startedAt: 0, susp: false,
  errors: [],
};

function audioInit() {
  if (AUDIO.ready) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    const c = new AC();
    AUDIO.ctx = c;
    const master = c.createGain();
    master.gain.value = 0.62;
    // a gentle master lowpass takes the buzz off the pulse lead and the hats
    const tone = c.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = 5200;
    tone.Q.value = 0.6;
    tone.connect(c.destination);
    master.connect(tone);
    AUDIO.master = master;
    // a short feedback delay = "music box in a big wooden shell"
    const d = c.createDelay(0.6);
    d.delayTime.value = 0.27;
    const fb = c.createGain(); fb.gain.value = 0.3;
    const wet = c.createGain(); wet.gain.value = 0.22;
    d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(master);
    AUDIO.delay = d;
    // deterministic percussion noise
    const n = c.createBuffer(1, 44100, 44100);
    const nd = n.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = dhash(i * 2654435761) * 2 - 1;
    AUDIO.noise = n;
    AUDIO.ready = true;
    AUDIO.nextTime = c.currentTime + 0.08;
    AUDIO.timer = setInterval(audioPump, 25);
    audioSetTrack(AUDIO.want);
  } catch (e) { AUDIO.errors.push(String(e)); }
}

function audioSetTrack(name) {
  AUDIO.want = name;
  if (!AUDIO.ready) return;
  if (AUDIO.playing === name) return;
  AUDIO.playing = name;
  AUDIO.step = 0;
  AUDIO.track = null;
  if (name === 'none') return;
  try { AUDIO.track = compileTrack(name); }
  catch (e) { AUDIO.errors.push(String(e)); AUDIO.track = null; return; }
  AUDIO.nextTime = Math.max(AUDIO.nextTime, AUDIO.ctx.currentTime + 0.06);
}

function audioVoice(wave, freq, when, dur, vol, dest, detune) {
  const c = AUDIO.ctx;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = wave;
  o.frequency.value = freq;
  if (detune) o.detune.value = detune;
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.012);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.35), when + Math.min(dur, 0.09));
  g.gain.setValueAtTime(Math.max(0.0002, vol * 0.35), when + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  o.connect(g); g.connect(dest || AUDIO.master);
  o.start(when); o.stop(when + dur + 0.02);
  return g;
}
// music-box voice: sine + inharmonic partial with a fast decay
function audioBell(freq, when, dur, vol, dest) {
  const c = AUDIO.ctx;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.linearRampToValueAtTime(vol, when + 0.006);
  g.gain.exponentialRampToValueAtTime(vol * 0.25, when + 0.09);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  g.connect(dest || AUDIO.master);
  for (const [mul, v] of [[1, 1], [2.01, 0.28], [3.02, 0.12]]) {
    const o = c.createOscillator();
    const pg = c.createGain();
    o.type = 'sine'; o.frequency.value = freq * mul; pg.gain.value = v;
    o.connect(pg); pg.connect(g);
    o.start(when); o.stop(when + dur + 0.02);
  }
}
function audioPerc(kind, when, vel) {
  const c = AUDIO.ctx;
  const g = c.createGain();
  g.connect(AUDIO.master);
  if (kind === 'k') {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, when);
    o.frequency.exponentialRampToValueAtTime(48, when + 0.11);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(0.34 * vel, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.17);
    o.connect(g); o.start(when); o.stop(when + 0.2);
  } else {
    const src = c.createBufferSource();
    src.buffer = AUDIO.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    const gg = c.createGain();
    if (kind === 's') {
      f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.9;
      gg.gain.setValueAtTime(0.0001, when);
      gg.gain.linearRampToValueAtTime(0.16 * vel, when + 0.004);
      gg.gain.exponentialRampToValueAtTime(0.0001, when + 0.14);
    } else {
      f.type = 'highpass'; f.frequency.value = 6800;
      gg.gain.setValueAtTime(0.0001, when);
      gg.gain.linearRampToValueAtTime(0.055 * vel, when + 0.003);
      gg.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
    }
    src.connect(f); f.connect(gg); gg.connect(g);
    src.start(when); src.stop(when + 0.2);
  }
}

function audioPump() {
  if (!AUDIO.ready || !AUDIO.track) return;
  const c = AUDIO.ctx;
  if (c.state !== 'running') return;
  const tr = AUDIO.track;
  const stepDur = 60 / tr.bpm / 4;
  let guard = 0;
  while (AUDIO.nextTime < c.currentTime + 0.18 && guard++ < 48) {
    const st = AUDIO.step, when = AUDIO.nextTime;
    const L = tr.lead.single[st];
    if (L) audioVoice('square', L.freq, when, L.dur * stepDur * 0.92, 0.10, AUDIO.delay);
    const B = tr.bass.single[st];
    if (B) audioVoice('triangle', B.freq, when, B.dur * stepDur * 0.9, 0.2 * tr.vol.bassVol, null);
    const A = tr.arp.single[st];
    if (A) audioBell(A.freq, when, A.dur * stepDur * 1.7, 0.075 * tr.vol.arp.vol, AUDIO.delay);
    const P = tr.pad.single[st];
    if (P) audioVoice('sine', P.freq, when, 8 * stepDur * 1.05, 0.045 * tr.vol.padVol, null);
    const D = tr.drums.single[st];
    if (D) audioPerc(D.drum, when, D.vel);
    // extra simultaneous events (bass/arp/pad can share a step)
    for (const e of [tr.bass.extra, tr.arp.extra, tr.pad.extra, tr.drums.extra]) {
      for (let i = 0; i < e.length; i++) {
        if (e[i].step !== st) continue;
        if (e[i].drum) audioPerc(e[i].drum, when, e[i].vel);
        else if (e[i].freq) audioBell(e[i].freq, when, e[i].dur * stepDur * 1.4, 0.05, AUDIO.delay);
      }
    }
    AUDIO.nextTime = when + stepDur;
    AUDIO.step = (st + 1) % tr.steps;
  }
}

// ---- sound effects -------------------------------------------------------
const SFX_LAST = {};
const SFX_MIN_GAP = { shoot: 9, hit: 6, graze: 4 };

function sfx(name, opt) {
  const c = AUDIO.ctx;
  if (!c || !AUDIO.ready || AUDIO.muted || c.state !== 'running') return;
  const now = c.currentTime;
  const gap = (SFX_MIN_GAP[name] || 2) / 60;
  if (SFX_LAST[name] !== undefined && now - SFX_LAST[name] < gap) return;
  SFX_LAST[name] = now;
  const dest = AUDIO.master;
  try {
    switch (name) {
      case 'shoot': audioVoice('square', 1500, now, 0.035, 0.014, dest); break;
      case 'hit': audioPerc('h', now, 0.6); break;
      case 'graze': audioBell(2400 + ((opt && opt.k) || 0) * 140, now, 0.09, 0.05, AUDIO.delay); break;
      case 'kill': {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'square'; o.frequency.setValueAtTime(620, now);
        o.frequency.exponentialRampToValueAtTime(140, now + 0.18);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
        o.connect(g); g.connect(dest); o.start(now); o.stop(now + 0.22);
        audioPerc('s', now, 0.5);
        break;
      }
      case 'hurt': {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(900, now);
        o.frequency.exponentialRampToValueAtTime(90, now + 0.5);
        g.gain.setValueAtTime(0.22, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        o.connect(g); g.connect(dest); o.start(now); o.stop(now + 0.58);
        audioPerc('s', now, 1.4);
        break;
      }
      case 'spell': {   // spell card declaration: rising chime
        const notes = [880, 1108.7, 1318.5, 1760];
        for (let i = 0; i < notes.length; i++) audioBell(notes[i], now + i * 0.07, 0.5, 0.075, AUDIO.delay);
        break;
      }
      case 'phase': {   // sub-phase change: two-note blip
        audioBell(1174.7, now, 0.22, 0.07, AUDIO.delay);
        audioBell(1568, now + 0.09, 0.3, 0.06, AUDIO.delay);
        break;
      }
      case 'bossdown': {
        const notes = [1318.5, 1174.7, 987.8, 880, 740, 659.3];
        for (let i = 0; i < notes.length; i++) audioBell(notes[i], now + i * 0.09, 0.42, 0.07, AUDIO.delay);
        audioPerc('s', now, 1.2);
        break;
      }
      case 'clear': {
        const notes = [523.3, 659.3, 784, 1046.5, 1318.5];
        for (let i = 0; i < notes.length; i++) audioBell(notes[i], now + i * 0.11, 0.9, 0.08, AUDIO.delay);
        break;
      }
      case 'over': {
        const notes = [440, 392, 329.6, 293.7, 220];
        for (let i = 0; i < notes.length; i++) audioBell(notes[i], now + i * 0.16, 1.1, 0.08, AUDIO.delay);
        break;
      }
      case 'wave': audioBell(987.8, now, 0.2, 0.05, AUDIO.delay); audioBell(1318.5, now + 0.08, 0.24, 0.04, AUDIO.delay); break;
      case 'item': audioBell(1568, now, 0.12, 0.05, AUDIO.delay); break;
      default: break;
    }
  } catch (e) { AUDIO.errors.push(String(e)); }
}

function audioSetMuted(m) {
  AUDIO.muted = !!m;
  if (AUDIO.master) AUDIO.master.gain.value = AUDIO.muted ? 0 : 0.62;
}
function audioSuspend(s) {
  AUDIO.susp = !!s;
  if (!AUDIO.ready) return;
  try { if (s && AUDIO.ctx.state === 'running') AUDIO.ctx.suspend(); else if (!s && AUDIO.ctx.state === 'suspended') AUDIO.ctx.resume(); }
  catch (e) { AUDIO.errors.push(String(e)); }
}
