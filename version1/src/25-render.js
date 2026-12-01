/* ============================================================
   RENDU  ·  projection perspective + textures procédurales HD
   ============================================================ */
const PRJ = { W: 800, H: 600, HF: 900, HOR: 300, ctx: null, camX: 0, camY: CH, sky: null, camYSmoothed: CH, texReady: false, fovBoost: 0 };

/* projection 3D simplifiée avec courbure d'horizon (world curvature) */
function pr(x, y, z) {
  const depth = z + FB;
  if (depth < .25) return null;
  const s = PRJ.HF / depth;
  const cx = PRJ.W * .5;
  const dx = (x - PRJ.camX) * s;
  // courbure du monde : l'horizon se creuse doucement vers le bas sur les côtés
  const curve = 0.05;
  const cy = PRJ.HOR + (PRJ.camY - y) * s + curve * (dx * dx) / Math.max(depth, 1);
  return { x: cx + dx, y: cy, s, d: depth };
}
function hex2rgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgb2hex(r, g, b) { return '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join(''); }
function shade(h, amt) { const [r, g, b] = hex2rgb(h); return amt > 0 ? rgb2hex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt) : rgb2hex(r * (1 + amt), g * (1 + amt), b * (1 + amt)); }
function mixHex(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return rgb2hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); }
function rgba(h, a) { const [r, g, b] = hex2rgb(h); return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }

/* ================= textures procédurales HD (canvas 512×512) ================= */
const TEX = {};
function makeTexture(size, draw) {
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const c = cv.getContext('2d');
  draw(c, size);
  return cv;
}
function initTextures() {
  if (PRJ.texReady) return;
  const size = 512;
  // tôle nervurée + rivets (trains, portes, toits)
  TEX.metal = makeTexture(size, (c, s) => {
    c.fillStyle = '#3a3f45'; c.fillRect(0, 0, s, s);
    c.strokeStyle = 'rgba(255,255,255,.07)'; c.lineWidth = 2;
    for (let i = 0; i < s; i += 22) { c.beginPath(); c.moveTo(0, i); c.lineTo(s, i); c.stroke(); }
    c.fillStyle = '#262a2f';
    for (let ry = 8; ry < s; ry += 44) {
      for (let rx = 8; rx < s; rx += 44) {
        c.beginPath(); c.arc(rx, ry, 2.5, 0, 7); c.fill();
        c.beginPath(); c.arc(rx + 22, ry + 22, 2.5, 0, 7); c.fill();
      }
    }
    const g = c.createLinearGradient(0, 0, s, s * .4);
    g.addColorStop(0, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s * .4);
  });
  // toit de train (panneaux métalliques)
  TEX.roof = makeTexture(size, (c, s) => {
    c.fillStyle = '#444a52'; c.fillRect(0, 0, s, s);
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 3;
    for (let i = 0; i <= s; i += 96) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, s); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 1;
    for (let i = 0; i <= s; i += 32) { c.beginPath(); c.moveTo(0, i); c.lineTo(s, i); c.stroke(); }
  });
  // vitre sombre réfléchissante
  TEX.glass = makeTexture(size, (c, s) => {
    const g = c.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, 'rgba(10,20,30,.75)'); g.addColorStop(.5, 'rgba(30,60,90,.55)'); g.addColorStop(1, 'rgba(10,20,30,.75)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s * .2, 0); c.lineTo(s * .85, s); c.stroke();
    c.beginPath(); c.moveTo(s * .8, 0); c.lineTo(s * .3, s); c.stroke();
  });
  // rail acier avec filet brillant
  TEX.rail = makeTexture(size, (c, s) => {
    c.fillStyle = '#2d3238'; c.fillRect(0, 0, s, s);
    c.fillStyle = '#6a7480'; c.fillRect(0, s * .38, s, s * .24);
    c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(0, s * .44, s, s * .12);
  });
  // traverse en bois avec veinures
  TEX.sleeper = makeTexture(size, (c, s) => {
    c.fillStyle = '#5d4037'; c.fillRect(0, 0, s, s);
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2;
    for (let i = 0; i < s; i += 11) { c.beginPath(); c.moveTo(0, i); c.lineTo(s, i + Math.sin(i * .13) * 2); c.stroke(); }
  });
  // ballast / gravier
  TEX.ballast = makeTexture(size, (c, s) => {
    c.fillStyle = '#8a7d6e'; c.fillRect(0, 0, s, s);
    c.fillStyle = 'rgba(0,0,0,.14)';
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * s, y = Math.random() * s, r = .6 + Math.random() * 2;
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    }
    c.fillStyle = 'rgba(255,255,255,.08)';
    for (let i = 0; i < 160; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      c.fillRect(x, y, .8 + Math.random(), .8 + Math.random());
    }
  });
  // béton / mur
  TEX.concrete = makeTexture(size, (c, s) => {
    c.fillStyle = '#aa9f8f'; c.fillRect(0, 0, s, s);
    c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 1.5;
    for (let i = 0; i < s; i += 72) { c.beginPath(); c.moveTo(0, i); c.lineTo(s, i); c.stroke(); c.beginPath(); c.moveTo(i, 0); c.lineTo(i, s); c.stroke(); }
  });
  PRJ.texReady = true;
}
function texPattern(ctx, name) {
  const t = TEX[name];
  if (!t) return null;
  return ctx.createPattern(t, 'repeat');
}

/* ================= initialisation canvas ================= */
function initCanvas() {
  const cv = G.cv;
  G.dpr = Math.min(2, window.devicePixelRatio || 1) * (state.settings.quality || 1);
  G.W = cv.clientWidth || window.innerWidth; G.H = cv.clientHeight || window.innerHeight;
  cv.width = Math.round(G.W * G.dpr); cv.height = Math.round(G.H * G.dpr);
  G.ctx = cv.getContext('2d');
  G.ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  PRJ.W = G.W; PRJ.H = G.H; PRJ.ctx = G.ctx;
  PRJ.HF = Math.min(G.H * 1.1, G.W * 1.35);
  PRJ.HOR = G.H * (G.W < G.H ? .44 : .47);
  initTextures();
}

/* ================= rendu principal ================= */
function render() {
  const c = G.ctx, W = G.W, H = G.H, pal = G.dest.pal;
  if (!c) return;
  c.save();
  if (G.shake > 0 && state.settings.shake) {
    c.translate(rnd(7, -7) * G.shake, rnd(5, -5) * G.shake);
  }
  PRJ.camX = G.p ? G.p.x * .42 : 0;
  // caméra verticale lissée : monte doucement sur les toits, redescend lentement au sol
  if (!PRJ.camYSmoothed) PRJ.camYSmoothed = CH;
  const targetCamY = CH + (G.p ? Math.min(G.p.y, 16) * .7 : 0);
  PRJ.camYSmoothed = lerp(PRJ.camYSmoothed, targetCamY, .18);
  PRJ.camY = PRJ.camYSmoothed;
  // FOV boost : plus la vitesse monte, plus le champ de vision s'ouvre (sensation de vitesse et de masse)
  const fov = clamp((G.speed - 26) / 22, 0, 1);
  PRJ.fovBoost = fov;
  PRJ.HF = Math.min(G.H * 1.1, G.W * 1.35) * (1 + fov * 0.18);
  // inclinaison caméra au changement de voie (roll)
  const rollCam = G.p ? (G.p.tilt || 0) : 0;
  if (rollCam) c.rotate(rollCam * 0.12);
  drawSky();
  drawGround();
  drawSideDecor();
  drawObjects();
  if (G.bots && G.bots.length) drawBots();
  if (G.p) {
    // ombre de contact dynamique projetée exactement sur currentGroundY (sol ou toit de train)
    const gy = G.currentGroundY != null ? G.currentGroundY : 0;
    const sh = pr(G.p.x, gy + .03, 0);
    if (sh) {
      const hgt = clamp(1 - gy / 7, .2, 1);
      const alpha = .42 * hgt * (1 - clamp(gy / 11, 0, .65));
      const rad = .5 * sh.s;
      const hg = c.createRadialGradient(sh.x, sh.y, 1, sh.x, sh.y, rad * 80);
      hg.addColorStop(0, 'rgba(0,0,0,' + alpha + ')');
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = hg;
      c.beginPath(); c.ellipse(sh.x, sh.y, rad * 55, rad * 20, 0, 0, 7); c.fill();
    }
    drawPlayer({ noShadow: true }); // l'ombre de contact est déjà dessinée ci-dessus
    drawChaser();
  }
  drawParticles();
  drawAmbientParticles();
  c.restore();
  drawSpeedLines();
  drawVignette();
}

