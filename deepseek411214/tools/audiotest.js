// Runs the real page in headless Chromium with audio ENABLED and verifies the
// Web Audio graph, track playback and absence of runtime exceptions.
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 9433 + (process.pid % 300);
const PROFILE = '/tmp/dmb_audio_' + process.pid;
const getJSON = url => new Promise((res, rej) => http.get(url, r => { let d = ''; r.on('data', c => d += c); r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } }); }).on('error', rej));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('chromium', ['--headless=new', '--no-sandbox', '--disable-gpu', '--user-data-dir=' + PROFILE,
    '--remote-debugging-port=' + PORT, '--window-size=520,720', '--autoplay-policy=no-user-gesture-required', 'about:blank'],
    { stdio: ['ignore', 'ignore', 'pipe'] });
  let targets = null;
  for (let i = 0; i < 100; i++) { try { targets = await getJSON('http://127.0.0.1:' + PORT + '/json/list'); if (targets && targets.length) break; } catch (e) {} await sleep(100); }
  const page = targets.find(t => t.type === 'page') || targets[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0; const pending = {}; const events = [];
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id]; } else if (m.method) events.push(m); };
  const send = (method, params) => new Promise(res => { const mid = ++id; pending[mid] = res; ws.send(JSON.stringify({ id: mid, method, params: params || {} })); });
  const evalJS = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) console.log('EVAL ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result && r.result.result ? r.result.result.value : undefined; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'index.html') });
  await sleep(800);
  const log = [];
  log.push(['before key', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  // real key press via DevTools input to satisfy autoplay policies
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'z', code: 'KeyZ', windowsVirtualKeyCode: 90 });
  await sleep(1500);
  log.push(['after Z (game start)', await evalJS('JSON.stringify(window.__DMB.audio) + " state=" + window.__DMB.gameState + " t=" + window.__DMB.stageTime')]);
  await sleep(2500);
  log.push(['playing stage 2.5s', await evalJS('JSON.stringify(window.__DMB.audio) + " t=" + window.__DMB.stageTime')]);
  // pause suspends audio, unpause resumes
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'p', code: 'KeyP', windowsVirtualKeyCode: 80 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'p', code: 'KeyP', windowsVirtualKeyCode: 80 });
  await sleep(400);
  log.push(['after P (pause)', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'p', code: 'KeyP', windowsVirtualKeyCode: 80 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'p', code: 'KeyP', windowsVirtualKeyCode: 80 });
  await sleep(400);
  log.push(['after P (resume)', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  // jump into the boss to force a track switch
  await evalJS('window.__DMB.god(true); window.__DMB.jumpBoss(1, 200); 1');
  await sleep(1800);
  log.push(['boss track', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  await evalJS('window.__DMB.god(true); window.__DMB.jumpBoss(5, 200); 1');
  await sleep(1800);
  log.push(['final track', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  log.push(['sfx all', await evalJS('window.__DMB.sfxTest()')]);
  await evalJS('window.__DMB.enterClear(); 1');
  await sleep(1200);
  log.push(['clear jingle', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  await evalJS('window.__DMB.enterOver(); 1');
  await sleep(1000);
  log.push(['over jingle', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'm', code: 'KeyM', windowsVirtualKeyCode: 77 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'm', code: 'KeyM', windowsVirtualKeyCode: 77 });
  await sleep(200);
  log.push(['after M (mute)', await evalJS('JSON.stringify(window.__DMB.audio)')]);
  for (const [k, v] of log) console.log(k.padEnd(22), v);
  const errs = events.filter(e => e.method === 'Runtime.exceptionThrown');
  console.log('exceptions:', errs.length, errs.length ? JSON.stringify(errs.slice(0, 2)).slice(0, 600) : '');
  const cerr = events.filter(e => e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error');
  console.log('console errors:', cerr.length, cerr.length ? JSON.stringify(cerr.slice(0, 2)).slice(0, 400) : '');
  ws.close(); chrome.kill('SIGKILL');
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
})().catch(e => { console.error(e); process.exit(1); });
