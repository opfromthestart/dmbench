// Headless-chromium screenshot capture for visual review.
// Freezes the rAF loop, drives the game through window.__DMB, captures the canvas.
// Usage: node shots.js [outdir]
'use strict';
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const OUT = path.resolve(process.argv[2] || path.join(__dirname, 'shots'));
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
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; }); // freeze auto-loop
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(URL, { waitUntil: 'load' });
  await page.keyboard.press('z'); // init audio path
  let canvas = await page.$('#game');

  async function shot(name) {
    await page.evaluate(() => window.__DMB.render());
    await canvas.screenshot({ path: path.join(OUT, name + '.png') });
    console.log('shot', name);
  }
  async function tick(n) { await page.evaluate(n => window.__DMB.tick(n), n); }
  async function god(v) { await page.evaluate(v => window.__DMB.god(v), v); }
  async function jump(i) { await page.evaluate(i => window.__DMB.jumpBoss(i), i); }

  await god(true);
  // stage waves (hold shoot so player bullets are visible)
  await page.evaluate(() => { window.__DMB.setKeys({ shoot: true }); });
  const waveTicks = [260, 1050, 1900, 2750, 3450, 4250, 5050, 5850, 6650, 7700];
  let prev = 0;
  for (let i = 0; i < waveTicks.length; i++) {
    await tick(waveTicks[i] - prev); prev = waveTicks[i];
    await shot('wave' + (i + 1));
  }
  // dialogue (two lines)
  await tick(8430 - prev); prev = 8430;
  await shot('dialogue1');
  await tick(200); prev += 200;
  await shot('dialogue2');
  // boss entrance + each attack: banner shot and mid-attack shot
  await tick(9310 - prev); prev = 9310; // dialogue done, boss entering
  await tick(60);
  await shot('boss_entrance');
  for (let i = 0; i < 6; i++) {
    await jump(i);
    await tick(25);
    await shot('atk' + i + '_banner');
    await tick(i % 2 === 0 ? 420 : 560);
    await shot('atk' + i + '_mid');
    if (i === 5) { await tick(900); await shot('atk5_late'); }
  }
  // stage cleared screen
  await tick(1700 + 200);
  await shot('cleared');
  // game over screen: fresh page state via reload
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.keyboard.press('z');
  canvas = await page.$('#game');
  await page.evaluate(() => { window.__DMB.jumpBoss(0); window.__DMB.setKeys({}); });
  await tick(2600); // stationary player gets hit 3 times
  await shot('gameover');
  // focus hitbox close-up
  await page.reload({ waitUntil: 'load' });
  await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await page.keyboard.press('z');
  canvas = await page.$('#game');
  await page.evaluate(() => { window.__DMB.god(true); window.__DMB.jumpBoss(1); window.__DMB.setKeys({ shoot: true, shift: true }); });
  await tick(500);
  await shot('focus_hitbox');

  console.log('page errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });