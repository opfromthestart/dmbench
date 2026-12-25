// Real-browser smoke + render performance probe.
'use strict';
const path = require('path');
const puppeteer = require('puppeteer-core');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium', headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--window-size=520,700'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 520, height: 700 });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  page.on('requestfailed', r => errors.push('REQFAIL ' + r.url()));
  const reqs = [];
  page.on('request', r => reqs.push(r.url()));
  await page.goto(URL, { waitUntil: 'load' });
  // live loop: start via real keyboard, run 2 seconds
  await page.keyboard.press('z');
  await new Promise(r => setTimeout(r, 1800));
  const live = await page.evaluate(() => ({ state: window.__DMB.state(), audio: window.__DMB.audio() }));
  console.log('live after 1.8s:', JSON.stringify(live.state.mode), 'stageTime', live.state.stageTime, 'audio', JSON.stringify(live.audio), 'bullets', live.state.bullets);
  // render benchmark at heavy moments
  const cases = [
    ['stage W6', () => { window.__DMB.god(true); window.__DMB.jumpWave(5); window.__DMB.tick(520); }],
    ['boss NS3', () => { window.__DMB.god(true); window.__DMB.jumpBoss(4); window.__DMB.skipDeclaration(); window.__DMB.tick(700); }],
    ['boss FINAL', () => { window.__DMB.god(true); window.__DMB.jumpBoss(5); window.__DMB.skipDeclaration(); window.__DMB.tick(2300); }],
    ['boss S2 C', () => { window.__DMB.god(true); window.__DMB.jumpBoss(3); window.__DMB.skipDeclaration(); window.__DMB.tick(1250); }],
  ];
  for (const [name, setup] of cases) {
    const res = await page.evaluate((setupSrc) => {
      eval('(' + setupSrc + ')()');
      const st = window.__DMB.state();
      const t0 = performance.now();
      const N = 120;
      for (let i = 0; i < N; i++) window.__DMB.render();
      const dt = (performance.now() - t0) / N;
      return { bullets: st.bullets, ms: +dt.toFixed(2), mode: st.mode };
    }, setup.toString());
    console.log(name.padEnd(11), 'bullets=' + res.bullets, 'render=' + res.ms + 'ms/frame');
  }
  console.log('non-file requests:', reqs.filter(u => !u.startsWith('file:')).length);
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error('PERF FAILED', e); process.exit(1); });
