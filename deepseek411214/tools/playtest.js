// Real-browser playtest: presses real keys through the DevTools protocol and
// checks that the live requestAnimationFrame loop plays the game (movement,
// shooting, score, bullets, no exceptions).
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const PORT = 9533 + (process.pid % 300);
const PROFILE = '/tmp/dmb_play_' + process.pid;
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
  const evalJS = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) console.log('EVAL ERR', JSON.stringify(r.result.exceptionDetails).slice(0, 500)); return r.result && r.result.result ? r.result.result.value : undefined; };
  const key = async (type, k, code, vk) => send('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk });
  const tap = async (k, code, vk) => { await key('keyDown', k, code, vk); await key('keyUp', k, code, vk); };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'index.html') });
  await sleep(900);
  console.log('title state:', await evalJS('window.__DMB.gameState'));
  await tap('z', 'KeyZ', 90);                      // start the stage
  await sleep(400);
  console.log('after Z:', await evalJS('window.__DMB.gameState + " t=" + window.__DMB.stageTime'));
  await key('keyDown', 'z', 'KeyZ', 90);           // hold shoot
  const x0 = await evalJS('window.__DMB.player.x');
  await key('keyDown', 'ArrowLeft', 'ArrowLeft', 37);
  await sleep(450);
  await key('keyUp', 'ArrowLeft', 'ArrowLeft', 37);
  const x1 = await evalJS('window.__DMB.player.x');
  await key('keyDown', 'ArrowRight', 'ArrowRight', 39);
  await sleep(300);
  await key('keyUp', 'ArrowRight', 'ArrowRight', 39);
  // dodge around for a few seconds while shooting
  for (let i = 0; i < 14; i++) {
    await tap(i % 2 ? 'ArrowLeft' : 'ArrowRight', i % 2 ? 'ArrowLeft' : 'ArrowRight', i % 2 ? 37 : 39);
    await sleep(300);
  }
  await key('keyUp', 'z', 'KeyZ', 90);
  const st = await evalJS('JSON.stringify({state:window.__DMB.gameState, t:window.__DMB.stageTime, wave:window.__DMB.waveIndex, lives:window.__DMB.player.lives, bombs:window.__DMB.player.bombs, score:window.__DMB.player.score, graze:window.__DMB.player.graze, bullets:window.__DMB.bulletCount, enemies:window.__DMB.entities.length, shots:window.__DMB.shots.filter(function(s){return s.on;}).length})');
  console.log('after ~5s live play:', st);
  console.log('player moved:', x0, '->', x1, x1 < x0 ? '(left ok)' : '(DID NOT MOVE)');
  // test pause with P and resume
  await tap('p', 'KeyP', 80); await sleep(250);
  const tA = await evalJS('window.__DMB.stageTime'); await sleep(400);
  const tB = await evalJS('window.__DMB.stageTime');
  console.log('paused clock frozen:', tA === tB, tA, tB);
  await tap('p', 'KeyP', 80); await sleep(300);
  const tC = await evalJS('window.__DMB.stageTime');
  console.log('resumed:', tC > tB, tB, '->', tC);
  const errs = events.filter(e => e.method === 'Runtime.exceptionThrown');
  const cerr = events.filter(e => e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error');
  console.log('exceptions:', errs.length, 'console errors:', cerr.length);
  ws.close(); chrome.kill('SIGKILL');
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
})().catch(e => { console.error(e); process.exit(1); });
