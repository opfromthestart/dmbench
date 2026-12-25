// ============================================================================
//  SPRITES — every texture is drawn once at load time into an offscreen
//  canvas and cached. One consistent art style: flat fills, dark ink contours,
//  two-tone shading, soft baked glows. No external images, no network.
// ============================================================================
const SPR = {};
function mk(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  fn(g, w, h);
  return c;
}
const INK = '#221430';           // shared contour colour
function ink(g, w) { g.strokeStyle = INK; g.lineWidth = w || 2; g.lineJoin = 'round'; g.lineCap = 'round'; }
function glowDot(g, x, y, r, col, core) { // baked glow + white-hot core (bullet look)
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, core || '#ffffff');
  gr.addColorStop(0.35, col);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
}

function buildSprites() {
  // ---- PLAYER: Kido Tsubomi (staff, green hair, dark uniform) ----
  SPR.player = mk(34, 44, (g) => {
    ink(g, 2);
    // staff (diagonal, glowing tip)
    g.strokeStyle = '#6b4a2f'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(25, 40); g.lineTo(15, 8); g.stroke();
    glowDot(g, 15, 8, 7, 'rgba(120,255,190,0.9)');
    // body / uniform
    g.fillStyle = '#2c3550';
    g.beginPath(); g.moveTo(11, 22); g.quadraticCurveTo(17, 18, 23, 22);
    g.lineTo(26, 40); g.lineTo(8, 40); g.closePath(); g.fill(); ink(g, 2); g.stroke();
    // white collar + red tie (Mekakushi-dan colours)
    g.fillStyle = '#f2f0e8';
    g.beginPath(); g.moveTo(14, 22); g.lineTo(17, 26); g.lineTo(20, 22); g.closePath(); g.fill();
    g.fillStyle = '#c8384a';
    g.beginPath(); g.moveTo(17, 25); g.lineTo(15, 31); g.lineTo(17, 34); g.lineTo(19, 31); g.closePath(); g.fill();
    // skirt flare
    g.fillStyle = '#232a40';
    g.beginPath(); g.moveTo(9, 36); g.lineTo(25, 36); g.lineTo(27, 42); g.lineTo(7, 42); g.closePath(); g.fill(); ink(g, 1.5); g.stroke();
    // head
    g.fillStyle = '#f7d9c4';
    g.beginPath(); g.arc(17, 13, 7.5, 0, TAU); g.fill(); ink(g, 2); g.stroke();
    // hair: long green with side locks + ponytail
    g.fillStyle = '#3f9e6a';
    g.beginPath();
    g.moveTo(9, 14); g.quadraticCurveTo(8, 4, 17, 4); g.quadraticCurveTo(26, 4, 25, 14);
    g.quadraticCurveTo(24, 9, 21, 8); g.quadraticCurveTo(17, 11, 13, 8); g.quadraticCurveTo(10, 9, 9, 14);
    g.closePath(); g.fill(); ink(g, 1.5); g.stroke();
    g.beginPath(); g.moveTo(9, 12); g.quadraticCurveTo(6, 22, 8, 30); g.lineTo(11, 28); g.quadraticCurveTo(10, 20, 11, 14); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(25, 12); g.quadraticCurveTo(28, 22, 26, 30); g.lineTo(23, 28); g.quadraticCurveTo(24, 20, 23, 14); g.closePath(); g.fill(); g.stroke();
    // eyes (calm, determined)
    g.fillStyle = INK;
    g.fillRect(13.4, 13, 2.2, 3); g.fillRect(18.6, 13, 2.2, 3);
    g.fillStyle = '#bfe8d2'; g.fillRect(13.8, 13.4, 1, 1); g.fillRect(19, 13.4, 1, 1);
  });

  // ---- BOSS: Momo Kisaragi (pink hair, idol dress, star pin, mic) ----
  SPR.boss = mk(68, 84, (g) => {
    ink(g, 2.5);
    // microphone in right hand
    g.strokeStyle = '#3a3a44'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(52, 58); g.lineTo(58, 40); g.stroke();
    glowDot(g, 59, 37, 6, 'rgba(255,120,190,0.95)');
    // dress: black with pink trim, flared skirt
    g.fillStyle = '#2a1e33';
    g.beginPath(); g.moveTo(24, 34); g.quadraticCurveTo(34, 28, 44, 34);
    g.lineTo(54, 72); g.quadraticCurveTo(34, 80, 14, 72); g.closePath(); g.fill(); ink(g, 2.5); g.stroke();
    g.strokeStyle = '#ff5fae'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(16, 70); g.quadraticCurveTo(34, 77, 52, 70); g.stroke();
    // bodice shimmer
    g.fillStyle = '#ff5fae';
    g.beginPath(); g.moveTo(30, 36); g.lineTo(38, 36); g.lineTo(36, 46); g.lineTo(32, 46); g.closePath(); g.fill();
    // arms
    g.strokeStyle = '#f7d9c4'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(26, 38); g.lineTo(18, 50); g.stroke();
    g.beginPath(); g.moveTo(42, 38); g.lineTo(52, 52); g.stroke();
    // head
    g.fillStyle = '#f7d9c4';
    g.beginPath(); g.arc(34, 20, 11, 0, TAU); g.fill(); ink(g, 2.5); g.stroke();
    // long pink hair with twin tails
    g.fillStyle = '#ff8fc2';
    g.beginPath();
    g.moveTo(22, 22); g.quadraticCurveTo(20, 6, 34, 6); g.quadraticCurveTo(48, 6, 46, 22);
    g.quadraticCurveTo(45, 13, 40, 11); g.quadraticCurveTo(34, 15, 28, 11); g.quadraticCurveTo(23, 13, 22, 22);
    g.closePath(); g.fill(); ink(g, 2); g.stroke();
    g.beginPath(); g.moveTo(22, 20); g.quadraticCurveTo(14, 38, 18, 56); g.lineTo(24, 54); g.quadraticCurveTo(21, 38, 25, 24); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(46, 20); g.quadraticCurveTo(54, 38, 50, 56); g.lineTo(44, 54); g.quadraticCurveTo(47, 38, 43, 24); g.closePath(); g.fill(); g.stroke();
    // star hairpin
    drawStar(g, 26, 12, 5, '#ffd94a', INK);
    // face: idol grin + one winking eye, the Heatstroke Eye glows (drawn live)
    g.fillStyle = INK;
    g.fillRect(28.5, 19, 2.6, 3.4);
    g.beginPath(); g.moveTo(37, 20.5); g.quadraticCurveTo(39, 19, 41, 20.5); g.lineWidth = 1.8; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(34, 26.5, 2.6, 0.15, Math.PI - 0.15); g.strokeStyle = '#c8384a'; g.lineWidth = 1.6; g.stroke();
  });

  // ---- ENEMIES ----
  // Cicada (summer iconic; wings + loud body)
  SPR.cicada = mk(30, 24, (g) => {
    ink(g, 2);
    g.fillStyle = 'rgba(190,225,255,0.55)'; // wings
    g.beginPath(); g.ellipse(9, 10, 8, 4.5, -0.5, 0, TAU); g.fill(); ink(g, 1.2); g.stroke();
    g.beginPath(); g.ellipse(21, 10, 8, 4.5, 0.5, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#4a3b28'; // body
    g.beginPath(); g.ellipse(15, 13, 4.5, 9, 0, 0, TAU); g.fill(); ink(g, 2); g.stroke();
    g.fillStyle = '#6b5638';
    g.beginPath(); g.ellipse(15, 7, 3.4, 3.4, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#ffd94a'; // note-shaped eyes
    g.fillRect(13, 5.6, 1.6, 1.6); g.fillRect(15.6, 5.6, 1.6, 1.6);
  });
  // Water bottle (heatstroke relief; bursts into droplets)
  SPR.bottle = mk(24, 30, (g) => {
    ink(g, 2);
    g.fillStyle = '#bfe6f2';
    g.beginPath(); g.moveTo(8, 8); g.quadraticCurveTo(4, 12, 4, 20);
    g.quadraticCurveTo(4, 27, 12, 27); g.quadraticCurveTo(20, 27, 20, 20);
    g.quadraticCurveTo(20, 12, 16, 8); g.closePath(); g.fill(); ink(g, 2); g.stroke();
    g.fillStyle = '#7fc4dd'; // water line
    g.beginPath(); g.moveTo(5, 17); g.quadraticCurveTo(12, 20, 19, 17);
    g.lineTo(19, 21); g.quadraticCurveTo(12, 25, 5, 21); g.closePath(); g.fill();
    g.fillStyle = '#e8f4f8'; // cap
    g.fillRect(8.5, 3, 7, 5); ink(g, 1.6); g.strokeRect(8.5, 3, 7, 5);
    g.fillStyle = '#ffffff'; // highlight
    g.fillRect(7, 11, 2, 9);
  });
  // Uchiwa fan (festival fan that fans bullet spreads)
  SPR.fan = mk(30, 34, (g) => {
    ink(g, 2);
    g.strokeStyle = '#8a5a33'; g.lineWidth = 3; // handle
    g.beginPath(); g.moveTo(15, 20); g.lineTo(15, 31); g.stroke();
    const gr = g.createLinearGradient(0, 2, 0, 22); // leaf with sun motif
    gr.addColorStop(0, '#ff9d5c'); gr.addColorStop(1, '#e84a5f');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(15, 12, 12, 10, 0, 0, TAU); g.fill(); ink(g, 2); g.stroke();
    g.fillStyle = '#ffd94a';
    g.beginPath(); g.arc(15, 12, 4.5, 0, TAU); g.fill();
    g.strokeStyle = '#a83246'; g.lineWidth = 1; // ribs
    for (let i = 0; i < 5; i++) { const a = Math.PI * (0.15 + i * 0.175); g.beginPath(); g.moveTo(15, 21); g.lineTo(15 + Math.cos(a) * 12, 12 - Math.sin(a) * 9); g.stroke(); }
  });
  // Snake (Kagerou serpent; wiggles down in columns)
  SPR.snake = mk(22, 30, (g) => {
    ink(g, 2);
    g.strokeStyle = '#3fae5c'; g.lineWidth = 6; // coiled body
    g.beginPath(); g.moveTo(11, 4);
    g.quadraticCurveTo(3, 12, 11, 17); g.quadraticCurveTo(19, 22, 11, 27); g.stroke();
    g.strokeStyle = '#2c7a42'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(11, 6); g.quadraticCurveTo(5, 12, 11, 16); g.stroke();
    g.fillStyle = '#4cc96e'; // head
    g.beginPath(); g.ellipse(11, 5, 5.5, 4.5, 0, 0, TAU); g.fill(); ink(g, 2); g.stroke();
    g.fillStyle = INK; g.fillRect(8.4, 3.6, 1.8, 2.2); g.fillRect(12, 3.6, 1.8, 2.2);
    g.strokeStyle = '#e84a5f'; g.lineWidth = 1.4; // tongue
    g.beginPath(); g.moveTo(11, 9); g.lineTo(11, 12.5); g.moveTo(11, 12.5); g.lineTo(9.4, 14); g.moveTo(11, 12.5); g.lineTo(12.6, 14); g.stroke();
  });
  // Streetlamp (sweeps spotlight beams)
  SPR.lamp = mk(34, 52, (g) => {
    ink(g, 2);
    g.strokeStyle = '#3a3f52'; g.lineWidth = 4; // pole
    g.beginPath(); g.moveTo(17, 14); g.lineTo(17, 50); g.stroke();
    g.beginPath(); g.moveTo(10, 50); g.lineTo(24, 50); g.stroke();
    const gr = g.createRadialGradient(17, 12, 1, 17, 12, 11); // lamp glow
    gr.addColorStop(0, '#fff7d0'); gr.addColorStop(0.5, '#ffb84a'); gr.addColorStop(1, 'rgba(255,150,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(17, 12, 11, 0, TAU); g.fill();
    g.fillStyle = '#ffe9a0';
    g.beginPath(); g.ellipse(17, 12, 6.5, 5, 0, 0, TAU); g.fill(); ink(g, 2); g.stroke();
    g.fillStyle = '#3a3f52'; g.fillRect(12, 4, 10, 4); // hood
  });
  // Mekakushi eye (floating sigil-eye; fires homing gazes)
  SPR.eye = mk(30, 26, (g) => {
    ink(g, 2);
    g.fillStyle = '#f5e9d8'; // sclera
    g.beginPath(); g.moveTo(2, 13); g.quadraticCurveTo(15, 1, 28, 13); g.quadraticCurveTo(15, 25, 2, 13); g.closePath(); g.fill(); ink(g, 2); g.stroke();
    const gr = g.createRadialGradient(15, 13, 1, 15, 13, 7);
    gr.addColorStop(0, '#ff9dcd'); gr.addColorStop(0.6, '#e84a8d'); gr.addColorStop(1, '#8d1f52');
    g.fillStyle = gr; g.beginPath(); g.arc(15, 13, 6.5, 0, TAU); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(15, 13, 2.6, 0, TAU); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(17, 11, 1.4, 0, TAU); g.fill();
    g.strokeStyle = '#8d5aa8'; g.lineWidth = 1.4; // lashes -> sigil ticks
    for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.5; g.beginPath(); g.moveTo(15 + Math.cos(a) * 11, 13 + Math.sin(a) * 9); g.lineTo(15 + Math.cos(a) * 14.5, 13 + Math.sin(a) * 13); g.stroke(); }
  });
  // Heat haze wisp (slow ring-burst cloud spirit)
  SPR.wisp = mk(26, 26, (g) => {
    const gr = g.createRadialGradient(13, 13, 1, 13, 13, 12);
    gr.addColorStop(0, 'rgba(255,240,200,0.95)');
    gr.addColorStop(0.55, 'rgba(255,150,80,0.55)');
    gr.addColorStop(1, 'rgba(255,120,60,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(13, 13, 12, 0, TAU); g.fill();
    g.fillStyle = '#fff2d8';
    g.beginPath(); g.arc(13, 13, 4.5, 0, TAU); g.fill();
    g.fillStyle = INK; g.fillRect(10.8, 11.6, 1.6, 2.4); g.fillRect(13.8, 11.6, 1.6, 2.4); // sleepy eyes
  });
  // Constrictor head (wave-10 mini-boss: giant heatstroke serpent)
  SPR.constrictor = mk(96, 64, (g) => {
    ink(g, 3);
    // body coil behind head
    g.strokeStyle = '#2c7a42'; g.lineWidth = 16;
    g.beginPath(); g.moveTo(48, 40);
    g.quadraticCurveTo(16, 44, 20, 58); g.quadraticCurveTo(26, 68, 48, 60); g.stroke();
    g.strokeStyle = '#3fae5c'; g.lineWidth = 10;
    g.beginPath(); g.moveTo(48, 40); g.quadraticCurveTo(20, 44, 23, 56); g.stroke();
    // head
    const gr = g.createLinearGradient(30, 6, 66, 44);
    gr.addColorStop(0, '#5ad97e'); gr.addColorStop(1, '#2c8a4c');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(56, 24, 26, 18, 0.1, 0, TAU); g.fill(); ink(g, 3); g.stroke();
    // scales ridge
    g.fillStyle = '#1e5c34';
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(36 + i * 9, 9); g.lineTo(41 + i * 9, 3); g.lineTo(45 + i * 9, 10); g.closePath(); g.fill(); }
    // eye (the heatstroke one, glowing)
    glowDot(g, 62, 20, 8, 'rgba(255,120,60,0.9)');
    g.fillStyle = '#ffdf6a'; g.beginPath(); g.ellipse(62, 20, 5.5, 4, 0.2, 0, TAU); g.fill(); ink(g, 1.6); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.ellipse(62.5, 20, 1.6, 3.4, 0.2, 0, TAU); g.fill();
    // mouth + fangs + tongue
    g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.moveTo(70, 30); g.quadraticCurveTo(78, 32, 82, 28); g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.moveTo(74, 31); g.lineTo(76, 36); g.lineTo(78, 31); g.closePath(); g.fill();
    g.strokeStyle = '#e84a5f'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(82, 29); g.lineTo(90, 31); g.moveTo(90, 31); g.lineTo(94, 28); g.moveTo(90, 31); g.lineTo(93, 35); g.stroke();
  });

  // ---- BULLETS (baked glow sprites; collision r stays small) ----
  const bulletSprite = (name, size, draw) => { SPR[name] = mk(size, size, (g) => draw(g, size / 2, size / 2)); };
  bulletSprite('b_orb', 22, (g, x, y) => glowDot(g, x, y, 10, '#ff5fae'));
  bulletSprite('b_orbO', 24, (g, x, y) => glowDot(g, x, y, 11, '#ffb84a'));
  bulletSprite('b_ring', 30, (g, x, y) => { // big slow ring bullet
    const gr = g.createRadialGradient(x, y, 2, x, y, 13);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.4, 'rgba(255,190,90,0.85)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill();
    g.strokeStyle = '#fff3d8'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 7.5, 0, TAU); g.stroke();
  });
  bulletSprite('b_note', 24, (g, x, y) => { // music note
    glowDot(g, x, y, 10, 'rgba(120,220,255,0.75)');
    g.fillStyle = '#eaf8ff';
    g.beginPath(); g.ellipse(x - 2.5, y + 3.5, 3.4, 2.6, -0.4, 0, TAU); g.fill();
    g.strokeStyle = '#eaf8ff'; g.lineWidth = 1.8;
    g.beginPath(); g.moveTo(x + 0.4, y + 2.8); g.lineTo(x + 0.4, y - 6); g.quadraticCurveTo(x + 4, y - 5, x + 4.6, y - 2); g.stroke();
  });
  bulletSprite('b_drop', 18, (g, x, y) => { // droplet
    glowDot(g, x, y, 8, 'rgba(120,200,255,0.7)');
    g.fillStyle = '#bfe6ff';
    g.beginPath(); g.moveTo(x, y - 6); g.quadraticCurveTo(x + 4.6, y + 1, x, y + 5.5); g.quadraticCurveTo(x - 4.6, y + 1, x, y - 6); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - 1.2, y + 1, 1.2, 0, TAU); g.fill();
  });
  bulletSprite('b_shard', 20, (g, x, y) => { // fan shard
    glowDot(g, x, y, 8, 'rgba(255,210,120,0.7)');
    g.fillStyle = '#ffe9b0';
    g.beginPath(); g.moveTo(x, y - 6.5); g.lineTo(x + 4, y + 4.5); g.lineTo(x - 4, y + 4.5); g.closePath(); g.fill();
    g.strokeStyle = '#c8843a'; g.lineWidth = 1.2; g.stroke();
  });
  bulletSprite('b_snake', 34, (g, x, y) => { // snake-head bullet, faces +x
    glowDot(g, x - 4, y, 12, 'rgba(90,230,130,0.65)');
    g.strokeStyle = '#3fae5c'; g.lineWidth = 5; // wavy tail
    g.beginPath(); g.moveTo(x - 14, y);
    g.quadraticCurveTo(x - 9, y - 5, x - 5, y); g.quadraticCurveTo(x - 1, y + 5, x + 3, y); g.stroke();
    g.fillStyle = '#5ad97e'; // head
    g.beginPath(); g.ellipse(x + 6, y, 6.5, 4.6, 0, 0, TAU); g.fill();
    g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
    g.fillStyle = INK; g.fillRect(x + 7, y - 2.4, 2, 2.4);
    g.strokeStyle = '#e84a5f'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x + 12, y); g.lineTo(x + 15.5, y - 1.6); g.moveTo(x + 12, y); g.lineTo(x + 15.5, y + 1.6); g.stroke();
  });
  bulletSprite('b_gaze', 22, (g, x, y) => { // homing gaze orb with trail
    glowDot(g, x - 3, y, 10, 'rgba(255,110,180,0.55)');
    glowDot(g, x + 1, y, 7, '#ff6ab8', '#ffe3f2');
    g.strokeStyle = 'rgba(255,150,200,0.8)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(x - 10, y - 3); g.lineTo(x - 4, y - 1); g.moveTo(x - 10, y + 3); g.lineTo(x - 4, y + 1); g.stroke();
  });
  bulletSprite('b_spot', 26, (g, x, y) => { // spotlight segment, faces +x
    const gr = g.createLinearGradient(x - 12, y, x + 12, y);
    gr.addColorStop(0, 'rgba(255,220,140,0)'); gr.addColorStop(0.5, 'rgba(255,236,180,0.95)'); gr.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y, 12, 3.4, 0, 0, TAU); g.fill();
    g.fillStyle = '#fffbe8'; g.beginPath(); g.ellipse(x, y, 6, 1.7, 0, 0, TAU); g.fill();
  });
  bulletSprite('b_star', 24, (g, x, y) => { // idol star
    glowDot(g, x, y, 10, 'rgba(255,120,200,0.7)');
    drawStar(g, x, y, 7, '#ff8fd0', INK);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - 1.5, y - 1.5, 1.4, 0, TAU); g.fill();
  });
  bulletSprite('b_heart', 22, (g, x, y) => { // slow drifting heart
    glowDot(g, x, y, 9, 'rgba(255,140,190,0.6)');
    g.fillStyle = '#ff7fb2';
    g.beginPath();
    g.moveTo(x, y + 5);
    g.bezierCurveTo(x - 8, y - 2, x - 3.5, y - 7.5, x, y - 3);
    g.bezierCurveTo(x + 3.5, y - 7.5, x + 8, y - 2, x, y + 5);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(x - 2.4, y - 2.6, 1.3, 0, TAU); g.fill();
  });
  bulletSprite('b_haze', 26, (g, x, y) => { // heat haze orb (slow, sine-drift)
    const gr = g.createRadialGradient(x, y, 1, x, y, 12);
    gr.addColorStop(0, 'rgba(255,244,214,0.95)'); gr.addColorStop(0.6, 'rgba(255,170,90,0.5)'); gr.addColorStop(1, 'rgba(255,150,80,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fill();
  });

  // ---- PLAYER SHOT: still-light lance ----
  SPR.lance = mk(14, 30, (g) => {
    const gr = g.createLinearGradient(7, 0, 7, 30);
    gr.addColorStop(0, 'rgba(160,255,210,0)'); gr.addColorStop(0.4, '#bfffdf'); gr.addColorStop(1, 'rgba(90,220,160,0.1)');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(7, 0); g.lineTo(11, 12); g.lineTo(9, 28); g.lineTo(5, 28); g.lineTo(3, 12); g.closePath(); g.fill();
    g.fillStyle = '#f2fff8'; g.fillRect(6, 4, 2, 18);
  });

  // ---- POINT ITEM: firefly spark ----
  SPR.item = mk(14, 14, (g) => glowDot(g, 7, 7, 6.5, '#ffd94a', '#fffbe0'));

  // ---- DIALOGUE PORTRAITS ----
  SPR.port_kido = mk(76, 76, (g) => {
    g.fillStyle = 'rgba(20,30,26,0.9)'; g.fillRect(0, 0, 76, 76);
    ink(g, 2.5);
    g.fillStyle = '#f7d9c4'; g.beginPath(); g.arc(38, 40, 21, 0, TAU); g.fill(); ink(g, 2.5); g.stroke();
    g.fillStyle = '#3f9e6a'; // hair
    g.beginPath(); g.moveTo(15, 44); g.quadraticCurveTo(12, 14, 38, 13); g.quadraticCurveTo(64, 14, 61, 44);
    g.quadraticCurveTo(59, 28, 52, 24); g.quadraticCurveTo(38, 30, 24, 24); g.quadraticCurveTo(17, 28, 15, 44);
    g.closePath(); g.fill(); ink(g, 2); g.stroke();
    g.beginPath(); g.moveTo(15, 40); g.quadraticCurveTo(10, 60, 16, 74); g.lineTo(23, 72); g.quadraticCurveTo(19, 56, 22, 42); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(61, 40); g.quadraticCurveTo(66, 60, 60, 74); g.lineTo(53, 72); g.quadraticCurveTo(57, 56, 54, 42); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = INK; // steady eyes + calm brows
    g.fillRect(28, 40, 4, 6); g.fillRect(44, 40, 4, 6);
    g.strokeStyle = INK; g.lineWidth = 2;
    g.beginPath(); g.moveTo(26, 36); g.lineTo(34, 35); g.moveTo(50, 36); g.lineTo(42, 35); g.stroke();
    g.beginPath(); g.moveTo(34, 54); g.lineTo(42, 54); g.stroke(); // firm mouth
  });
  SPR.port_momo = mk(76, 76, (g) => {
    g.fillStyle = 'rgba(34,18,30,0.9)'; g.fillRect(0, 0, 76, 76);
    ink(g, 2.5);
    g.fillStyle = '#f7d9c4'; g.beginPath(); g.arc(38, 40, 21, 0, TAU); g.fill(); ink(g, 2.5); g.stroke();
    g.fillStyle = '#ff8fc2'; // hair + tails
    g.beginPath(); g.moveTo(15, 44); g.quadraticCurveTo(12, 14, 38, 13); g.quadraticCurveTo(64, 14, 61, 44);
    g.quadraticCurveTo(59, 27, 50, 23); g.quadraticCurveTo(38, 29, 26, 23); g.quadraticCurveTo(17, 27, 15, 44);
    g.closePath(); g.fill(); ink(g, 2); g.stroke();
    g.beginPath(); g.moveTo(15, 40); g.quadraticCurveTo(6, 58, 14, 74); g.lineTo(22, 70); g.quadraticCurveTo(17, 56, 22, 42); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(61, 40); g.quadraticCurveTo(70, 58, 62, 74); g.lineTo(54, 70); g.quadraticCurveTo(59, 56, 54, 42); g.closePath(); g.fill(); g.stroke();
    drawStar(g, 24, 24, 6, '#ffd94a', INK);
    g.fillStyle = INK; g.fillRect(28, 40, 4, 6); // open eye
    g.strokeStyle = INK; g.lineWidth = 2;        // wink
    g.beginPath(); g.moveTo(43, 43); g.quadraticCurveTo(46, 40, 49, 43); g.stroke();
    g.fillStyle = '#c8384a';                     // idol grin
    g.beginPath(); g.arc(38, 52, 5.5, 0.1, Math.PI - 0.1); g.closePath(); g.fill();
  });

  // ---- HUD ICONS ----
  SPR.life = mk(18, 18, (g) => { // mini Kido head
    g.fillStyle = '#f7d9c4'; g.beginPath(); g.arc(9, 10, 6.5, 0, TAU); g.fill(); ink(g, 1.6); g.stroke();
    g.fillStyle = '#3f9e6a';
    g.beginPath(); g.moveTo(2.5, 10); g.quadraticCurveTo(2, 3, 9, 3); g.quadraticCurveTo(16, 3, 15.5, 10);
    g.quadraticCurveTo(14, 6, 9, 7); g.quadraticCurveTo(4, 6, 2.5, 10); g.closePath(); g.fill();
    g.fillStyle = INK; g.fillRect(6, 10, 1.6, 2.2); g.fillRect(10.4, 10, 1.6, 2.2);
  });
  SPR.bombIcon = mk(18, 14, (g) => { // eye sigil (Still Eye bomb)
    g.fillStyle = '#bfffdf';
    g.beginPath(); g.moveTo(1, 7); g.quadraticCurveTo(9, 0.5, 17, 7); g.quadraticCurveTo(9, 13.5, 1, 7); g.closePath(); g.fill();
    ink(g, 1.4); g.stroke();
    g.fillStyle = '#2c8a5c'; g.beginPath(); g.arc(9, 7, 3, 0, TAU); g.fill();
    g.fillStyle = INK; g.beginPath(); g.arc(9, 7, 1.3, 0, TAU); g.fill();
  });
}

