// ============================================================================
//  PROCEDURAL AUDIO - Web Audio API, no files, no network
// ============================================================================

let master = null, muted = false, musicTimer = null, musicBeat = 0;

function tone(freq, dur, type, vol, when, dest) {
  if (!audioCtx || muted) return;
  const t = when || audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type || 'triangle';
  o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol), t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest || master);
  o.start(t); o.stop(t + dur + 0.03);
  o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (e) {} };
}

function noiseBurst(dur, vol, when, hp) {
  if (!audioCtx || muted) return;
  const t = when || audioCtx.currentTime;
  const n = Math.floor(audioCtx.sampleRate * dur);
  const buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
  const data = buf.getChannelData(0);
  // deterministic noise from the gameplay PRNG-free LCG local to audio
  let s = 12345;
  for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) | 0; data[i] = ((s >>> 16) / 32768 - 1); }
  const src = audioCtx.createBufferSource(); src.buffer = buf;
  const f = audioCtx.createBiquadFilter(); f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp ? 4200 : 900;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t); src.stop(t + dur + 0.02);
}

function initMusic() {
  if (!audioCtx || master) return;
  master = audioCtx.createGain();
  master.gain.value = 0.32;
  master.connect(audioCtx.destination);
  musicBeat = 0;
  musicTimer = setInterval(musicTick, 125);
}

const BASS = [110, 110, 130.81, 98, 110, 116.54, 130.81, 98];
const ARP  = [440, 523.25, 659.25, 880, 659.25, 523.25, 587.33, 783.99];

function musicTick() {
  if (!audioCtx || !master || muted || audioCtx.state !== 'running') return;
  const t = audioCtx.currentTime + 0.03;
  const bossMode = state === 'boss';
  const s = musicBeat % 16;
  // bass line
  if (s % 2 === 0) tone(BASS[(s/2) % BASS.length], 0.20, 'sawtooth', 0.16, t);
  // arpeggio
  if (s % 2 === 1 || bossMode) {
    const n = ARP[musicBeat % ARP.length];
    tone(n, bossMode ? 0.11 : 0.15, 'square', bossMode ? 0.045 : 0.038, t);
  }
  // drums
  if (s % 4 === 0) { tone(58, 0.10, 'sine', 0.30, t); }
  if (bossMode ? s % 2 === 0 : s % 4 === 2) noiseBurst(0.05, 0.055, t, true);
  // boss lead accent
  if (bossMode && s % 8 === 0) tone(ARP[(musicBeat/8|0) % ARP.length] / 2, 0.4, 'triangle', 0.05, t);
  musicBeat++;
}

function sfxShoot() { tone(1250, 0.035, 'square', 0.018); }
function sfxPop() { tone(660, 0.09, 'triangle', 0.055); noiseBurst(0.06, 0.035, null, true); }
function sfxWave() { tone(392, 0.16, 'triangle', 0.08); tone(587.33, 0.20, 'triangle', 0.06); }
function sfxCard() { tone(523.25, 0.32, 'sine', 0.10); tone(659.25, 0.34, 'sine', 0.08); tone(987.77, 0.38, 'sine', 0.06); }
function sfxTalk() { tone(880, 0.045, 'square', 0.025); }
function sfxDialogue() { tone(330, 0.18, 'sine', 0.05); tone(494, 0.22, 'sine', 0.04); }
function sfxGraze() { tone(1760, 0.03, 'sine', 0.018); }
function sfxDeath() { noiseBurst(0.42, 0.20, null, false); tone(180, 0.4, 'sawtooth', 0.14); }
function sfxBomb() { noiseBurst(0.5, 0.16, null, false); tone(120, 0.5, 'sawtooth', 0.18); tone(880, 0.3, 'triangle', 0.08); }
function sfxClear() { const t = audioCtx ? audioCtx.currentTime : 0; [523.25,659.25,783.99,1046.5].forEach((f,i) => tone(f, 0.6, 'triangle', 0.09, t + i*0.14)); }

function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.32;
}