/* ================= ciel & horizon courbé ================= */
function drawSky() {
  if (paintPanorama()) return;
  const c = G.ctx, W = G.W, H = G.H, pal = G.dest.pal;
  const g = c.createLinearGradient(0, 0, 0, PRJ.HOR + 40);
  g.addColorStop(0, pal.sky[0]); g.addColorStop(.6, pal.sky[1]); g.addColorStop(1, pal.sky[2]);
  c.fillStyle = g; c.fillRect(-20, -20, W + 40, PRJ.HOR + 60);
  // soleil / lune
  const sx = W * .5 - PRJ.camX * 6, sy = PRJ.HOR - H * .17;
  const rg = c.createRadialGradient(sx, sy, 2, sx, sy, H * .3);
  rg.addColorStop(0, rgba(pal.sun, .95)); rg.addColorStop(.12, rgba(pal.sun, .5)); rg.addColorStop(1, rgba(pal.sun, 0));
  c.fillStyle = rg; c.beginPath(); c.arc(sx, sy, H * .3, 0, 7); c.fill();
  c.fillStyle = rgba(pal.sun, .9); c.beginPath(); c.arc(sx, sy, H * .055, 0, 7); c.fill();
  // bande d'horizon avec brouillard de profondeur assorti au biome
  const hz = c.createLinearGradient(0, PRJ.HOR - H * .1, 0, PRJ.HOR + H * .05);
  hz.addColorStop(0, rgba(pal.haze, 0)); hz.addColorStop(.55, rgba(pal.haze, .9)); hz.addColorStop(1, rgba(pal.haze, 0));
  c.fillStyle = hz; c.fillRect(-20, PRJ.HOR - H * .1, W + 40, H * .15);
  // silhouette lointaine avec parallaxe de contenu (change à mesure qu'on avance)
  const seed = destIdx() * 37 + 11 + Math.floor((G.p ? G.p.z : 0) * 0.5);
  let r = seed; const rr = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const base = PRJ.HOR + 2;
  for (let layer = 0; layer < 2; layer++) {
    c.fillStyle = layer === 0 ? rgba(shade(pal.sky[1], -.25), .85) : rgba(shade(pal.sky[0], .07), .9);
    c.beginPath(); c.moveTo(-20, base);
    let x = -20; r = seed + layer * 9;
    while (x < W + 20) {
      const w = 40 + rr() * 90, h = (layer === 0 ? .06 : .12) * H * (.4 + rr());
      x += w * .5;
      c.lineTo(x, base - h * .55); c.lineTo(x + w * .5, base - h * .55);
      c.lineTo(x + w * .5, base - h); c.lineTo(x + w, base - h);
      c.lineTo(x + w, base); x += w * .5;
    }
    c.lineTo(W + 20, base + 4); c.lineTo(-20, base + 4); c.closePath(); c.fill();
  }
}
function destIdx() { return DESTINATIONS.findIndex(d => d.id === G.dest.id); }

function groundY(zRel) { return pr(0, 0, zRel); }

/* ================= sol texturé (ballast, traverses, rails) ================= */
function drawGround() {
  const c = G.ctx, W = G.W, H = G.H, pal = G.dest.pal;
  const p = G.p;
  // sol général avec brouillard de profondeur
  const gg = c.createLinearGradient(0, PRJ.HOR, 0, H);
  gg.addColorStop(0, shade(pal.ground2, -.18)); gg.addColorStop(1, shade(pal.ground, .04));
  c.fillStyle = gg; c.fillRect(-20, PRJ.HOR, W + 40, H - PRJ.HOR + 20);

  // lit de voie (ballast)
  const near = pr(-4.9, 0, -FB + 2), near2 = pr(4.9, 0, -FB + 2), far = pr(-4.9, 0, 190), far2 = pr(4.9, 0, 190);
  if (near && near2 && far && far2) {
    c.beginPath(); c.moveTo(near.x, near.y); c.lineTo(near2.x, near2.y); c.lineTo(far2.x, far2.y); c.lineTo(far.x, far.y); c.closePath();
    const pt = texPattern(c, 'ballast');
    if (pt) { c.fillStyle = pt; c.fill(); }
    else { c.fillStyle = pal.ground; c.fill(); }
  }
  paintStoneGround();
  // traverses sur chaque voie (texturées bois)
  const step = 2.45;
  const startZ = Math.floor(p.z / step) * step;
  for (let i = 45; i >= -3; i--) {
    const rel = startZ + i * step - p.z;
    if (rel < -FB + 2) continue;
    for (const lane of LANES) {
      const a = pr(lane - 1.11, .025, rel), b = pr(lane + 1.11, .025, rel), d = pr(lane + 1.11, .025, rel + .29), e = pr(lane - 1.11, .025, rel + .29);
      if (!a || !b || !d || !e) continue;
      const pt = texPattern(c, 'sleeper');
      c.fillStyle = pt || 'rgba(25,24,33,.58)';
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath(); c.fill();
    }
  }
  // rails en acier avec filet brillant
  for (const lx of LANES) {
    for (const off of [-.95, .95]) {
      const x = lx + off;
      const n = pr(x - .035, .12, -FB + 2), n2 = pr(x + .035, .12, -FB + 2);
      const f = pr(x - .035, .12, 170), f2 = pr(x + .035, .12, 170);
      if (!n || !n2 || !f || !f2) continue;
      const pt = texPattern(c, 'rail');
      c.fillStyle = pt || pal.rail;
      c.beginPath(); c.moveTo(n.x, n.y); c.lineTo(n2.x, n2.y); c.lineTo(f2.x, f2.y); c.lineTo(f.x, f.y); c.closePath(); c.fill();
      // filet brillant sur le dessus du rail (reflet directionnel)
      const br = c.createLinearGradient(n.x, n.y, f.x, f.y);
      br.addColorStop(0, 'rgba(255,255,255,.14)'); br.addColorStop(.4, 'rgba(255,255,255,.02)'); br.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = br;
      c.beginPath(); c.moveTo(n.x, n.y - 1.5 * n.s); c.lineTo(n2.x, n2.y - 1.5 * n2.s); c.lineTo(f2.x, f2.y - 1.5 * f2.s); c.lineTo(f.x, f.y - 1.5 * f.s); c.closePath(); c.fill();
    }
  }
  // bordures latérales
  for (const sgn of [-1, 1]) {
    const x = sgn * 5.1;
    const n0 = pr(x, 0, -FB + 2), n1 = pr(x, .55, -FB + 2), f0 = pr(x, 0, 190), f1 = pr(x, .55, 190);
    if (!n0 || !n1 || !f0 || !f1) continue;
    c.fillStyle = mixHex(pal.side2, pal.fog, .25);
    c.beginPath(); c.moveTo(n0.x, n0.y); c.lineTo(n1.x, n1.y); c.lineTo(f1.x, f1.y); c.lineTo(f0.x, f0.y); c.closePath(); c.fill();
  }
  // quais latéraux (bordures de quai en pierre)
  for (const sgn of [-1, 1]) {
    const x = sgn * 5.7;
    const n0 = pr(x, .06, -FB + 2), n1 = pr(x, .42, -FB + 2), f0 = pr(x, .06, 170), f1 = pr(x, .42, 170);
    if (!n0 || !n1 || !f0 || !f1) continue;
    c.fillStyle = mixHex(pal.side, pal.fog, .35);
    c.beginPath(); c.moveTo(n0.x, n0.y); c.lineTo(n1.x, n1.y); c.lineTo(f1.x, f1.y); c.lineTo(f0.x, f0.y); c.closePath(); c.fill();
    c.strokeStyle = rgba('#ffffff', .18); c.lineWidth = Math.max(1, 1.4 * n0.s / 60);
    c.beginPath(); c.moveTo(n1.x, n1.y); c.lineTo(f1.x, f1.y); c.stroke();
  }
  // feux de signalisation le long des voies (alternent rouge/vert)
  const sigSpacing = 44;
  const startSig = Math.floor(p.z / sigSpacing) * sigSpacing;
  for (let i = 3; i >= -1; i--) {
    const sz = startSig + i * sigSpacing, rel = sz - p.z;
    if (rel < -6 || rel > 130) continue;
    const green = (Math.floor(sz / sigSpacing) + i) % 3 === 0;
    for (const lx of [LANES[0] - 1.7, LANES[2] + 1.7]) {
      const q = pr(lx, 1.5, rel);
      if (!q) continue;
      c.fillStyle = green ? '#5fd6a0' : '#ff5f5f';
      c.beginPath(); c.arc(q.x, q.y - 12 * q.s / 60, Math.max(2, 4.5 * q.s / 60), 0, 7); c.fill();
      c.fillStyle = '#222';
      c.fillRect(q.x - 3 * q.s / 60, q.y - 17 * q.s / 60, 6 * q.s / 60, 12 * q.s / 60);
    }
  }
}

