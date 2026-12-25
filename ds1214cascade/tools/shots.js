// Headless-Chromium screenshot capture for visual review.
// Usage: node tools/shots.js [outdir] [onlyFilter]
'use strict';
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots'));
const ONLY = process.argv[3] || '';
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.join(__dirname, '..', 'index.html');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--window-size=520,700'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 520, height: 700, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + String(e)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push('CONSOLE ' + msg.text()); });
  page.on('requestfailed', r => errors.push('REQFAIL ' + r.url()));
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto(URL, { waitUntil: 'load' });
  const canvas = await page.$('#game');

  async function evalD(fn, ...args) { return page.evaluate(fn, ...args); }
  async function tick(n) { await evalD(n => window.__DMB.tick(n), n); }
  async function shot(name) {
    if (ONLY && name.indexOf(ONLY) < 0) return;
    await evalD(() => window.__DMB.render());
    await canvas.screenshot({ path: path.join(OUT, name + '.png') });
    console.log('shot', name);
  }
  async function keys(obj) { await evalD(o => window.__DMB.setKeys(o), obj); }
  async function clearKeys() { await keys({ shoot: false, z: false, ' ': false, x: false, shift: false, p: false, r: false, m: false }); }

  // title
  await tick(40);
  await shot('01_title');

  // stage waves: jump to each wave and capture mid-pressure
  for (let w = 0; w < 10; w++) {
    await evalD(w => { window.__DMB.jumpWave(w); window.__DMB.god(true); }, w);
    await evalD(() => { window.__DMB.setKeys({ z: true, shoot: true, shift: false }); window.__DMB.setPos(240, 560); });
    await tick(260);
    await tick(160);
    await shot('02_w' + String(w + 1).padStart(2, '0'));
    await clearKeys();
  }

  // dialogue lines
  await evalD(() => { window.__DMB.start(); window.__DMB.god(true); });
  await tick(7200);
  await tick(70);
  await shot('03_dialogue_l1');
  for (let l = 0; l < 3; l++) {
    await keys({ z: false }); await tick(1); await keys({ z: true }); await tick(1);
    await keys({ z: false }); await tick(12); await keys({ z: true }); await tick(1);
  }
  await keys({ z: false }); await tick(60);
  await shot('03_dialogue_l4');

  // boss attacks
  for (let i = 0; i < 6; i++) {
    const name = '04_a' + (i + 1);
    // declaration card
    await evalD(i => { window.__DMB.jumpBoss(i); window.__DMB.god(true); window.__DMB.setPos(240, 560); }, i);
    await tick(40);
    await shot(name + '_declare');
    await evalD(() => window.__DMB.skipDeclaration());
    await keys({ z: true, shoot: true, shift: true });
    await tick(30); await tick(220);
    await shot(name + '_b');
    await tick(260);
    await shot(name + '_c');
    await clearKeys();
  }
  // breather of s1 (t=1500) and s3 (t=1300 / 1970)
  await evalD(() => { window.__DMB.jumpBoss(1); window.__DMB.god(true); window.__DMB.skipDeclaration(); window.__DMB.setPos(240, 560); });
  await tick(1500);
  await shot('05_s1_breather');
  await evalD(() => { window.__DMB.jumpBoss(5); window.__DMB.god(true); window.__DMB.skipDeclaration(); window.__DMB.setPos(240, 560); });
  await tick(700);
  await shot('05_s3_gate');
  await tick(700);
  await shot('05_s3_gears');
  await tick(700);
  await shot('05_s3_finale');

  // clear screen: capture final attack
  await clearKeys();
  await evalD(() => { window.__DMB.jumpBoss(5); window.__DMB.god(true); window.__DMB.skipDeclaration(); window.__DMB.setPos(240, 300); window.__DMB.setBossHp(0.5); });
  await keys({ z: true, shoot: true, shift: true, z: true });
  await tick(30);
  await shot('06_clear');
  await clearKeys();

  // game over
  await evalD(() => { window.__DMB.jumpWave(2); window.__DMB.god(false); window.__DMB.setPos(240, 530); });
  await tick(120);
  await evalD(() => { window.__DMB.hurt(); window.__DMB.tick(20); window.__DMB.hurt(); window.__DMB.tick(20); window.__DMB.hurt(); });
  await tick(30);
  await shot('07_gameover');

  console.log('requests:', requests.filter(u => !u.startsWith('file:')).length, 'non-file');
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error('SHOTS FAILED', e); process.exit(1); });
