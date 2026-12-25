// Headless-chromium screenshot capture for visual review.
// Freezes the rAF loop, drives the game through window.__DMB, captures canvas.
'use strict';
const path = require('path');
const fs = require('fs');
const puppeteer = require('puppeteer-core');

const OUT = path.resolve(__dirname, 'shots');
fs.mkdirSync(OUT, { recursive: true });
const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium',
    headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--mute-audio',
      '--autoplay-policy=no-user-gesture-required', '--window-size=520,700'],
  });
  const errors = [];
  const page = await browser.newPage();
  await page.setViewport({ width: 520, height: 700, deviceScaleFactor: 2 });
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page.on('pageerror', e => errors.push('pageerror: ' + String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(URL, { waitUntil: 'load' });
  await page.keyboard.press('z'); // exercise the audio-init path
  let canvas = await page.$('#game');

  async function shot(name) {
    await page.evaluate(() => window.__DMB.render());
    await canvas.screenshot({ path: path.join(OUT, name + '.png') });
    console.log('shot', name);
  }
  const tick = n => page.evaluate(n => window.__DMB.tick(n), n);
  const ev = fn => page.evaluate(fn);

  // --- stage playthrough (god mode, holding shoot for pretty shots) ---
  await ev(() => { window.__DMB.god(true); window.__DMB.setKeys({ shoot: true }); });
  await tick(40); await shot('s01_ready');
  await tick(460); await shot('s02_w1_cicadas');
  await tick(500); await shot('s03_w2_bottles');      // ~1000
  await tick(1500); await shot('s04_w4_columns');     // ~2500
  await tick(800); await shot('s05_w5_lamps');        // ~3300
  await tick(800); await shot('s06_w6_eyes');         // ~4100
  await tick(1600); await shot('s07_w8_snakewall');   // ~5700
  await tick(700); await shot('s08_w9_storm');        // ~6400
  await tick(500); await shot('s09_w10_constrictor'); // ~6900
  await tick(520); await shot('s10_dialogue');        // into dialogue (line 1-2)

  // --- boss attacks ---
  await ev(() => window.__DMB.jumpBoss(0));
  await tick(420); await shot('s11_a1_patrol');
  await ev(() => window.__DMB.jumpBoss(1));
  await tick(45); await shot('s12_a2_declaration');
  await tick(700); await shot('s13_a2_sunserpent');
  await ev(() => window.__DMB.jumpBoss(2));
  await tick(560); await shot('s14_a3_sweep');
  await ev(() => window.__DMB.jumpBoss(3));
  await tick(700); await shot('s15_a4_verse');
  await tick(1160); await shot('s16_a4_finale');      // ~1860 into A4
  await ev(() => window.__DMB.jumpBoss(4));
  await tick(420); await shot('s17_a5_swarm');
  await ev(() => window.__DMB.jumpBoss(5));
  await tick(900); await shot('s18_a6_loop2');
  await tick(1120); await shot('s19_a6_finalring');   // ~2020: tail great-ring
  await tick(430); await shot('s20_cleared');         // death seq -> CLEAR overlay

  // --- game over screen on a second page ---
  const page2 = await browser.newPage();
  await page2.setViewport({ width: 520, height: 700, deviceScaleFactor: 2 });
  await page2.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  page2.on('pageerror', e => errors.push('page2 error: ' + String(e)));
  await page2.goto(URL, { waitUntil: 'load' });
  await page2.evaluate(() => { window.__DMB.state = 5; });
  await page2.evaluate(() => window.__DMB.tick(90));
  const c2 = await page2.$('#game');
  await page2.evaluate(() => window.__DMB.render());
  await c2.screenshot({ path: path.join(OUT, 's21_gameover.png') });
  console.log('shot s21_gameover');

  await browser.close();
  if (errors.length) { console.log('PAGE ERRORS:\n' + errors.join('\n')); process.exit(1); }
  console.log('no page errors');
})().catch(e => { console.error(e); process.exit(1); });