/* ================= décor latéral (3 couches de profondeur) ================= */
function drawSideDecor() {
  const c = G.ctx, pal = G.dest.pal, p = G.p;
  const spacing = 19;
  const start = Math.floor(p.z / spacing) * spacing;

  // --- Couche 3 / plan moyen : caténaires (poteaux + fils au-dessus des voies) ---
  const wireSpacing = 26;
  const startWire = Math.floor(p.z / wireSpacing) * wireSpacing;
  for (let i = 4; i >= -1; i--) {
    const wz = startWire + i * wireSpacing, rel = wz - p.z;
    if (rel < -6 || rel > 150) continue;
    const h = 5.4;
    for (const sgn of [-1, 1]) {
      const x = sgn * 6.4;
      const q = pr(x, h, rel);
      if (!q) continue;
      c.fillStyle = '#444';
      c.fillRect(q.x - 2, q.y - h * q.s, 4, h * q.s);
      c.fillStyle = '#777';
      c.fillRect(q.x - 10 * q.s / 60, q.y - h * q.s, 20 * q.s / 60, 3 * q.s / 60);
    }
    const qL = pr(-6.4, 5.1, rel), qR = pr(6.4, 5.1, rel);
    if (qL && qR) {
      c.strokeStyle = 'rgba(160,160,170,.45)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(qL.x, qL.y); c.lineTo(qR.x, qR.y); c.stroke();
    }
  }

  for (let i = 44; i >= -2; i--) {
    const wz = start + i * spacing, rel = wz - p.z;
    if (rel < -6 || rel > 200) continue;
    const sgn = (Math.floor(wz / spacing) % 2 === 0) ? -1 : 1;
    const seedR = Math.abs(Math.sin((Math.floor(wz / spacing) + (sgn > 0 ? 0 : 7)) * 12.9898) * 43758.5453) % 1;
    const x = sgn * (8.5 + seedR * 6);
    const h = 3 + seedR * 9;
    const w = 3.2 + seedR * 4;
    const kind = G.dest.decor;
    const col = mixHex(pal.side, pal.side2, seedR);

    if (kind === 'ruins') {
      const xpos = sgn * (7.8 + seedR * 3), high = 4.2 + seedR * 6;
      const torch = Math.abs(Math.floor(wz / spacing)) % 3 === 0;
      if (!paintProp(torch ? 'pillar' : 'spire', xpos, 0, high * (torch ? .32 : .61), high, rel)) paintSpire(xpos, h * .8, rel, col, pal.accent2);
      continue;
    }
    if (kind === 'forest') {
      const trunkH = h * .62;
      drawBoxW(x, 0, trunkH, wz, 1.2, 1.2, '#2a1f16', rel);
      const top = pr(x, trunkH, rel);
      if (top) {
        const u = top.s / 90;
        for (let k = 0; k < 3; k++) {
          const dy = (18 + k * 20) * u, rx = (52 - k * 12) * u, ry = (26 - k * 5) * u;
          c.fillStyle = mixHex(pal.accent, pal.side, .25 + k * .12);
          c.globalAlpha = .92;
          c.beginPath(); c.ellipse(top.x + Math.sin(k * 2 + seedR * 6) * 10 * u, top.y - dy, rx, ry, 0, 0, 7); c.fill();
        }
        c.globalAlpha = 1;
        c.fillStyle = rgba(pal.particle, .18);
        c.beginPath(); c.ellipse(top.x, top.y - 34 * u, 44 * u, 22 * u, 0, 0, 7); c.fill();
      }
      continue;
    }
    if (kind === 'dunes') {
      drawBoxW(x, 0, h * .35, wz, w, w, col, rel);
      const top = pr(x, h * .35, rel);
      if (top) {
        c.fillStyle = rgba(pal.accent, .18 + seedR * .2);
        c.beginPath(); c.ellipse(top.x, top.y, 55 * top.s / 90, 14 * top.s / 90, 0, 0, 7); c.fill();
      }
      continue;
    }
    // bâtiments / ruines (murs béton texturés)
    drawBoxW(x, 0, h, wz, w, w * .8, col, rel);
    if (kind === 'ruins') {
      const top = pr(x, h, rel);
      if (top) {
        c.fillStyle = mixHex(pal.side, pal.accent, .35);
        for (let k = -1; k <= 1; k++) c.fillRect(top.x + k * 14 * top.s / 90 - 4 * top.s / 90, top.y - 26 * top.s / 90, 8 * top.s / 90, 26 * top.s / 90);
      }
    }
    if (kind === 'city' || kind === 'vegas') {
      const cvn = pr(x, 0, rel);
      if (cvn) {
        const s = cvn.s;
        const ww = w * s, hh = h * s;
        const cols = Math.max(2, Math.round(w / 1.6));
        const rows = Math.max(2, Math.round(h / 1.7));
        for (let cx = 0; cx < cols; cx++) for (let cy = 0; cy < rows; cy++) {
          if (Math.sin((cx * 7 + cy * 13 + wz) * 1.7) < .1) continue;
          const on = Math.sin(G.clock * .8 + cx * 3 + cy * 5 + wz) > -.4;
          c.fillStyle = on ? rgba(pal.accent, .75) : rgba(pal.accent2, .25);
          c.fillRect(cvn.x - ww * .38 + cx * (ww * .76 / cols), cvn.y - hh * .92 + cy * (hh * .84 / rows), Math.max(1, ww * .76 / cols * .5), Math.max(1, hh * .84 / rows * .45));
        }
      }
    }
    if (kind === 'canal') {
      const top = pr(x, h, rel);
      if (top) { c.fillStyle = rgba(pal.accent, .5); c.fillRect(top.x - 12 * top.s / 90, top.y, 24 * top.s / 90, 8 * top.s / 90); }
    }
  }
}
function drawBoxW(x, y0, y1, z, w, d, col, rel) {
  const c = G.ctx;
  const zn = z - d / 2 - G.p.z, zf = z + d / 2 - G.p.z;
  if (zf + FB < 1) return;
  const nz = Math.max(zn, -FB + 1), fz = Math.max(zf, -FB + 1);
  const A = pr(x - w / 2, y1, nz), B = pr(x + w / 2, y1, nz), C = pr(x + w / 2, y1, fz), D = pr(x - w / 2, y1, fz);
  const a = pr(x - w / 2, y0, nz), b = pr(x + w / 2, y0, nz);
  if (!A || !B || !C || !D || !a || !b) return;
  const fogT = clamp((nz + FB) / 120, 0, .85);
  const top = mixHex(shade(col, .18), G.dest.pal.fog, fogT);
  const front = mixHex(col, G.dest.pal.fog, fogT);
  const side = mixHex(shade(col, -.25), G.dest.pal.fog, fogT);
  c.fillStyle = front; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(B.x, B.y); c.lineTo(A.x, A.y); c.closePath(); c.fill();
  if (PRJ.camX < x - w / 2) { c.fillStyle = side; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(A.x, A.y); c.lineTo(D.x, D.y); c.lineTo(pr(x - w / 2, y0, fz).x, pr(x - w / 2, y0, fz).y); c.closePath(); c.fill(); }
  else if (PRJ.camX > x + w / 2) { c.fillStyle = side; const e = pr(x + w / 2, y0, fz); c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(B.x, B.y); c.lineTo(C.x, C.y); c.lineTo(e.x, e.y); c.closePath(); c.fill(); }
  c.fillStyle = top; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.lineTo(C.x, C.y); c.lineTo(D.x, D.y); c.closePath(); c.fill();
}

/* ================= objets du monde ================= */
function drawObjects() {
  const p = G.p;
  const list = G.objs.filter(o => (o.z - p.z) > -o.d / 2 - 4).sort((a, b) => (b.z - b.d / 2) - (a.z - a.d / 2));
  for (const o of list) {
    const rel = o.z - p.z;
    if (rel > 210) continue;
    if (o.pick) drawPickup(o, rel); else drawObstacle(o, rel);
  }
}
function objCols(o) {
  const base = G.dest.obstacle || G.dest.pal.obstacle || ['#8a7355', '#6b563d'];
  switch (o.style) {
    case 'train': return G.dest.train || ['#8c5b3c', '#b07a4f', '#5b3a27'];
    case 'barrier': return ['#d9a13a', '#ffcf6b', '#8a6420'];
    case 'gate': return ['#7a8494', '#c3ccd8', '#4a5260'];
    case 'pillar': return [base[0], shade(base[0], .18), base[1]];
    case 'ramp': return ['#5a7a5a', '#8fc08f', '#3a523a'];
    case 'platform': return [shade(base[0], .05), shade(base[0], .3), base[1]];
    case 'pad': return ['#2fa6a6', '#7ff0e0', '#186060'];
    case 'vine': return ['#2f6a3a', '#68c070', '#1a3f22'];
    case 'crate': return ['#8a6a3a', '#c09a5a', '#5a4423'];
    default: return [base[0], shade(base[0], .2), base[1]];
  }
}

/* ---------- phares d'un train (cône de lumière + projecteurs) ---------- */
function drawTrainHeadlights(c, o, x0, x1, y0, y1, nz, fz, fogT, fogc) {
  const cF = mixHex(objCols(o)[0], fogc, fogT);
  const A = pr(x0, y1, nz), B = pr(x1, y1, nz), C = pr(x1, y1, fz), D = pr(x0, y1, fz);
  const a = pr(x0, y0, nz), b = pr(x1, y0, nz);
  const front = (A && B && a && b) ? (A.x + B.x) / 2 : (x0 + x1) / 2;
  const fony = (A && B) ? (A.y + B.y) / 2 : 0;
  const vis = A && B && C && D;
  const spread = 36;
  // cône de lumière qui balaye le sol devant le train (vers la caméra / joueur)
  if (vis) {
    const lg = c.createLinearGradient(front, fony + 10, front, fony + H * .6);
    lg.addColorStop(0, 'rgba(255,220,150,.35)');
    lg.addColorStop(.45, 'rgba(255,200,100,.06)');
    lg.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = lg;
    c.beginPath(); c.moveTo(front - spread, fony + 8); c.lineTo(front + spread, fony + 8); c.lineTo(front + spread * 1.6, H + 60); c.lineTo(front - spread * 1.6, H + 60); c.closePath(); c.fill();
  }
  // deux projecteurs sur la face avant
  for (const sx of [-.43, .43]) {
    const q = pr(o.x + sx * .9, y1 + .12, nz);
    if (!q) continue;
    const r = Math.max(3, 9 * q.s / 60);
    const hg = c.createRadialGradient(q.x, q.y, 1, q.x, q.y, r * 5);
    hg.addColorStop(0, 'rgba(255,230,160,.95)');
    hg.addColorStop(.35, 'rgba(255,180,60,.45)');
    hg.addColorStop(1, 'rgba(255,120,20,0)');
    c.fillStyle = hg;
    c.beginPath(); c.arc(q.x, q.y, r * 5, 0, 7); c.fill();
    c.fillStyle = '#fffdf0';
    c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.fill();
  }
}

