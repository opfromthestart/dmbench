// Drives a real headless Firefox over WebDriver BiDi (no dependencies) and opens index.html straight from disk.
//   node browser.js shots <outdir> section:tick [section:tick ...]   play each section with the bot, save a screenshot at that tick
//   node browser.js play <outdir>                                    whole game through the real requestAnimationFrame loop with real key events
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const { inside } = require('./sim.js');
const PORT = 9333 + (process.pid % 500), page = 'file://' + path.join(__dirname, '..', 'index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function open(size = [480, 640]) {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'ffprof-'));
  fs.writeFileSync(path.join(prof, 'user.js'), 'user_pref("media.autoplay.default",0);user_pref("media.autoplay.blocking_policy",0);user_pref("remote.active-protocols",1);user_pref("browser.shell.checkDefaultBrowser",false);user_pref("datareporting.policy.dataSubmissionEnabled",false);');
  const ff = spawn('firefox', ['--headless', '--no-remote', '--profile', prof, '--remote-debugging-port', String(PORT), '--width', String(size[0]), '--height', String(size[1] + 90), 'about:blank'], { stdio: 'ignore' });
  let ws; for (let i = 0; i < 80 && !ws; i++) { await sleep(250); try { ws = await new Promise((ok, no) => { const w = new WebSocket(`ws://127.0.0.1:${PORT}/session`); w.onopen = () => ok(w); w.onerror = no; }); } catch { ws = null; } }
  if (!ws) throw new Error('no firefox');
  let id = 0; const wait = {}, logs = [];
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && wait[d.id]) { wait[d.id](d); delete wait[d.id]; } else if (d.method === 'log.entryAdded') logs.push(d.params.level + ': ' + d.params.text); };
  const send = (method, params = {}) => new Promise((ok, no) => { const n = ++id; wait[n] = d => d.type === 'error' ? no(new Error(d.error + ' ' + d.message)) : ok(d.result); ws.send(JSON.stringify({ id: n, method, params })); });
  await send('session.new', { capabilities: {} });
  await send('session.subscribe', { events: ['log.entryAdded'] });
  const c = (await send('browsingContext.getTree')).contexts[0].context;
  await send('browsingContext.setViewport', { context: c, viewport: { width: size[0], height: size[1] } });
  await send('browsingContext.navigate', { context: c, url: page, wait: 'complete' });
  const run = async expr => { const r = await send('script.evaluate', { expression: expr, target: { context: c }, awaitPromise: true, resultOwnership: 'none' }); if (r.type === 'exception') throw new Error(r.exceptionDetails.text); return r.result.value; };
  const shot = async file => { const r = await send('browsingContext.captureScreenshot', { context: c }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); };
  const key = (type, value) => send('input.performActions', { context: c, actions: [{ type: 'key', id: 'kb', actions: [{ type, value }] }] });
  return { run, shot, key, logs, send, close: async () => { ws.close(); ff.kill(); await sleep(400); fs.rmSync(prof, { recursive: true, force: true }); } };
}
module.exports = { open, sleep };
if (require.main === module) (async () => {
  const [mode, out, ...list] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await open();
  try {
    await b.run('new Promise(r => { const f = () => Object.values(IMG).every(i => i.complete && i.naturalWidth) ? r(1) : setTimeout(f, 50); f(); })');
    if (mode === 'shots') {
      await b.run('window.requestAnimationFrame = () => 0; 1'); await sleep(100);
      await b.run('window.BOT = (' + inside.toString() + ')(); 1');
      const by = {}; for (const s of list) { const [a, t] = s.split(':').map(Number); (by[a] = by[a] || []).push(t); }
      for (const s of Object.keys(by)) {
        await b.run(`startRun(${s}); player.lives = 9; 1`);
        for (const t of by[s].sort((x, y) => x - y)) {
          await b.run(`{ const T = () => section < 10 ? (W.t || 0) : (boss.ready ? boss.timer : -1); let g = 0; while (T() < ${t} && g++ < 4000 && section === ${s}) { BOT.drive('pro'); update(); if (g % 30 === 0) render(); } render(); } 1`);
          await b.shot(path.join(out, `s${String(s).padStart(2, '0')}_${String(t).padStart(4, '0')}.png`));
        }
      }
    }
    if (mode === 'play') { // nothing is stepped by hand here: real loop, real clock, real sound; a bot only holds the keys
      await b.run('window.BOT = (' + inside.toString() + ')(); window.S = { frames: 0, secs: [], sect: [] }; 1');
      await b.run(`{ const u = update; update = function () { if (scene === 'play' && !isPaused) { if (dialogueState.active) { if (dialogueState.timer > lineTicks(dialogueState.lines[dialogueState.lineIndex]) + 20) taps['z'] = true; } else BOT.drive('pro'); } u(); };
        const r = render; render = function () { const a = performance.now(); r(); S.frames++; S.ms = (S.ms || 0) + performance.now() - a; }; } 1`);
      await b.key('keyDown', 'z'); await b.key('keyUp', 'z'); await sleep(200); await b.key('keyDown', 'p'); await b.key('keyUp', 'p');
      const p0 = await b.run('currentTick'); await sleep(700); const p1 = await b.run('currentTick'); console.log('pause holds the clock:', p0 === p1, '| audio while paused:', await b.run('audioCtx && audioCtx.state')); await b.key('keyDown', 'p'); await b.key('keyUp', 'p');
      const t0 = Date.now(); let last = '', drift = 0, n = 0;
      await b.run(`{ const o = audioOut(), an = audioCtx.createAnalyser(); an.fftSize = 2048; o.comp.connect(an); const d = new Float32Array(2048); window.LV = { pk: 0, sum: 0, n: 0, over: 0 }; setInterval(() => { an.getFloatTimeDomainData(d); let p = 0, e = 0; for (const v of d) { p = Math.max(p, Math.abs(v)); e += v * v; } LV.pk = Math.max(LV.pk, p); if (p > 1) LV.over++; LV.sum += e / 2048; LV.n++; }, 60); } 1`);
      for (;;) {
        await sleep(2000);
        const q = JSON.parse(await b.run(`(() => { const nd = AUDIO.nodes, dur = nd ? nd.src[0].buffer.duration : 1; let d = 0; if (nd && AUDIO.cur !== 'calm') { d = (audioCtx.currentTime - nd.t + nd.pos) % dur - songTime(AUDIO.cur) % dur; if (Math.abs(d) > dur / 2) d = 0; } const o = { scene, section, tick: currentTick, name: dialogueState.active ? 'dialogue ' + (dialogueState.lineIndex + 1) : currentAttackName, song: AUDIO.cur, st: audioCtx.state, d, fps: S.frames / 2, ms: S.ms / S.frames, hits: BOT.log.hits.length }; S.frames = 0; S.ms = 0; return JSON.stringify(o); })()`));
        drift = Math.max(drift, Math.abs(q.d)); n++;
        if (q.name !== last) { console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + 's tick', String(q.tick).padStart(5), q.name.padEnd(44), 'song', q.song, q.st, 'drift', (q.d * 1000).toFixed(0) + 'ms', q.fps.toFixed(0) + 'fps', q.ms.toFixed(1) + 'ms/frame'); last = q.name; await b.shot(path.join(out, 'play_' + String(n).padStart(3, '0') + '.png')); }
        if (q.scene !== 'play' || Date.now() - t0 > 480000) { console.log('sound out: ' + await b.run('"peak " + LV.pk.toFixed(2) + ", average level " + (10 * Math.log10(LV.sum / LV.n)).toFixed(1) + " dBFS, clipped windows " + LV.over + " of " + LV.n')); console.log('end:', q.scene, 'ticks', q.tick, 'hits', q.hits, 'largest music drift', (drift * 1000).toFixed(0) + 'ms'); await sleep(1500); await b.shot(path.join(out, 'play_end.png')); break; }
      }
    }
  } finally { console.log('console:', b.logs.length ? b.logs.join('\n') : 'clean'); await b.close(); }
})().catch(e => { console.error('FAILED', e.message); process.exit(1); });