// five-pointed star helper (used by sprites + boss card art)
function drawStar(g, cx, cy, r, fill, stroke) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.4; g.stroke(); }
}

// pre-generate the static backdrop layers (sky, skyline, riverbank) once
let bgSky = null, bgCity = null, bgBank = null;
function buildBackground() {
  bgSky = mk(W, H, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#1b1030');   // deep dusk violet up high
    gr.addColorStop(0.45, '#4a2350');
    gr.addColorStop(0.72, '#a34a52');
    gr.addColorStop(0.88, '#e8845a'); // burnt-orange horizon
    gr.addColorStop(1, '#2a1428');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // low sun with haze bands
    const sg = g.createRadialGradient(240, 470, 6, 240, 470, 150);
    sg.addColorStop(0, 'rgba(255,236,180,0.95)');
    sg.addColorStop(0.25, 'rgba(255,180,100,0.55)');
    sg.addColorStop(1, 'rgba(255,140,80,0)');
    g.fillStyle = sg; g.beginPath(); g.arc(240, 470, 150, 0, TAU); g.fill();
    g.fillStyle = '#ffe9b8'; g.beginPath(); g.arc(240, 470, 34, 0, TAU); g.fill();
    // early stars (fixed positions from seeded rng)
    for (let i = 0; i < 46; i++) {
      const x = rng.range(0, W), y = rng.range(0, 250), s = rng.range(0.6, 1.7);
      g.fillStyle = `rgba(255,240,220,${rng.range(0.25, 0.8).toFixed(2)})`;
      g.fillRect(x, y, s, s);
    }
    // drifting cloud bands (painted; parallax motion added in render)
    g.fillStyle = 'rgba(60,30,60,0.5)';
    for (let i = 0; i < 7; i++) {
      const y = rng.range(120, 420), w = rng.range(90, 240);
      g.beginPath(); g.ellipse(rng.range(0, W), y, w, rng.range(5, 13), 0, 0, TAU); g.fill();
    }
  });
  bgCity = mk(W + 240, 190, (g, w, h) => { // skyline strip (tiles horizontally)
    g.clearRect(0, 0, w, h);
    let x = 0;
    while (x < w) {
      const bw = rng.range(26, 64), bh = rng.range(40, 150);
      g.fillStyle = '#241330';
      g.fillRect(x, h - bh, bw, bh);
      // lit windows
      g.fillStyle = 'rgba(255,205,120,0.75)';
      for (let wy = h - bh + 6; wy < h - 8; wy += 11) {
        for (let wx = x + 4; wx < x + bw - 5; wx += 9) {
          if (rng.next() < 0.28) g.fillRect(wx, wy, 3.4, 4.6);
        }
      }
      if (rng.next() < 0.3) { // antenna
        g.strokeStyle = '#241330'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x + bw / 2, h - bh); g.lineTo(x + bw / 2, h - bh - rng.range(8, 22)); g.stroke();
      }
      x += bw + rng.range(2, 10);
    }
  });
  bgBank = mk(W + 160, 120, (g, w, h) => { // riverbank + rail line strip
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#1c0f22';
    g.beginPath(); g.moveTo(0, 40);
    for (let x = 0; x <= w; x += 20) g.lineTo(x, 40 + Math.sin(x * 0.05) * 6 + rng.range(-3, 3));
    g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    // railing posts
    g.strokeStyle = '#120818'; g.lineWidth = 3;
    for (let x = 8; x < w; x += 34) { g.beginPath(); g.moveTo(x, 44); g.lineTo(x, 26); g.stroke(); }
    g.beginPath(); g.moveTo(0, 28); g.lineTo(w, 28); g.stroke();
    // river shimmer band
    const gr = g.createLinearGradient(0, 60, 0, h);
    gr.addColorStop(0, 'rgba(255,150,90,0.35)'); gr.addColorStop(1, 'rgba(40,16,40,0.1)');
    g.fillStyle = gr; g.fillRect(0, 60, w, h - 60);
  });
}