/* ---------- dessin d'un obstacle ---------- */
function drawObstacle(o, rel) {
  const c = G.ctx, p = G.p;
  const cols = objCols(o);
  const fogT = clamp((rel + FB - 12) / 90, 0, .72);
  const fogc = G.dest.pal.fog;
  const cF = mixHex(cols[0], fogc, fogT), cT = mixHex(cols[1], fogc, fogT), cS = mixHex(cols[2], fogc, fogT);
  const mystery = G.mystery && rel > 34 && !o.reveal;
  if (G.mystery && rel <= 34) o.reveal = true;

  c.save();
  if (mystery) { c.globalAlpha = .22 + .12 * Math.sin(G.clock * 4 + o.seed); }
  if (G.invuln > 0 && rel < 20 && !o.pick) c.globalAlpha *= .8;

  const zn = o.z - o.d / 2 - p.z, zf = o.z + o.d / 2 - p.z;
  if (zf < -FB + 2.6) { c.restore(); return; }
  const nz = Math.max(zn, -FB + 2.6), fz = Math.max(zf, -FB + 2.6);
  const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2, y0 = o.y0 || 0, y1 = y0 + o.h;
  const area = o.w * Math.max(1, o.d);

  if ((o.style === 'barrier' || o.style === 'gate') && G.dest.decor === 'ruins' &&
      paintProp(o.style === 'gate' ? 'arch' : 'barricade', o.x, 0, o.w, y1, nz)) {
    c.restore(); return;
  }
  if (o.style === 'ramp') {
    const A = pr(x0, 0, nz), B = pr(x1, 0, nz), C = pr(x1, o.h, fz), D = pr(x0, o.h, fz);
    const E = pr(x0, 0, fz), F = pr(x1, 0, fz);
    if (!A || !B || !C || !D) return c.restore();
    c.fillStyle = cS; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(D.x, D.y); c.lineTo(E ? E.x : D.x, E ? E.y : D.y); c.closePath(); c.fill();
    c.fillStyle = cF; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.lineTo(B.x, B.y - 3); c.closePath(); c.fill();
    c.fillStyle = cT; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.lineTo(C.x, C.y); c.lineTo(D.x, D.y); c.closePath(); c.fill();
    c.strokeStyle = rgba('#ffffff', .5); c.lineWidth = Math.max(1, 2.4 * (A.s / 60));
    for (let k = 1; k <= 4; k++) {
      const t = k / 5;
      const za = lerp(nz, fz, t);
      const l = pr(x0 + .2, o.h * t, za), r2 = pr(x1 - .2, o.h * t, za);
      if (l && r2) { c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(r2.x, r2.y); c.stroke(); }
    }
    c.restore();
    return;
  }

  if (o.style === 'train') {
    // corps du train avec éclairage directionnel par face (PBR-like stylisé)
    boxFaces(x0, x1, y0, y1, nz, fz, cF, cT, cS, fogT);
    // bandeau vitres sur le côté visible (verre teinté réfléchissant)
    const sideX = (PRJ.camX < o.x) ? x0 : x1;
    const A = pr(sideX, y1 * .62, nz), B = pr(sideX, y1 * .62, fz);
    if (A && B && rel < 60) {
      const pt = texPattern(c, 'glass');
      if (pt) {
        c.save();
        c.fillStyle = pt;
        c.globalAlpha *= .5;
        c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.lineTo(pr(sideX, y1 * .38, fz).x, pr(sideX, y1 * .38, fz).y); c.lineTo(pr(sideX, y1 * .38, nz).x, pr(sideX, y1 * .38, nz).y); c.closePath(); c.fill();
        c.restore();
      } else {
        c.strokeStyle = mixHex('#8fd8ff', fogc, fogT); c.globalAlpha *= .55;
        c.lineWidth = Math.min(11, Math.max(1, 7 * A.s / 60));
        c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.stroke();
        c.globalAlpha /= .55;
      }
    }
    // toit clair avec texture
    const T0 = pr(x0, y1, nz), T1 = pr(x1, y1, nz), T2 = pr(x1, y1, fz), T3 = pr(x0, y1, fz);
    if (T0 && T1 && T2 && T3) {
      const pt = texPattern(c, 'roof');
      c.fillStyle = pt || rgba(shade((G.dest.train || ['#8c5b3c', '#b07a4f'])[1], .25), .5);
      c.beginPath(); c.moveTo(T0.x, T0.y + 1); c.lineTo(T1.x, T1.y + 1); c.lineTo(T2.x, T2.y + 1); c.lineTo(T3.x, T3.y + 1); c.closePath(); c.fill();
      // panneaux de toit
      if (rel < 70) {
        c.strokeStyle = rgba(shade((G.dest.train || ['#8c5b3c'])[0], -.25), .5);
        c.lineWidth = Math.max(1, 2 * T0.s / 90);
        for (let k = 1; k < 7; k++) {
          const zz = (o.z - o.d / 2 - p.z) + (o.d / 7) * k;
          const l = pr(x0 + .12, y1, zz), r2 = pr(x1 - .12, y1, zz);
          if (l && r2) { c.beginPath(); c.moveTo(l.x, l.y); c.lineTo(r2.x, r2.y); c.stroke(); }
        }
      }
      // rails de toit
      c.strokeStyle = rgba('#000', .22); c.lineWidth = Math.max(1, 2 * T0.s / 60);
      const l1 = pr(x0 + .3, y1, nz), l2 = pr(x0 + .3, y1, fz), r1 = pr(x1 - .3, y1, nz), r2 = pr(x1 - .3, y1, fz);
      if (l1 && l2 && r1 && r2) {
        c.beginPath(); c.moveTo(l1.x, l1.y); c.lineTo(l2.x, l2.y); c.moveTo(r1.x, r1.y); c.lineTo(r2.x, r2.y); c.stroke();
      }
    }
    // face avant : phares (allumés si train mobile à son trigger, ou train de face)
    if (zn > -FB + 2 && rel < 100) {
      const centre = pr(o.x, y1, nz);
      const w = o.w * centre.s, h = o.h * centre.s;
      c.save(); c.translate(centre.x, centre.y); c.scale(w, h);
      c.fillStyle = mixHex('#182331', fogc, fogT);
      c.beginPath(); c.moveTo(-.43, .14); c.lineTo(.43, .14); c.lineTo(.34, .44); c.lineTo(-.34, .44); c.closePath(); c.fill();
      c.fillStyle = mixHex('#84b8c2', fogc, fogT); c.fillRect(-.35, .17, .7, .027);
      c.fillStyle = cS; c.fillRect(-.023, .14, .046, .30);
      c.fillStyle = '#24232c'; c.fillRect(-.46, .60, .92, .16);
      c.fillStyle = o.oncoming ? '#ff6434' : '#ffd699';
      c.fillRect(-.43, .62, .22, .043); c.fillRect(.21, .62, .22, .043);
      c.fillStyle = '#e99c54';
      for (let k = 0; k < 4; k++) c.fillRect(-.25 + k * .15, .83, .08, .032);
      c.restore();
      // phares lumineux (train mobile ou oncoming)
      if (o.headlights || o.oncoming) drawTrainHeadlights(c, o, x0, x1, y0, y1, nz, fz, fogT, fogc);
    }
    // roues du train (sensation de masse et de réel sur les rails)
    for (const wx of [-.8, -.25, .25, .8]) {
      const wh = pr(o.x + wx, y0 - .16, nz);
      const wf = pr(o.x + wx, y0 - .16, fz);
      if (!wh || !wf) continue;
      c.fillStyle = '#1a1a1a';
      c.beginPath(); c.arc(wh.x, wh.y, Math.max(2, 4.5 * wh.s / 60), 0, 7); c.fill();
      c.beginPath(); c.arc(wf.x, wf.y, Math.max(2, 4.5 * wf.s / 60), 0, 7); c.fill();
      c.fillStyle = '#555';
      c.beginPath(); c.arc(wh.x, wh.y, Math.max(1, 1.6 * wh.s / 60), 0, 7); c.fill();
    }
    c.restore(); return;
  }

  if (o.style === 'gate') {
    boxFaces(x0, x0 + .22, 0, y1, nz, fz, cF, cT, cS, fogT);
    const m2 = pr(x1, 0, nz);
    boxFaces(x1 - .22, x1, 0, y1, nz, fz, cF, cT, cS, fogT);
    boxFaces(x0, x1, y0, y1, nz, fz, shade(cF, .1), cT, cS, fogT);
    const b = pr(o.x, y0, nz);
    if (b) {
      c.fillStyle = rgba('#ff5f5f', .8);
      c.font = 'bold ' + Math.max(9, 15 * b.s / 60) + 'px ' + getComputedStyle(document.body).fontFamily;
      c.textAlign = 'center'; c.fillText('▼', b.x, b.y - 3);
    }
    c.restore(); return;
  }
  if (o.style === 'lava') {
    const a = pr(x0, .04, nz), b = pr(x1, .04, nz), c2 = pr(x1, .04, fz), d2 = pr(x0, .04, fz);
    if (a && b && c2 && d2) {
      const lg = c.createLinearGradient(0, a.y, 0, d2.y);
      lg.addColorStop(0, '#a32407'); lg.addColorStop(1, '#ff7a1a');
      c.fillStyle = lg;
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(c2.x, c2.y); c.lineTo(d2.x, d2.y); c.closePath(); c.fill();
      c.globalAlpha *= .55;
      for (let k = 0; k < 5; k++) {
        const t = ((G.clock * .35 + k * .21) % 1);
        const zz = lerp(nz, fz, t);
        const q = pr(o.x + Math.sin(k * 3 + G.clock * 2) * .7, .05, zz);
        if (q) { c.fillStyle = '#ffd166'; c.beginPath(); c.arc(q.x, q.y, Math.max(1.5, 9 * q.s / 140), 0, 7); c.fill(); }
      }
      c.globalAlpha /= .55;
    }
    c.restore(); return;
  }
  if (o.style === 'pad') {
    boxFaces(x0, x1, 0, y1, nz, fz, cF, cT, cS, fogT);
    const b = pr(o.x, y1 + .05, nz);
    if (b) {
      c.strokeStyle = rgba('#7ff0e0', .9); c.lineWidth = Math.max(1, 2.2 * b.s / 60);
      for (let k = 1; k <= 3; k++) {
        const yy = b.y - k * 5 * b.s / 60;
        c.beginPath(); c.moveTo(b.x - 16 * b.s / 60, yy); c.lineTo(b.x, yy - 6 * b.s / 60); c.lineTo(b.x + 16 * b.s / 60, yy); c.stroke();
      }
    }
    c.restore(); return;
  }
  if (o.style === 'vine') {
    boxFaces(x0, x1, 0, y1, nz, fz, cF, cT, cS, fogT);
    const b = pr(o.x, y1, nz);
    if (b) {
      c.strokeStyle = rgba('#8fe08f', .8); c.lineWidth = Math.max(1, 2 * b.s / 60);
      for (let k = 0; k < 5; k++) {
        const xx = b.x - 20 * b.s / 60 + k * 10 * b.s / 60;
        c.beginPath(); c.moveTo(xx, b.y); c.quadraticCurveTo(xx + 6, b.y - 14 * b.s / 60, xx - 3, b.y - 22 * b.s / 60); c.stroke();
      }
    }
    c.restore(); return;
  }
  // défaut : barricade, pilier, caisse, plateforme (murs béton texturés)
  if (o.style === 'platform' || o.style === 'pillar' || o.style === 'crate') {
    const pt = texPattern(c, o.style === 'platform' ? 'concrete' : (o.style === 'crate' ? 'sleeper' : 'concrete'));
    if (pt) {
      const zn2 = o.z - o.d / 2 - p.z, zf2 = o.z + o.d / 2 - p.z;
      const nz2 = Math.max(zn2, -FB + 2.6), fz2 = Math.max(zf2, -FB + 2.6);
      const A2 = pr(x0, y1, nz2), B2 = pr(x1, y1, nz2), C2 = pr(x1, y1, fz2), D2 = pr(x0, y1, fz2);
      const a2 = pr(x0, y0, nz2), b2 = pr(x1, y0, nz2);
      if (A2 && B2 && C2 && D2 && a2 && b2) {
        c.fillStyle = pt;
        c.beginPath(); c.moveTo(a2.x, a2.y); c.lineTo(b2.x, b2.y); c.lineTo(B2.x, B2.y); c.lineTo(A2.x, A2.y); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(A2.x, A2.y); c.lineTo(B2.x, B2.y); c.lineTo(C2.x, C2.y); c.lineTo(D2.x, D2.y); c.closePath(); c.fill();
      }
    } else {
      boxFaces(x0, x1, y0, y1, nz, fz, cF, cT, cS, fogT);
    }
  } else {
    boxFaces(x0, x1, y0, y1, nz, fz, cF, cT, cS, fogT);
  }
  if (o.style === 'barrier') {
    const q = pr(o.x, y1 * .72, nz);
    if (q) {
      c.fillStyle = rgba('#1a1208', .55);
      const w = Math.max(3, o.w * q.s * .8), h = Math.max(2, .18 * q.s);
      for (let k = -1; k <= 1; k += 2) c.fillRect(q.x + k * w * .22 - w * .1, q.y - h / 2, w * .2, h);
      c.fillStyle = rgba('#fff3c4', .8); c.fillRect(q.x - w / 2, q.y - h / 2, w, h * .28);
    }
  }
  if (o.style === 'pillar' || o.style === 'platform') {
    const q = pr(o.x, y1, nz);
    if (q) {
      c.fillStyle = rgba(G.dest.pal.accent, .35);
      c.fillRect(q.x - 6 * q.s / 60, q.y, 12 * q.s / 60, Math.max(2, 4 * q.s / 60));
    }
  }
  c.restore();
}

