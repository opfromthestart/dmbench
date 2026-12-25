// Headless-Chromium screenshot capture over the DevTools protocol.
// Usage: node tools/shots.js [name ...]   (captures every shot in SHOTS list)
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'shots');
const PORT = 9333 + (process.pid % 300);
const PROFILE = '/tmp/dmb_chrome_' + process.pid;

function getJSON(url) {
  return new Promise((res, rej) => {
    http.get(url, r => {
      let d = '';
      r.on('data', c => d += c);
      r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
    }).on('error', rej);
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const args = [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--user-data-dir=' + PROFILE, '--remote-debugging-port=' + PORT,
    '--window-size=520,720', '--force-device-scale-factor=1',
    '--autoplay-policy=no-user-gesture-required',
    'about:blank'
  ];
  const chrome = spawn('chromium', args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let cerr = '';
  chrome.stderr.on('data', d => { cerr += d; });
  let targets = null;
  for (let i = 0; i < 100; i++) {
    try {
      targets = await getJSON('http://127.0.0.1:' + PORT + '/json/list');
      if (targets && targets.length) break;
    } catch (e) {}
    await sleep(100);
  }
  if (!targets || !targets.length) { console.error('chromium did not start', cerr.slice(-500)); chrome.kill(); process.exit(1); }
  const page = targets.find(t => t.type === 'page') || targets[0];
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  let id = 0;
  const pending = {};
  const events = [];
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending[m.id]) { pending[m.id](m); delete pending[m.id]; }
    else if (m.method) events.push(m);
  };
  const send = (method, params) => new Promise(res => {
    const mid = ++id;
    pending[mid] = res;
    ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
  });
  const evalJS = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result && r.result.exceptionDetails) {
      console.error('EVAL ERROR:', JSON.stringify(r.result.exceptionDetails).slice(0, 600));
    }
    return r.result && r.result.result ? r.result.result.value : undefined;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 520, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'index.html') });
  await sleep(900);
  await evalJS('window.__DMB && window.__DMB.noAudio ? (window.__DMB.noAudio(), "audio-off") : "no-dmb"');
  await evalJS('window.__DEEP_FREEZE = true; 1');

  const only = process.argv.slice(2);
  const shots = require('./shots_list.js');
  for (const s of shots) {
    if (only.length && !only.includes(s.name)) continue;
    await evalJS('(function(){' + (s.js || '') + '})()');
    if (s.ticks) await evalJS('window.__DMB.tick(' + s.ticks + '); 1');
    await evalJS('window.__DMB.render(); 1');
    if (s.after) await evalJS('(function(){' + s.after + '})()');
    await sleep(s.wait === undefined ? 70 : s.wait);
    await evalJS('window.__DMB.render(); 1');
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    if (shot.result && shot.result.data) {
      fs.writeFileSync(path.join(OUT, s.name + '.png'), Buffer.from(shot.result.data, 'base64'));
      console.log('shot', s.name);
    } else {
      console.error('failed', s.name, JSON.stringify(shot).slice(0, 300));
    }
  }
  // fps probe: measure real rAF frame times for 90 frames while the game plays
  await evalJS('window.__DEEP_FREEZE = false; window.__DMB.releaseAll(); window.__DMB.reset(); window.__DMB.god(true); window.__DMB.jumpBoss(5, 2300); window.__DMB.down("shoot"); 1');
  await sleep(250);
  const fps = await evalJS(`new Promise(res => {
    let n = 0, t0 = 0, last = 0, worst = 0, sum = 0;
    function f(t){ if (!t0){ t0 = t; last = t; } const d = t - last; last = t; if (n > 2){ sum += d; if (d > worst) worst = d; } n++; if (n < 92) requestAnimationFrame(f); else res({ avg: +(sum/(n-3)).toFixed(2), worst: +worst.toFixed(2), frames: n }); }
    requestAnimationFrame(f);
  })`);
  console.log('fps probe', JSON.stringify(fps));
  console.log('state at probe', await evalJS('window.__DMB.gameState + " bullets=" + window.__DMB.bulletCount + " t=" + window.__DMB.stageTime'));
  const errs = events.filter(e => e.method === 'Runtime.exceptionThrown');
  if (errs.length) console.log('PAGE ERRORS:', JSON.stringify(errs.slice(0, 3)).slice(0, 800));
  const logs = events.filter(e => e.method === 'Runtime.consoleAPICalled' && e.params.type === 'error');
  if (logs.length) console.log('CONSOLE ERRORS:', JSON.stringify(logs.slice(0, 3)).slice(0, 800));
  ws.close();
  chrome.kill('SIGKILL');
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) {}
}
main().catch(e => { console.error(e); process.exit(1); });
