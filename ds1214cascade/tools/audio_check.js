// Renders each music track with OfflineAudioContext in headless Chromium and
// reports loudness / clipping / per-second structure.
'use strict';
const path = require('path');
const puppeteer = require('puppeteer-core');
const URL = 'file://' + path.join(__dirname, '..', 'index.html');
(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/chromium', headless: 'new',
    args: ['--no-sandbox', '--disable-gpu', '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
  });
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { window.requestAnimationFrame = () => 0; });
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR ' + String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text()); });
  await page.goto(URL, { waitUntil: 'load' });
  // live audio boot check (real keydown)
  await page.keyboard.press('z');
  await new Promise(r => setTimeout(r, 400));
  const live = await page.evaluate(() => window.__DMB.audio());
  console.log('live audio after keydown:', JSON.stringify(live));
  const modes = [['title', 14], ['stage', 18], ['dialogue', 12], ['boss', 17], ['final', 14], ['clear', 12], ['over', 10]];
  const out = {};
  for (const [mode, sec] of modes) {
    const res = await page.evaluate((mode, sec) => window.__DMB.offlineAudio(mode, sec), mode, sec);
    if (res.error) { console.log(mode, 'ERROR', res.error); continue; }
    const rmsVals = res.perSec.map(x => x.rms);
    const peakMax = Math.max(...res.perSec.map(x => x.peak));
    const avg = rmsVals.reduce((a, b) => a + b, 0) / rmsVals.length;
    const mn = Math.min(...rmsVals), mx = Math.max(...rmsVals);
    const zeros = rmsVals.filter(x => x.rms < 0.005).length;
    // variation: number of distinct rounded rms values and direction changes
    console.log(`${mode.padEnd(9)} peak=${res.peak} clip=${res.clipCount} avgRMS=${avg.toFixed(4)} min=${mn} max=${mx} quietSec=${zeros} rms=[${rmsVals.map(v => v.toFixed(2)).join(',')}]`);
    out[mode] = { peak: res.peak, clip: res.clipCount, avg: +avg.toFixed(4), min: mn, max: mx, rms: rmsVals };
  }
  require('fs').writeFileSync(path.join(__dirname, 'audio_report.json'), JSON.stringify({ live, out }, null, 1));
  console.log('errors:', errors.length ? errors : 'none');
  await browser.close();
})().catch(e => { console.error('AUDIO CHECK FAILED', e); process.exit(1); });