/* ---------- faces d'une boîte avec éclairage directionnel par face ---------- */
function boxFaces(x0, x1, y0, y1, nz, fz, cF, cT, cS, fogT) {
  const c = G.ctx;
  if (fz + FB < 3 || nz + FB < 1.2) return;
  const A = pr(x0, y1, nz), B = pr(x1, y1, nz), C = pr(x1, y1, fz), D = pr(x0, y1, fz);
  const a = pr(x0, y0, nz), b = pr(x1, y0, nz);
  const e = pr(x0, y0, fz), f = pr(x1, y0, fz);
  if (!A || !B || !C || !D || !a || !b) return;
  // face avant : pleine (face à la lumière)
  c.fillStyle = cF; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(B.x, B.y); c.lineTo(A.x, A.y); c.closePath(); c.fill();
  // côtés : plus sombres (ombre portée)
  if (PRJ.camX < x0 && e) { c.fillStyle = cS; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(A.x, A.y); c.lineTo(D.x, D.y); c.lineTo(e.x, e.y); c.closePath(); c.fill(); }
  else if (PRJ.camX > x1 && f) { c.fillStyle = cS; c.beginPath(); c.moveTo(b.x, b.y); c.lineTo(B.x, B.y); c.lineTo(C.x, C.y); c.lineTo(f.x, f.y); c.closePath(); c.fill(); }
  // dessus : plus clair (reflet du soleil)
  c.fillStyle = cT; c.beginPath(); c.moveTo(A.x, A.y); c.lineTo(B.x, B.y); c.lineTo(C.x, C.y); c.lineTo(D.x, D.y); c.closePath(); c.fill();
}

