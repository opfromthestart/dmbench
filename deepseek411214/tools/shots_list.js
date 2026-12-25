// Screenshot program: each entry sets up a game state, ticks, then captures.
const W1 = 0, W2 = 600, W3 = 1260, W4 = 1980, W5 = 2700, W6 = 3480, W7 = 4200, W8 = 4980, W9 = 5700, W10 = 6480;
function wave(t, off, n) {
  return 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpStage(' + (t + off) + '); D.tick(' + n + '); return 1';
}
function boss(i, lt, n) {
  if (lt === null) return 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpBoss(' + i + '); D.tick(' + n + '); return 1';
  return 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpBoss(' + i + ',' + lt + '); D.tick(' + n + '); return 1';
}
module.exports = [
  { name: '01_title', js: 'return 1', wait: 200 },
  { name: '02_w1_testpattern', js: wave(W1, 60, 100), ticks: 0 },
  { name: '03_w2_staticcling', js: wave(W2, 80, 120), ticks: 0 },
  { name: '04_w3_cardtrick', js: wave(W3, 262, 30), ticks: 0 },
  { name: '05_w4_soundcheck', js: wave(W4, 200, 150), ticks: 0 },
  { name: '06_w5_lollipop', js: wave(W5, 250, 160), ticks: 0 },
  { name: '07_w6_carousel', js: wave(W6, 120, 130), ticks: 0 },
  { name: '08_w7_marionette', js: wave(W7, 240, 60), ticks: 0 },
  { name: '09_w8_channelflip', js: wave(W8, 300, 120), ticks: 0 },
  { name: '10_w9_broadcast', js: wave(W9, 250, 130), ticks: 0 },
  { name: '11_w10_finale', js: wave(W10, 250, 60), ticks: 0 },
  { name: '12_w9_focus', js: 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.down("shoot"); D.down("focus"); D.jumpStage(6000); D.tick(80); D.up("focus"); D.up("shoot"); return 1' },
  { name: '13_dialogue_teto', js: 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpDialogue(); D.tick(3); D.key("ok"); D.tick(1); D.tick(28); return 1' },
  { name: '14_dialogue_miku', js: 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpDialogue(); D.tick(3); D.key("ok"); D.tick(1); D.key("ok"); D.tick(1); D.tick(30); return 1' },
  { name: '15_b1_decl', js: boss(0, null, 24) },
  { name: '16_b1_testpattern', js: boss(0, 520, 20) },
  { name: '16b_b1_shooting', js: 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpBoss(0, 500); D.down("shoot"); D.tick(40); D.up("shoot"); return 1' },
  { name: '17_b2_decl', js: boss(1, null, 34) },
  { name: '18_b2_spokes', js: boss(1, 250, 20) },
  { name: '19_b2_leftround', js: boss(1, 720, 20) },
  { name: '20_b2_rightround', js: boss(1, 1160, 20) },
  { name: '21_b2_twincarousel', js: boss(1, 1660, 20) },
  { name: '22_b3_channels', js: boss(2, 220, 20) },
  { name: '23_b4_crosswalk', js: boss(3, 280, 20) },
  { name: '24_b4_sweepL', js: boss(3, 700, 20) },
  { name: '25_b4_center', js: boss(3, 1560, 20) },
  { name: '26_b4_finale', js: boss(3, 2340, 20) },
  { name: '27_b5_feedback', js: boss(4, 480, 20) },
  { name: '28_b6_decl', js: boss(5, null, 44) },
  { name: '29_b6_kaleido', js: boss(5, 300, 20) },
  { name: '30_b6_cardshuffle', js: boss(5, 740, 20) },
  { name: '31_b6_waltz', js: boss(5, 1340, 20) },
  { name: '32_b6_eye', js: boss(5, 1900, 20) },
  { name: '33_b6_finale', js: boss(5, 2330, 20) },
  { name: '34_clear', js: 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpBoss(5, 2487); D.tick(35); return 1' },
  { name: '35_gameover', js: 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(false); D.enterOver(); D.tick(40); return 1' },
  { name: '36_pause', js: 'var D=window.__DMB; D.releaseAll(); D.reset(); D.god(true); D.jumpStage(6500); D.tick(100); D.key("pause"); D.tick(1); return 1' }
];