/* ================= pickups (inchangés) ================= */
function drawPickup(o, rel) {
  const c = G.ctx, p = G.p;
  const q = pr(o.x, o.y, rel);
  if (!q) return;
  const s = q.s;
  const bob = Math.sin(G.clock * 3 + o.seed) * .12;
  const qq = pr(o.x, o.y + bob, rel);
  const r = Math.max(2, (o.type === 'coin' ? .235 : .20) * s);
  const fade = clamp((rel + 6) / 8, 0, 1);
  c.save(); c.globalAlpha *= fade;
  const spin = Math.abs(Math.cos(G.clock * 3 + o.seed));
  switch (o.type) {
    case 'coin': {
      c.fillStyle = '#ffbc55';
      c.beginPath(); c.ellipse(qq.x, qq.y, r * (.35 + .65 * spin), r, 0, 0, 7); c.fill();
      c.fillStyle = '#c89b4a';
      c.beginPath(); c.ellipse(qq.x, qq.y, r * (.2 + .38 * spin), r * .58, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,250,225,.9)'; c.lineWidth = Math.max(.6, r * .14);
      c.beginPath(); c.ellipse(qq.x, qq.y, r * (.35 + .65 * spin), r, 0, 0, 7); c.stroke();
      c.globalAlpha *= .55; c.fillStyle = '#fff6dd';
      c.beginPath(); c.ellipse(qq.x - r * .2 * spin, qq.y - r * .3, Math.max(1, r * .16), Math.max(1, r * .3), 0, 0, 7); c.fill();
      c.globalAlpha /= .55;
      break;
    }
    case 'key': {
      c.fillStyle = '#7fd9ff';
      c.beginPath(); c.arc(qq.x, qq.y - r * .3, r * .48, 0, 7); c.fill();
      c.fillRect(qq.x - r * .1, qq.y - r * .1, r * .2, r * .9);
      c.fillRect(qq.x, qq.y + r * .4, r * .38, r * .16);
      c.shadowColor = '#7fd9ff'; c.shadowBlur = 12;
      c.beginPath(); c.arc(qq.x, qq.y - r * .3, r * .3, 0, 7); c.fill();
      break;
    }
    case 'hunt': {
      c.fillStyle = '#c39bff'; c.shadowColor = '#c39bff'; c.shadowBlur = 14;
      starPath(c, qq.x, qq.y, 5, r * .85, r * .38); c.fill();
      break;
    }
    case 'token': {
      c.fillStyle = '#ffb454'; c.shadowColor = '#ffb454'; c.shadowBlur = 12;
      c.beginPath(); c.arc(qq.x, qq.y, r * .8, 0, 7); c.fill();
      c.fillStyle = '#241604'; c.font = 'bold ' + Math.max(6, r * .9) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('R', qq.x, qq.y + 1);
      break;
    }
    case 'letter': {
      c.fillStyle = 'rgba(20,26,32,.9)'; c.strokeStyle = '#e5c07b'; c.lineWidth = Math.max(1, r * .14);
      roundRect(c, qq.x - r * .8, qq.y - r * .8, r * 1.6, r * 1.6, r * .3); c.fill(); c.stroke();
      c.fillStyle = '#f6dfae'; c.font = 'bold ' + Math.max(7, r * 1.1) + 'px ' + 'Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(o.ch || '?', qq.x, qq.y + 1);
      break;
    }
    case 'box': {
      const col = o.kind === 'super' ? '#ffd166' : o.kind === 'token' ? '#ffb454' : '#9fe0ff';
      c.fillStyle = 'rgba(16,20,26,.92)'; c.strokeStyle = col; c.lineWidth = Math.max(1, r * .16);
      roundRect(c, qq.x - r * .95, qq.y - r * .85, r * 1.9, r * 1.7, r * .26); c.fill(); c.stroke();
      c.fillStyle = col; c.font = 'bold ' + Math.max(7, r * 1.0) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('?', qq.x, qq.y);
      break;
    }
    case 'board': {
      c.fillStyle = '#e5c07b'; c.shadowColor = '#e5c07b'; c.shadowBlur = 10;
      roundRect(c, qq.x - r, qq.y - r * .22, r * 2, r * .44, r * .2); c.fill();
      c.shadowBlur = 0;
      c.fillStyle = '#2a1e10';
      c.beginPath(); c.arc(qq.x - r * .55, qq.y + r * .42, r * .16, 0, 7); c.fill();
      c.beginPath(); c.arc(qq.x + r * .55, qq.y + r * .42, r * .16, 0, 7); c.fill();
      break;
    }
    case 'power': {
      const map = { magnet: '#9fe0ff', x2: '#f6dfae', wing: '#c7f0ff', sneaker: '#ffd479', pogo: '#ffa8e0', shield: '#5fd6a0' };
      const col = map[o.power] || '#fff';
      c.fillStyle = 'rgba(12,16,20,.85)'; c.strokeStyle = col; c.lineWidth = Math.max(1, r * .16);
      roundRect(c, qq.x - r * .85, qq.y - r * .85, r * 1.7, r * 1.7, r * .42); c.fill(); c.stroke();
      c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 12;
      const g = { magnet: 'M', x2: '×2', wing: 'W', sneaker: 'S', pogo: 'P', shield: 'S' }[o.power] || '?';
      c.font = 'bold ' + Math.max(7, r * .95) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(g, qq.x, qq.y + 1);
      break;
    }
    case 'warning': {
      c.fillStyle = 'rgba(255,90,90,.85)'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center';
      c.fillText('!', qq.x, qq.y);
      break;
    }
  }
  c.restore();
}
function starPath(c, x, y, n, R, r) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (Math.PI / n) * i - Math.PI / 2, rr = i % 2 ? r : R;
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.closePath();
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/* ================= coureur (sans ombre propre, gérée par render sur groundY) ================= */
function drawPlayer(o) {
  const p = G.p;
  const ch = charById(G.rule.team && G.team ? G.team[G.teamIndex].id : G.runnerId);
  const outfitId = state.outfit[ch.id] || 'default';
  const outfit = (OUTFITS[ch.id] || []).find(o => o.id === outfitId);
  const cols = Object.assign({}, ch.col, outfit && outfit.col ? outfit.col : {});
  let pose = 'run';
  if (p.roll > 0) pose = 'roll';
  else if (!p.grounded) pose = G.glide > 0 ? 'glide' : 'jump';
  if (G.boardT > 0 && pose !== 'roll') pose = 'board';
  drawRunner({
    charId: ch.id, outfit: outfitId, surface: supportAt(p.x, p.z, p.y), x: p.x, y: p.y, z: p.z, colors: cols, head: ch.head, pose,
    phase: p.phase, tilt: p.tilt || 0, facing: 1,
    board: G.boardT > 0 ? boardById(G.boardId) : null,
    glow: G.invuln > 0 ? '#ffffff' : (G.shield > 0 ? '#5fd6a0' : null),
    scale: 1, alpha: 1, stumble: p.stumbleT > 0, noShadow: true
  });
}
function drawChaser() {
  const gap = G.chaser;
  if (gap >= 8 || G.state === 'over') return;
  const prox = clamp((8 - gap) / 8, 0, 1);
  const alpha = clamp(prox * 2.2, 0, 1);
  const rel = -1.15;
  const scale = 0.9 + prox * .75;
  const phase = G.clock * 9.5;
  const ox = -0.95 - prox * .15;
  drawRunner({
    x: G.p.x + ox + Math.sin(G.clock * 3) * .12, y: Math.max(0, G.p.y * .55), z: G.p.z + rel,
    colors: { armor: '#43211f', trim: '#c9a227', skin: '#c08a62', cape: '#8a1f1f', glow: '#ff5f5f' },
    head: 'cap', pose: 'run', phase, tilt: 0, facing: 1, scale, alpha, isGuard: true, noShadow: true
  });
  drawDog(G.p.x + ox - .85, G.p.z + rel - .35, phase, alpha * .95);
}
function drawDog(x, z, phase, alpha) {
  const c = G.ctx;
  const y = 0;
  const base = pr(x, y + .5, z - G.p.z);
  if (!base) return;
  const s = base.s;
  c.save(); c.globalAlpha = alpha;
  c.strokeStyle = '#6b4a2a'; c.lineWidth = Math.max(1.5, .1 * s); c.lineCap = 'round';
  const b1 = pr(x - .3, y + .62, z - G.p.z), b2 = pr(x + .3, y + .62, z - G.p.z);
  const hd = pr(x - .42, y + .8, z - G.p.z);
  const tl = pr(x + .38, y + .8, z - G.p.z);
  if (b1 && b2 && hd && tl) {
    c.fillStyle = '#7a5530';
    c.beginPath(); c.ellipse(base.x, base.y, .38 * s, .2 * s, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(hd.x, hd.y, .13 * s, 0, 7); c.fill();
    c.beginPath(); c.moveTo(tl.x, tl.y); c.lineTo(tl.x + .18 * s, tl.y - .22 * s); c.stroke();
    for (let i = 0; i < 4; i++) {
      const sx = x - .26 + (i % 2) * .5, ph = phase + i * 1.6;
      const foot = pr(sx + Math.sin(ph) * .12, y, z - G.p.z + Math.cos(ph) * .1);
      const hip = pr(sx, y + .42, z - G.p.z);
      if (foot && hip) { c.beginPath(); c.moveTo(hip.x, hip.y); c.lineTo(foot.x, foot.y); c.stroke(); }
    }
  }
  c.restore();
}

/* rig procédural : joints en repère local (x droite, y haut, z avant) */
function rigJoints(pose, phase, t) {
  const J = {};
  const bob = pose === 'run' ? Math.abs(Math.sin(phase)) * .045 : 0;
  J.pelvis = [0, .96 + bob, 0];
  J.chest = [0, 1.34 + bob, .03];
  J.neck = [0, 1.52 + bob, .02];
  J.head = [0, 1.64 + bob, .03];
  const L1 = .48, L2 = .44, A1 = .31, A2 = .3;

  if (pose === 'roll') {
    const curl = t || 0;
    J.pelvis = [0, .5, 0];
    J.chest = [0, .74, .18];
    J.neck = [0, .82, .32];
    J.head = [0, .86, .42];
    J.hipL = [-.11, .5, 0]; J.hipR = [.11, .5, 0];
    J.kneeL = [-.14, .58, .32]; J.kneeR = [.14, .58, .3];
    J.footL = [-.13, .4, .52]; J.footR = [.13, .42, .5];
    J.shoL = [-.2, .72, .14]; J.shoR = [.2, .72, .14];
    J.elmL = [-.2, .55, .3]; J.elmR = [.2, .55, .3];
    J.handL = [-.18, .46, .44]; J.handR = [.18, .46, .44];
    return J;
  }
  if (pose === 'board') {
    J.hipL = [-.13, .74, .06]; J.hipR = [.13, .74, -.06];
    J.kneeL = [-.19, .44, .18]; J.kneeR = [.19, .44, -.14];
    J.footL = [-.24, .16, .2]; J.footR = [.24, .16, -.16];
    J.shoL = [-.22, 1.28, .06]; J.shoR = [.22, 1.28, .06];
    J.elmL = [-.42, 1.06, .2]; J.elmR = [.42, 1.06, .2];
    J.handL = [-.58, .92, .34]; J.handR = [.58, .92, .34];
    J.pelvis = [0, .86, 0]; J.chest = [0, 1.24, .02]; J.head = [0, 1.56, .04]; J.neck = [0, 1.44, .03];
    return J;
  }
  if (pose === 'jump' || pose === 'glide') {
    J.hipL = [-.11, .92, 0]; J.hipR = [.11, .92, 0];
    J.kneeL = [-.14, 1.18, .3]; J.kneeR = [.14, 1.14, -.12];
    J.footL = [-.15, .92, .5]; J.footR = [.15, .86, -.28];
    J.shoL = [-.2, 1.42, 0]; J.shoR = [.2, 1.42, 0];
    J.elmL = [-.36, 1.6, .1]; J.elmR = [.36, 1.6, .1];
    J.handL = [-.46, 1.78, .16]; J.handR = [.46, 1.78, .16];
    return J;
  }
  // course
  const a = phase, b = phase + Math.PI;
  const leg = (ang) => {
    const hip = .9 * Math.sin(ang);
    const kneeBend = .2 + 1.05 * Math.max(0, Math.sin(ang + 1.7));
    const knee = [Math.sin(hip) * L1, -Math.cos(hip) * L1];
    const shinA = hip - kneeBend;
    const foot = [knee[0] + Math.sin(shinA) * L2, knee[1] - Math.cos(shinA) * L2];
    return { hip, knee, foot };
  };
  const l = leg(a), r = leg(b);
  J.hipL = [-.11, .96, 0]; J.hipR = [.11, .96, 0];
  J.kneeL = [-.11, .96 + l.knee[1], l.knee[0]];
  J.footL = [-.11, .96 + l.foot[1], l.foot[0]];
  J.kneeR = [.11, .96 + r.knee[1], r.knee[0]];
  J.footR = [.11, .96 + r.foot[1], r.foot[0]];
  const arm = (ang) => {
    const sh = -.85 * Math.sin(ang);
    const el = .5 + .5 * Math.max(0, Math.sin(ang + 2.4));
    const e = [Math.sin(sh) * A1, -Math.cos(sh) * A1];
    const h = [e[0] + Math.sin(sh + el) * A2, e[1] - Math.cos(sh + el) * A2];
    return { e, h };
  };
  const al = arm(b), ar = arm(a);
  J.shoL = [-.21, 1.42, 0]; J.shoR = [.21, 1.42, 0];
  J.elmL = [-.21, 1.42 + al.e[1], al.e[0]];
  J.handL = [-.21, 1.42 + al.h[1], al.h[0]];
  J.elmR = [.21, 1.42 + ar.e[1], ar.e[0]];
  J.handR = [.21, 1.42 + ar.h[1], ar.h[0]];
  return J;
}

function drawRunner(o) {
  if (paintRunnerSprite(o)) return;
  const c = PRJ.ctx || G.ctx;
  if (!c) return;
  const zRel = o.z - (G.p ? G.p.z : 0);
  const s0 = pr(o.x, o.y, zRel);
  if (!s0) return;
  const sc = o.scale || 1;
  const J = rigJoints(o.pose, o.phase, o.roll);
  // ombre du personnage (uniquement en mode portrait / studio ; en jeu c'est render qui gère l'ombre de contact)
  if (o.pose !== 'glide' && o.noShadow !== true) {
    const sh = pr(o.x, .01, zRel);
    if (sh) {
      const hgt = clamp(1 - (o.y / 5), .18, 1);
      c.save(); c.globalAlpha = (o.alpha === undefined ? 1 : o.alpha) * .35 * hgt;
      c.fillStyle = '#000';
      c.beginPath(); c.ellipse(sh.x, sh.y, .45 * sh.s * sc, .16 * sh.s * sc, 0, 0, 7); c.fill();
      c.restore();
    }
  }
  const tint = o.stumble ? .5 : 0;
  const col = k => mixHex(o.colors[k] || '#888', '#ff8a5c', tint);
  const P = (j) => pr(o.x + j[0] * sc, o.y + j[1] * sc, zRel + (j[2] || 0) * sc);

  const al = o.alpha === undefined ? 1 : o.alpha;
  c.save(); c.globalAlpha = al;
  c.lineCap = 'round'; c.lineJoin = 'round';

  const seg = (A, B, w, color, noOutline) => {
    const pa = P(A), pb = P(B);
    if (!pa || !pb) return;
    const lw = Math.max(1.2, w * ((pa.s + pb.s) / 2));
    if (!noOutline) {
      c.strokeStyle = 'rgba(6,8,10,.85)';
      c.lineWidth = lw + Math.max(1.6, lw * .35);
      c.beginPath(); c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); c.stroke();
    }
    c.strokeStyle = color;
    c.lineWidth = lw;
    c.beginPath(); c.moveTo(pa.x, pa.y); c.lineTo(pb.x, pb.y); c.stroke();
  };
  const glowCol = o.glow;
  // jambes
  const legCol = shade(col('armor'), -.12), bootCol = shade(col('armor'), -.45);
  seg(J.hipL, J.kneeL, .17, legCol);
  seg(J.kneeL, J.footL, .14, legCol);
  seg(J.footL, [J.footL[0], J.footL[1] - .02, J.footL[2] + .14], .12, bootCol);
  seg(J.hipR, J.kneeR, .17, legCol);
  seg(J.kneeR, J.footR, .14, legCol);
  seg(J.footR, [J.footR[0], J.footR[1] - .02, J.footR[2] + .14], .12, bootCol);
  // cape
  const capeSwing = Math.sin(o.phase * .9) * .1;
  const capeA = [J.chest[0], J.chest[1] + .02, J.chest[2] - .1];
  const capeB = [J.chest[0] - .12 + capeSwing, J.pelvis[1] - .18, J.pelvis[2] - .42];
  const capeC = [J.chest[0] + .12 + capeSwing, J.pelvis[1] - .18, J.pelvis[2] - .42];
  const pA = P(capeA), pB = P(capeB), pC = P(capeC);
  if (pA && pB && pC) {
    c.fillStyle = 'rgba(6,8,10,.6)';
    c.beginPath(); c.moveTo(pA.x, pA.y - 2); c.lineTo(pB.x - 2, pB.y + 2); c.lineTo(pC.x + 2, pC.y + 2); c.closePath(); c.fill();
    c.fillStyle = col('cape');
    c.beginPath(); c.moveTo(pA.x, pA.y); c.lineTo(pB.x, pB.y); c.lineTo(pC.x, pC.y); c.closePath(); c.fill();
  }
  // torse
  seg(J.pelvis, J.chest, .34, col('armor'));
  seg(J.chest, J.neck, .2, col('armor'));
  // ceinture / trim
  seg([J.pelvis[0] - .16, J.pelvis[1] + .04, J.pelvis[2]], [J.pelvis[0] + .16, J.pelvis[1] + .04, J.pelvis[2]], .08, col('trim'));
  // bras
  const armCol = shade(col('armor'), -.12), handCol = col('skin');
  seg(J.shoL, J.elmL, .13, armCol); seg(J.elmL, J.handL, .11, armCol);
  seg(J.shoR, J.elmR, .13, armCol); seg(J.elmR, J.handR, .11, armCol);
  const hL = P(J.handL), hR = P(J.handR);
  if (hL) { c.fillStyle = handCol; c.beginPath(); c.arc(hL.x, hL.y, .06 * hL.s * sc, 0, 7); c.fill(); }
  if (hR) { c.fillStyle = handCol; c.beginPath(); c.arc(hR.x, hR.y, .06 * hR.s * sc, 0, 7); c.fill(); }
  // tête + rim-light (liseré clair côté opposé à la lumière, en haut à gauche)
  const ph = P(J.head);
  if (ph) {
    const r = .135 * ph.s * sc;
    c.fillStyle = 'rgba(6,8,10,.85)';
    c.beginPath(); c.arc(ph.x, ph.y, r * 1.22, 0, 7); c.fill();
    c.fillStyle = col('skin');
    c.beginPath(); c.arc(ph.x, ph.y, r, 0, 7); c.fill();
    c.fillStyle = shade(col('skin'), -.22);
    c.beginPath(); c.arc(ph.x - r * .25, ph.y + r * .1, r * .85, 0, 7); c.fill();
    // casque
    c.fillStyle = col('armor');
    c.beginPath(); c.arc(ph.x, ph.y - r * .1, r * 1.05, Math.PI, 0); c.fill();
    // visière / yeux
    c.fillStyle = glowCol || col('glow');
    c.fillRect(ph.x - r * .55, ph.y - r * .12, r * 1.1, r * .3);
    // rim-light sur le dessus de la tête / casque
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.beginPath(); c.arc(ph.x - r * .2, ph.y - r * .62, r * .42, 0, Math.PI); c.fill();
    drawHeadgear(c, o.head, ph.x, ph.y, r, col);
  }
  // planche
  if (o.board) {
    const bx = pr(o.x, o.y + .06, zRel - .05);
    if (bx) {
      const w = .44 * bx.s * sc, h = .09 * bx.s * sc;
      c.fillStyle = o.board.col[0];
      roundRect(c, bx.x - w, bx.y - h, w * 2, h * 1.5, h); c.fill();
      c.fillStyle = o.board.col[1];
      c.fillRect(bx.x - w * .8, bx.y - h * .9, w * 1.6, h * .35);
      c.globalAlpha = al * .5; c.fillStyle = o.board.col[1];
      c.beginPath(); c.ellipse(bx.x, bx.y + h * .2, w * 1.25, h * .8, 0, 0, 7); c.fill();
      c.globalAlpha = al;
      c.strokeStyle = o.colors.glow; c.lineWidth = Math.max(1, h * .5);
      c.beginPath(); c.moveTo(bx.x - w, bx.y + h * .4); c.lineTo(bx.x + w, bx.y + h * .4); c.stroke();
    }
  }
  c.restore();
}
function drawHeadgear(c, head, x, y, r, col) {
  c.save();
  switch (head) {
    case 'horns':
      c.strokeStyle = col('trim'); c.lineWidth = Math.max(1, r * .22); c.lineCap = 'round';
      c.beginPath(); c.moveTo(x - r * .7, y - r * .6); c.quadraticCurveTo(x - r * 1.7, y - r * 1.5, x - r * .9, y - r * 2.1); c.stroke();
      c.beginPath(); c.moveTo(x + r * .7, y - r * .6); c.quadraticCurveTo(x + r * 1.7, y - r * 1.5, x + r * .9, y - r * 2.1); c.stroke();
      break;
    case 'phones':
      c.strokeStyle = col('trim'); c.lineWidth = Math.max(1, r * .18);
      c.beginPath(); c.arc(x, y, r * 1.15, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
      c.fillStyle = col('trim');
      c.beginPath(); c.arc(x - r * 1.1, y + r * .1, r * .34, 0, 7); c.fill();
      c.beginPath(); c.arc(x + r * 1.1, y + r * .1, r * .34, 0, 7); c.fill();
      break;
    case 'visor':
      c.fillStyle = col('glow'); c.globalAlpha *= .8;
      c.fillRect(x - r * 1.25, y - r * .5, r * 2.5, r * .5);
      break;
    case 'hood':
      c.fillStyle = col('cape');
      c.beginPath(); c.arc(x, y - r * .2, r * 1.3, Math.PI * .9, Math.PI * 2.1); c.fill();
      break;
    case 'hat':
      c.fillStyle = col('trim');
      c.fillRect(x - r * 1.5, y - r * .85, r * 3, r * .28);
      c.fillRect(x - r * .8, y - r * 1.6, r * 1.6, r * .8);
      break;
    case 'antler':
      c.strokeStyle = col('trim'); c.lineWidth = Math.max(1, r * .16);
      c.beginPath(); c.moveTo(x - r * .5, y - r * .8); c.lineTo(x - r * 1.4, y - r * 2.1); c.moveTo(x - r * 1, y - r * 1.5); c.lineTo(x - r * 1.7, y - r * 1.7);
      c.moveTo(x + r * .5, y - r * .8); c.lineTo(x + r * 1.4, y - r * 2.1); c.moveTo(x + r * 1, y - r * 1.5); c.lineTo(x + r * 1.7, y - r * 1.7); c.stroke();
      break;
    case 'crown':
      c.fillStyle = col('trim');
      c.beginPath(); c.moveTo(x - r, y - r * .85); c.lineTo(x - r * .6, y - r * 1.9); c.lineTo(x - r * .2, y - r * 1.1);
      c.lineTo(x + r * .2, y - r * 2); c.lineTo(x + r * .6, y - r * 1.1); c.lineTo(x + r, y - r * .85); c.closePath(); c.fill();
      break;
    case 'helm':
      c.fillStyle = shade(col('armor'), .2);
      c.beginPath(); c.arc(x, y - r * .05, r * 1.12, Math.PI, 0); c.fill();
      c.fillRect(x - r * 1.12, y - r * .1, r * 2.24, r * .3);
      break;
    case 'halo':
      c.strokeStyle = col('glow'); c.lineWidth = Math.max(1, r * .16); c.globalAlpha *= .9;
      c.beginPath(); c.ellipse(x, y - r * 1.7, r * .9, r * .3, 0, 0, 7); c.stroke();
      break;
    case 'mask':
      c.fillStyle = col('trim');
      c.fillRect(x - r * 1.05, y - r * .1, r * 2.1, r * .45);
      break;
    case 'cap':
      c.fillStyle = '#2a2a2a';
      c.beginPath(); c.arc(x, y - r * .15, r * 1.05, Math.PI, 0); c.fill();
      c.fillRect(x - r * 1.35, y - r * .2, r * 1.4, r * .22);
      break;
  }
  c.restore();
}

/* ================= bots ================= */
function drawBots() {
  for (const b of G.bots) {
    if (!b.alive) continue;
    const rel = b.z - G.p.z;
    if (rel < -8 || rel > 160) continue;
    const ch = charById(b.char);
    drawRunner({ charId: ch.id, x: b.x, y: 0, z: b.z, colors: ch.col, head: ch.head, pose: 'run', phase: b.z * .55, tilt: 0, facing: 1, scale: 1, alpha: clamp((rel + 8) / 6, 0, 1), noShadow: true });
    const q = pr(b.x, 2.4, rel);
    if (q) {
      G.ctx.save();
      G.ctx.fillStyle = 'rgba(0,0,0,.55)';
      roundRect(G.ctx, q.x - 26, q.y - 12, 52, 15, 7); G.ctx.fill();
      G.ctx.fillStyle = '#fff'; G.ctx.font = 'bold 10px sans-serif'; G.ctx.textAlign = 'center';
      G.ctx.fillText(b.name, q.x, q.y - 1);
      G.ctx.restore();
    }
  }
}

/* ================= fx ================= */
function drawParticles() {
  const c = G.ctx;
  for (const q of G.parts) {
    const rel = q.z - G.p.z;
    const s = pr(q.x, q.y, rel);
    if (!s) continue;
    c.globalAlpha = clamp(q.life / q.max, 0, 1) * .9;
    c.fillStyle = q.c;
    c.beginPath(); c.arc(s.x, s.y, Math.max(.6, q.r * s.s / 90), 0, 7); c.fill();
  }
  c.globalAlpha = 1;
  for (const f of G.fx) {
    const rel = f.z - G.p.z;
    const s = pr(f.x, f.y, rel);
    if (!s) continue;
    c.globalAlpha = clamp(f.t / .35, 0, 1);
    c.fillStyle = '#f6dfae';
    c.beginPath(); c.arc(s.x, s.y - (1 - f.t / .35) * 30, 3, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
function drawAmbientParticles() {
  const c = G.ctx;
  for (const q of G.ambientParts || []) {
    const rel = q.z - G.p.z;
    const s = pr(q.x, q.y, rel);
    if (!s) continue;
    c.globalAlpha = clamp(q.life / q.max, 0, 1) * 0.6;
    c.fillStyle = q.c;
    c.beginPath(); c.arc(s.x, s.y, Math.max(0.6, q.r * s.s / 70), 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}
function drawSpeedLines() {
  if (!state.settings.effects) return;
  const c = G.ctx, W = G.W, H = G.H;
  const sp = clamp((G.speed - 26) / 22, 0, 1);
  if (sp <= .02) return;
  c.save();
  c.strokeStyle = 'rgba(255,255,255,' + (.06 + sp * .12) + ')';
  c.lineWidth = 1.4;
  for (let i = 0; i < 12; i++) {
    const t = (G.clock * (1.2 + sp * 2) + i * .37) % 1;
    const y = PRJ.HOR + t * (H - PRJ.HOR) * .9;
    const side = i % 2 ? 1 : -1;
    const x = W / 2 + side * (W * .16 + t * W * .5);
    const len = 30 + t * 90;
    c.globalAlpha = (1 - t) * sp;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + side * len * .5, y + len * .18); c.stroke();
  }
  c.restore();
}
function drawVignette() {
  const c = G.ctx, W = G.W, H = G.H;
  const g = c.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, H * .95);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // alerte poursuite
  if (G.chaser < 4 && G.state === 'running') {
    const a = (1 - G.chaser / 4) * .35 * (.6 + .4 * Math.sin(G.clock * 8));
    const g2 = c.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .8);
    g2.addColorStop(0, 'rgba(255,60,60,0)'); g2.addColorStop(1, 'rgba(255,40,40,' + a + ')');
    c.fillStyle = g2; c.fillRect(0, 0, W, H);
  }
}

/* ================= portrait pour le studio / la boutique (inchangé) ================= */
function renderPortrait(canvas, charId, opts) {
  opts = opts || {};
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const ch = charById(charId);
  const outfitId = opts.outfit || state.outfit[charId] || 'default';
  const outfit = (OUTFITS[ch.id] || []).find(o => o.id === outfitId);
  const cols = Object.assign({}, ch.col, outfit && outfit.col ? outfit.col : {});
  const savePRJ = Object.assign({}, PRJ);
  const saveP = G.p;
  const dpr = opts.dpr || 1;
  PRJ.W = W / dpr; PRJ.H = H / dpr; PRJ.ctx = ctx;
  PRJ.HF = PRJ.H * 1.05; PRJ.HOR = PRJ.H * .46; PRJ.camX = (opts.camX || 0);
  PRJ.camY = 1.28;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, PRJ.W, PRJ.H);
  const bg = opts.bg;
  if (bg) {
    const g = ctx.createLinearGradient(0, 0, 0, PRJ.H);
    g.addColorStop(0, bg[0]); g.addColorStop(1, bg[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, PRJ.W, PRJ.H);
    const rg = ctx.createRadialGradient(PRJ.W * .5, PRJ.H * .28, 4, PRJ.W * .5, PRJ.H * .35, PRJ.H * .8);
    rg.addColorStop(0, bg[2] || 'rgba(229,192,123,.28)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, PRJ.W, PRJ.H);
  }
  G.p = { z: 0 };
  const depth = 2.95;
  drawRunner({
    charId: ch.id, outfit: outfitId, portrait: true, x: 0, y: 0, z: G.p.z + (depth - FB), colors: cols, head: ch.head,
    pose: opts.pose || 'run', phase: opts.phase === undefined ? 2.1 : opts.phase,
    tilt: 0, facing: 1, board: opts.board ? boardById(opts.board) : null,
    scale: opts.scale || 1, alpha: 1, glow: opts.glow || null
  });
  G.p = saveP;
  Object.assign(PRJ, savePRJ);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  return canvas;
}
