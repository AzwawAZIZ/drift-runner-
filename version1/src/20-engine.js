/* ============================================================
   MOTEUR DE COURSE  ·  logique, monde, collisions
   ============================================================ */
const LANES = [-2.6, 0, 2.6];
const PH = 1.72;           // hauteur du coureur
const PR = 0.34;           // demi-largeur
const GRAV = 40;
const JUMP_V = 13.4;
const FB = 9.2;            // caméra reculée
const CH = 3.45;           // hauteur caméra
const TRAIN_H = PH * 2.1;  // hauteur d'un wagon : 2,1 × la taille du coureur
const TRAIN_W = 2.6 * 0.85;// largeur d'un wagon : 85 % d'une voie

const TYPES = {
  barrier: { w: 2.30, h: .85, d: .75, sev: 'soft', style: 'barrier' },
  barrier2: { w: 2.30, h: 1.05, d: .75, sev: 'soft', style: 'barrier' },
  gate: { w: 2.40, h: 1.25, y0: 1.22, d: .8, sev: 'soft', style: 'gate' },
  pillar: { w: 1.35, h: 2.9, d: 1.25, sev: 'hard', style: 'pillar' },
  train: { w: TRAIN_W, h: TRAIN_H, d: 14, sev: 'hard', walk: true, style: 'train' },
  bigtrain: { w: TRAIN_W, h: TRAIN_H, d: 22, sev: 'hard', walk: true, style: 'train' },
  shorttrain: { w: TRAIN_W, h: TRAIN_H, d: 9, sev: 'hard', walk: true, style: 'train' },
  ramp: { w: 2.30, h: 1.9, d: 5.6, sev: 'soft', walk: true, style: 'ramp' },
  platform: { w: 2.30, h: 2.2, d: 7, sev: 'hard', walk: true, style: 'platform' },
  pad: { w: 2.30, h: .34, d: 1.7, sev: 'none', walk: true, style: 'pad' },
  vine: { w: 2.30, h: .95, d: .8, sev: 'soft', style: 'vine' },
  crate: { w: 1.5, h: 1.5, d: 1.5, sev: 'hard', style: 'crate' },
  lava: { w: 2.34, h: .06, d: 12, sev: 'none', style: 'lava' }
};

const G = {
  cv: null, ctx: null, W: 0, H: 0, dpr: 1,
  state: 'idle',        // idle | running | paused | over
  dest: DESTINATIONS[0], mode: MODES[0], rule: {},
  p: null, objs: [], bots: [], fx: [], parts: [],
  z: 0, speed: 24, time: 0, score: 0, coins: 0, keys: 0, tokens: 0, hunt: 0,
  mult: 1, x2: 0, magnet: 0, glide: 0, shield: 0, sneakers: 0, pogo: 0,
  boardT: 0, boardTotal: 0, boardId: null, boardUses: 0,
  chaser: 8, stumbles: 0, invuln: 0, rescues: 0,
  spawnZ: 0, lastZ: 0, diff: 0, shake: 0,
  word: '', lettersGot: [], lettersTotal: 0, wordDone: false,
  boxesFound: 0, trainsPassed: 0, roofTime: 0, jumps: 0, rolls: 0,
  boostT: 0, boostMult: 1, headstart: 0,
  tutorial: null, notice: '', noticeT: 0,
  callbacks: {}, clock: 0, frames: 0, perf: { acc: 0, n: 0 },
  lavaT: 0, mystery: false, bottomShown: false,
  rngSeed: 1
};

/* ---------------- démarrage ---------------- */
function startRun(cfg) {
  Audio2.init();
  const dest = destById(cfg.dest || state.dest);
  const mode = modeById(cfg.mode || state.mode);
  G.dest = dest; G.mode = mode; G.rule = mode.rule || {};
  G.callbacks = cfg; G.runnerId = cfg.runner || state.char;
  G.state = 'running'; G.time = 0; G.score = 0; G.coins = 0; G.keys = 0; G.tokens = 0; G.hunt = 0;
  G.x2 = 0; G.magnet = 0; G.glide = 0; G.shield = 0; G.sneakers = 0; G.pogo = 0;
  G.boardT = 0; G.boardId = null; G.boardTotal = 0;
  G.chaser = 8; G.stumbles = 0; G.invuln = 0; G.rescues = 0;
  G.objs = []; G.fx = []; G.parts = []; G.bots = [];
  G.jumps = 0; G.rolls = 0; G.boxesFound = 0; G.trainsPassed = 0; G.roofTime = 0;
  G.wordDone = false; G.lettersGot = []; G.letterIdx = 0;
  G.mystery = !!G.rule.mystery;
  G.lavaT = 0; G.shake = 0; G.notice = ''; G.noticeT = 0; G.sector = 0;
  G.boostT = 0; G.boostMult = 1; G.headstart = 0; G.boardUses = 0; G.trailOn = false;
  G.speed = 19; G.combo = 0; G.comboBest = 0; G.comboTimer = 0; G.stylePoints = 0; G.showdownWon = false;

  // multiplicateur de base (missions)
  G.mult = clamp(1 + state.missionSet * 2, 1, 30);
  if (state.boosts.doubleCoins) { /* monnaie, pas score */ }

  const team = G.rule.team ? buildTeam(cfg) : null;
  G.team = team;
  G.teamIndex = 0;

  G.p = {
    lane: 1, prevLane: 1, x: 0, y: 0, vy: 0, z: 0,
    grounded: true, roll: 0, state: 'run', airJumps: 0,
    phase: 0, coyote: 0, jumpBuffer: 0, pendingRoll: false, lastLaneTime: -5, hitT: 0, stumbleT: 0, boost: 0, dead: false, lastRoll: -9
  };

  const boosters = cfg.boosters || {};
  let startZ = 0;
  if (boosters.headstart) { startZ += 600 + gearLevel('headstart') * 200; G.headstart = startZ; }
  if (boosters.mega) { startZ += 1800; G.headstart = startZ; }
  if (boosters.boost || boosters.megaBoost) {
    G.boostT = boosters.megaBoost ? 1000 : 800;
    G.boostMult = boosters.megaBoost ? 10 : 5;
  }
  G.p.z = startZ;
  G.sector = Math.floor(startZ / 700);
  G.spawnZ = startZ + 32;
  seedOpening(startZ);
  G.z = startZ; G.lastZ = startZ;

  const boardCfg = cfg.board || null;
  if (boardCfg && boardCfg.id) { G.boardReady = boardCfg; } else G.boardReady = null;

  // mots du jour
  G.word = state.word.word || '';
  G.letterIdx = 0;

  // showdown
  if (G.rule.showdown) {
    const rivals = [
      { name: 'Nyx', char: 'nova', color: '#7fd9ff', lane: 0, x: LANES[0], z: startZ, speed: 23, alive: true },
      { name: 'Kuro', char: 'kaito', color: '#ff5fa2', lane: 2, x: LANES[2], z: startZ, speed: 23.4, alive: true }
    ];
    G.bots = rivals;
    G.botRank = 1;
  }

  // tutoriel
  G.tutorial = state.tutorial.done ? null : { step: 0, t: 0 };
  for (let i = 0; i < 6; i++) spawnChunk();
  Audio2.playTrack(state.settings.boombox === 'auto' ? dest.music : state.settings.boombox);
  notify(nm(mode.name).toUpperCase(), 1.6);
  if (cfg.onStart) cfg.onStart();
}

function buildTeam(cfg) {
  const owned = CHARACTERS.filter(c => state.chars.includes(c.id));
  const list = [state.char, ...owned.filter(c => c.id !== state.char).map(c => c.id)].slice(0, 3);
  while (list.length < 3) list.push('ash');
  return list.map(id => ({ id, alive: true }));
}

function stopRun() { G.state = 'idle'; Audio2.stopMusic(); }

/* ---------------- helpers de difficulté ---------------- */
function diff() { return clamp((G.speed - 22) / 30, 0, 1); }
function laneOf(x) { let best = 0, bd = 99; LANES.forEach((lx, i) => { const d = Math.abs(lx - x); if (d < bd) { bd = d; best = i; } }); return best; }
function notify(msg, dur = 1.2) { G.notice = msg; G.noticeT = dur; }

/* ---------------- génération du monde ---------------- */
function newObj(type, laneX, z, extra) {
  const t = TYPES[type] || {};
  const o = Object.assign({
    type, x: laneX, z, w: t.w, h: t.h, d: t.d, y0: t.y0 || 0,
    walk: !!t.walk, sev: t.sev || 'hard', style: t.style || type,
    vz: 0, vx: 0, taken: false, seed: Math.random() * 999, hit: false
  }, extra || {});
  G.objs.push(o);
  return o;
}
function addPick(type, laneX, z, y, extra) {
  const o = Object.assign({ type, pick: true, x: laneX, z, y: y === undefined ? 1.0 : y, taken: false, seed: Math.random() * 99, w: .5, h: .5, d: .5 }, extra || {});
  G.objs.push(o);
  return o;
}
function laneFreeAt(z, laneIdx) {
  return !G.objs.some(o => !o.pick && Math.abs(o.z - z) < o.d / 2 + 2 && Math.abs(o.x - LANES[laneIdx]) < 1.6);
}

// Opening routes use the same obstacle and pickup physics as the endless course.
function seedOpening(z) {
  for (let i=0; i<6; i++) addPick('coin', 0, z+7+i*2.7, 1);
  if (G.rule.lava || G.rule.plants || G.rule.mystery) return;
  const roofLane = state.stats.runs % 2 ? LANES[0] : LANES[2];
  newObj('barrier', 0, z+38);
  for (let i=0;i<7;i++) addPick('coin', 0, z+31+i*2.3, .95+Math.sin(i*Math.PI/6)*1.95);
  for (let i=0;i<4;i++) addPick('coin', roofLane, z+49+i*2.4, .95);
  newObj('ramp', roofLane, z+63, {h:1.9,d:8});
  newObj('train', roofLane, z+76, {d:18});
  for (let i=0;i<7;i++) addPick('coin', roofLane, z+68+i*2.55, 2.85);
  newObj('shorttrain', roofLane, z+95, {d:11});
  for(let i=0;i<4;i++) addPick('coin',roofLane,z+90+i*2.6,2.85);
  newObj('gate',0,z+108);
  for (let i=0;i<6;i++) addPick('coin',0,z+102+i*2.4,.60);
  G.spawnZ=z+129;
}

function cleanMove(label) {
  if (G.rule.boardOnly && G.boardT <= 0) return;
  G.combo = G.comboTimer > 0 ? Math.min(8, G.combo + 1) : 1;
  G.comboTimer = 4;
  G.comboBest = Math.max(G.comboBest, G.combo);
  const pts=40*G.combo*G.mult;
  G.score+=pts; G.stylePoints+=pts;
  notify(label+'  ×'+G.combo+'  +'+fmt(pts), .85);
  Audio2.sfx('coin');
}
function spawnChunk() {
  const z = G.spawnZ, d = diff();
  const roll = Math.random();
  let len = 30;


  if (G.rule.lava) { G.spawnZ += patLava(z); return; }
  if (G.rule.plants && Math.random() < .5) { G.spawnZ += patPlants(z); return; }
  if (roll < .12) { len = patCoins(z, rndi(0, 2)); }
  else if (roll < .24) { len = patBarriers(z, d); }
  else if (roll < .34) { len = patGates(z, d); }
  else if (roll < .44) { len = patPillars(z, d); }
  else if (roll < .58) { len = patTrain(z, d); }
  else if (roll < .66) { len = patOncoming(z, d); }
  else if (roll < .74) { len = patTwoTrains(z, d); }
  else if (roll < .81) { len = patRoofs(z, d); }
  else if (roll < .87) { len = patPads(z, d); }
  else if (roll < .93) { len = patMoving(z, d); }
  else { len = patMixed(z, d); }

  guardFair(z - 2, z + len + 2);
  G.spawnZ += len + 7;
  // apparitions spéciales
  if (Math.random() < .30) specialSpawns(z + len * .5, z + len);
}

const HARD_BLOCK = new Set(['train', 'bigtrain', 'shorttrain', 'pillar', 'crate', 'platform']);
function isHardBlock(o) { return !o.pick && HARD_BLOCK.has(o.type) && o.sev === 'hard'; }
/* un train précédé d'une rampe se franchit par le toit : sa voie reste praticable */
function rampToTrain(train) {
  const z0 = train.z - train.d / 2;
  return G.objs.some(r => r.type === 'ramp' && Math.abs(r.x - train.x) < 1.5
    && r.z + r.d / 2 + 1.2 > z0 && r.z - r.d / 2 - 1.2 < z0 + 1.2);
}
/* garantit qu'au moins une voie reste franchissable sur tout le tronçon (sol, rampe ou toits) */
function guardFair(z0, z1) {
  for (let z = z0; z < z1; z += 2.5) {
    const blocked = [false, false, false];
    const hits = [[], [], []];
    for (const o of G.objs) {
      if (!isHardBlock(o)) continue;
      if (o.z + o.d / 2 + 1.4 < z || o.z - o.d / 2 - 1.4 > z) continue;
      if (o.style === 'train' && rampToTrain(o)) continue;
      for (let l = 0; l < 3; l++) if (Math.abs(o.x - LANES[l]) < 1.7) { blocked[l] = true; hits[l].push(o); }
    }
    if (blocked[0] && blocked[1] && blocked[2]) {
      // on retire l'obstacle le plus court parmi les deux voies latérales
      let best = null;
      for (let l = 0; l < 3; l++) for (const o of hits[l]) {
        if (!best || (o.d < best.o.d && o.style !== 'train') || (best.o.style === 'train' && o.style !== 'train')) best = { o, l };
      }
      if (best) {
        const idx = G.objs.indexOf(best.o);
        if (idx >= 0) G.objs.splice(idx, 1);
      }
    }
  }
}

function patCoins(z, lane) {
  const len = 24;
  const arc = Math.random() < .45;
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const y = arc ? .95 + Math.sin(t * Math.PI) * 2.1 : .95;
    addPick('coin', LANES[lane], z + i * 2.3, y);
  }
  return len;
}
function patBarriers(z, d) {
  const len = 30;
  const count = d > .45 && Math.random() < .55 ? 2 : 1;
  const used = [];
  for (let i = 0; i < count; i++) {
    let lane; do { lane = rndi(0, 2); } while (used.includes(lane)); used.push(lane);
    newObj(Math.random() < .35 && d > .3 ? 'barrier2' : 'barrier', LANES[lane], z + rndi(0, 6));
  }
  const free = [0, 1, 2].find(i => !used.includes(i));
  if (free !== undefined) for (let i = 0; i < 5; i++) addPick('coin', LANES[free], z + i * 2.4, .95);
  // arc au-dessus d'un obstacle
  if (used.length) for (let i = 0; i < 6; i++) {
    const t = i / 5; addPick('coin', LANES[used[0]], z + 2 + i * 1.5, .9 + Math.sin(t * Math.PI) * 1.7);
  }
  return len;
}
function patGates(z, d) {
  const len = 30;
  const used = [];
  const count = d > .5 && Math.random() < .5 ? 2 : 1;
  for (let i = 0; i < count; i++) { let l; do { l = rndi(0, 2); } while (used.includes(l)); used.push(l); newObj('gate', LANES[l], z + 2); }
  const free = [0, 1, 2].find(i => !used.includes(i));
  for (let i = 0; i < 6; i++) addPick('coin', LANES[used[0]], z + i * 1.8, .45);
  if (free !== undefined) for (let i = 0; i < 4; i++) addPick('coin', LANES[free], z + 6 + i * 2.2, .95);
  return len;
}
function patPillars(z, d) {
  const len = 32;
  const used = [rndi(0, 2)];
  if (d > .3) used.push([0, 1, 2].filter(i => i !== used[0])[rndi(0, 1)]);
  used.forEach(l => newObj(Math.random() < .3 ? 'crate' : 'pillar', LANES[l], z + rndi(0, 8)));
  const free = [0, 1, 2].find(i => !used.includes(i));
  if (free !== undefined) for (let i = 0; i < 6; i++) addPick('coin', LANES[free], z + 2 + i * 2.2, .95);
  return len;
}
function patTrain(z, d) {
  const lane = rndi(0, 2);
  const cars = 1 + (d > 0.5 && Math.random() < 0.5 ? 1 : 0) + (d > 0.8 && Math.random() < 0.35 ? 1 : 0); // 1 à 3 wagons
  const h = TRAIN_H;
  const trD = 6.6 * cars + 1.0;
  const rampD = Math.max(5.6, h / 0.32);
  const tz = z + 12;
  newObj('ramp', LANES[lane], tz - trD / 2 - rampD / 2, { h, d: rampD });
  const tr = newObj('train', LANES[lane], tz, { d: trD, h });
  if (Math.random() < 0.30) { // train express : démarre au trigger, phares allumés, emporte le coureur sur son toit
    tr.isMoving = true;
    tr.speed = G.speed * (1.4 + Math.random() * 0.4);
    tr.triggerZ = G.p.z + 260 + Math.random() * 160;
    tr.headlights = false;
    tr.swayLane = lane;
    tr.swayPhase = Math.random() * Math.PI * 2;
  }
  for (let i = 0; i < 7; i++) addPick('coin', LANES[lane], tz - tr.d / 2 + 3 + i * 2.2, h + 0.8);
  const other = [0, 1, 2].filter(i => i !== lane);
  if (d > .5 && Math.random() < .5) newObj('barrier', LANES[other[0]], tz + 4);
  for (let i = 0; i < 5; i++) addPick('coin', LANES[other[1]], tz + 2 + i * 2.4, .95);
  // second train pour sauter de toit en toit
  if (Math.random() < .45) {
    const t2 = newObj('shorttrain', LANES[lane], tz + tr.d + 6, {});
    for (let i = 0; i < 3; i++) addPick('coin', LANES[lane], t2.z - 2 + i * 2.2, h + .8);
  }
  return 32 + tr.d;
}
function patOncoming(z, d) {
  const len = 34;
  const lane = rndi(0, 2);
  const type = Math.random() < .5 ? 'shorttrain' : 'train';
  const o = newObj(type, LANES[lane], z + 74, { oncoming: true });
  o.vz = -(14 + d * 10);
  o.warn = true;
  o.triggerZ = o.z - 55;
  o.headlights = false;
  const others = [0, 1, 2].filter(i => i !== lane);
  for (let i = 0; i < 8; i++) addPick('coin', LANES[others[0]], z + i * 2.4, .95);
  if (Math.random() < .5) addPick('warning', LANES[lane], z + 24, 2.4, { w: 1, h: 1, d: 1 });
  return len;
}
function patTwoTrains(z, d) {
  const free = rndi(0, 2);
  const lanes = [0, 1, 2].filter(i => i !== free);
  const t1 = newObj(Math.random() < .3 && d > .4 ? 'bigtrain' : 'train', LANES[lanes[0]], z + 16);
  const t2 = newObj('train', LANES[lanes[1]], z + 18);
  for (let i = 0; i < 9; i++) addPick('coin', LANES[free], z + 4 + i * 2.3, .95);
  if (Math.random() < .4) newObj('barrier', LANES[free], z + 30);
  return 14 + Math.max(t1.d, t2.d);
}
function patRoofs(z, d) {
  const lane = rndi(0, 2);
  const h = TRAIN_H;
  const rampD = Math.max(5.6, h / 0.32);
  newObj('ramp', LANES[lane], z - 2.9, { h, d: rampD });
  newObj('platform', LANES[lane], z + 2, { h, d: 7 });
  let zz = z + 13;
  for (let i = 0; i < 2; i++) {
    newObj('platform', LANES[lane], zz, { h, d: 6 });
    for (let k = 0; k < 3; k++) addPick('coin', LANES[lane], zz - 1.5 + k * 2, h + .8);
    zz += 6 + 4.2 + d * 1.5;
  }
  const other = [0, 1, 2].filter(i => i !== lane);
  for (let i = 0; i < 6; i++) addPick('coin', LANES[other[0]], z + 4 + i * 2.4, .95);
  return zz - z + 6;
}
function patPads(z, d) {
  const lane = rndi(0, 2);
  newObj('pad', LANES[lane], z + 6);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    addPick('coin', LANES[lane], z + 9 + i * 2.4, 1 + Math.sin(t * Math.PI) * 4.4);
  }
  newObj('platform', LANES[lane], z + 30, { h: 3.2, d: 7 });
  for (let i = 0; i < 3; i++) addPick('coin', LANES[lane], z + 29 + i * 2, 4.0);
  return 40;
}
function patMoving(z, d) {
  const lane = rndi(0, 2);
  const o = newObj('train', LANES[lane], z + 26, {});
  o.vx = (Math.random() < .5 ? -1 : 1) * (.9 + d * .8);
  const free = [0, 1, 2].filter(i => i !== lane)[0];
  for (let i = 0; i < 7; i++) addPick('coin', LANES[free], z + 4 + i * 2.3, .95);
  return 34 + o.d;
}
function patMixed(z, d) {
  const len = 36;
  newObj('barrier', LANES[rndi(0, 2)], z + 2);
  newObj('gate', LANES[rndi(0, 2)], z + 12);
  if (Math.random() < .6) newObj('pillar', LANES[rndi(0, 2)], z + 22);
  for (let i = 0; i < 14; i++) {
    const lane = rndi(0, 2);
    addPick('coin', LANES[lane], z + 2 + i * 2.3, Math.random() < .3 ? 2.1 : .95);
  }
  return len;
}
function patPlants(z) {
  const len = 30;
  const used = [];
  const n = 2 + (Math.random() < .4 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    let l; do { l = rndi(0, 2); } while (used.includes(l)); used.push(l);
    newObj('vine', LANES[l], z + 6 + i * 3);
  }
  const free = [0, 1, 2].find(i => !used.includes(i));
  if (free !== undefined) for (let i = 0; i < 6; i++) addPick('coin', LANES[free], z + 4 + i * 2.4, .95);
  for (let i = 0; i < 5; i++) {
    const t2 = i / 4;
    addPick('coin', LANES[used[0]], z + 4 + i * 1.8, .95 + Math.sin(t2 * Math.PI) * 1.6);
  }
  return len;
}

function patLava(z) {
  const lane = rndi(0, 2);
  newObj('lava', LANES[lane], z + 14, { d: 12 });
  for (let i = 0; i < 8; i++) {
    const t2 = i / 7;
    addPick('coin', LANES[lane], z + 9 + i * 2, 1.1 + Math.sin(t2 * Math.PI) * 2.1);
  }
  const other = [0, 1, 2].filter(i => i !== lane);
  // couloir sûr sur une autre voie
  newObj('platform', LANES[other[0]], z + 8, { h: 1.05, d: 14 });
  for (let i = 0; i < 4; i++) addPick('coin', LANES[other[0]], z + 5 + i * 2.4, 1.85);
  if (Math.random() < .6) newObj('barrier', LANES[other[1]], z + 16);
  return 30;
}

function specialSpawns(a, b) {
  const z = lerp(a, b, Math.random());
  const lane = LANES[rndi(0, 2)];
  const r = Math.random();
  if (!(state.word && state.word.done) && G.word && G.letterIdx < G.word.length && r < .16) {
    addPick('letter', lane, z, 1.1, { ch: G.word[G.letterIdx] });
    G.letterIdx++;
  } else if (r < .26) addPick('box', lane, z, 1.3, { kind: Math.random() < .22 ? 'super' : (Math.random() < .3 ? 'token' : 'mystery') });
  else if (r < .34) addPick('key', lane, z, 1.1);
  else if (r < .46 && currentSeason().active) addPick('hunt', lane, z, 1.2);
  else if (r < .55 && currentSeason().active) addPick('token', lane, z, 1.2);
  else if (r < .62) addPick('board', lane, z, 1.1);
  else {
    const power = pick(['magnet', 'x2', 'wing', 'sneaker', 'pogo', 'shield']);
    addPick('power', lane, z, 1.15, { power });
  }
}

/* ---------------- entrées joueur ---------------- */
function act(a, on) {
  if (G.state !== 'running') return;
  const p = G.p;
  const invert = state.settings.invert !== (state.modifiers && state.modifiers.mirror);
  if (a === 'left' || a === 'right') {
    if (invert) a = a === 'left' ? 'right' : 'left';
    const instant = G.boardId && boardById(G.boardId).power === 'laneShift';
    p.lastLaneTime = G.time;
    if (instant) { p.prevLane = p.lane; p.lane = clamp(p.lane + (a === 'left' ? -1 : 1), 0, 2); p.x = LANES[p.lane]; }
    else {
      const nl = clamp(p.lane + (a === 'left' ? -1 : 1), 0, 2);
      if (nl !== p.lane) { p.prevLane = p.lane; p.lane = nl; Audio2.sfx('ui'); }
    }
    p.tilt = a === 'left' ? -.35 : .35;
  } else if (a === 'jump') {
    const canDouble = G.boardId && boardById(G.boardId).power === 'doubleJump';
    if (p.grounded || p.coyote > 0) { doJump(); }
    else if (p.airJumps < (canDouble ? 1 : 0)) { p.airJumps++; doJump(.88); puff(p.x, p.y, p.z, 6); }
    else if (p.vy < 0) p.jumpBuffer = .15;
  } else if (a === 'roll') {
    if (p.grounded) { p.roll = .62; p.state = 'roll'; G.rolls++; Audio2.sfx('roll'); }
    else { p.jumpBuffer=0; p.pendingRoll=true; p.vy = Math.min(p.vy, -22); }
  } else if (a === 'board') {
    useBoard();
  }
}
function grav() { return GRAV * (state.modifiers && state.modifiers.lowG ? .58 : 1); }
function doJump(mult) {
  const p = G.p;
  const sneakerBoost = G.sneakers > 0 ? 1.34 : 1;
  p.vy = JUMP_V * (mult || 1) * sneakerBoost * (state.modifiers && state.modifiers.lowG ? .82 : 1);
  if (G.sneakers > 0) { G.sneakers--; notify(t('SUPER SAUT', 'SUPER JUMP'), .5); }
  p.coyote=0; p.jumpBuffer=0; p.pendingRoll=false; p.roll=0;
  p.grounded = false; p.state = 'jump'; G.jumps++;
  state.stats.jumps++;
  Audio2.sfx('jump');
  puff(p.x, p.y + .1, p.z, 7);
}
function useBoard() {
  if (G.boardT > 0) { notify(t('PLANCHE DÉJÀ ACTIVE', 'BOARD ACTIVE'), .8); return; }
  const cfg = G.boardReady;
  const stock = cfg ? (state.boardStock[cfg.id] || 0) : 0;
  if (!cfg || stock <= 0) { Audio2.sfx('nope'); notify(t('AUCUNE PLANCHE', 'NO BOARD'), .9); return; }
  state.boardStock[cfg.id] = stock - 1;
  const b = boardById(cfg.id);
  const dur = (b.dur || 18) + gearLevel('boardDur') * 2;
  G.boardT = dur; G.boardTotal = dur; G.boardId = cfg.id; G.boardUses++;
  state.stats.boards++;
  Audio2.sfx('board');
  notify(nm(b.name).toUpperCase(), 1.2);
  save();
  const pw = b.power;
  if (pw === 'magnet') G.magnet = Math.max(G.magnet, dur);
  if (pw === 'trail') G.trailOn = true;
  if (pw === 'lowRide') G.p.roll = Math.max(G.p.roll, dur);
  puff(G.p.x, G.p.y, G.p.z, 14);
}
function puff(x, y, z, n, col) {
  if (!state.settings.effects) return;
  for (let i = 0; i < n; i++) G.parts.push({ x, y, z, vx: rnd(.9, -.9), vy: rnd(2.2, .3), vz: rnd(.9, -.6), life: rnd(.55, .25), max: .55, c: col || '#e5c07b', r: rnd(4, 1.6) });
}

/* ---------------- boucle ---------------- */
function updateRun(dt) {
  if (G.state !== 'running') return;
  dt = Math.min(dt, .05);
  G.clock += dt; G.time += dt;
  const p = G.p;

  // vitesse
  const cruise = 19 + Math.min(21, G.time * .27) + (G.boardT > 0 ? 3 : 0);
  const targetSpeed = p.stumbleT > 0 ? cruise * .67 : cruise;
  G.speed = lerp(G.speed, targetSpeed, 1 - Math.pow(.001, dt));
  p.jumpBuffer = Math.max(0, p.jumpBuffer-dt); p.coyote = Math.max(0, p.coyote-dt);
  G.comboTimer=Math.max(0,G.comboTimer-dt); if(!G.comboTimer)G.combo=0;
  const dz = G.speed * dt;
  p.z += dz; G.z = p.z;
  p.phase += dz * .55;

  // latéral
  const tx = LANES[p.lane];
  const rate = (G.boardId && boardById(G.boardId).power === 'laneShift') ? 40 : 20;
  p.x = lerp(p.x, tx, 1 - Math.pow(.0001, dt * rate * .12));
  p.tilt = lerp(p.tilt || 0, 0, dt * 5);

  // vertical
  const wasGrounded=p.grounded;
  const ground = supportAt(p.x, p.z, p.y);
  G.currentGroundY = ground;
  if (G.glide > 0) {
    p.y = Math.max(ground, lerp(p.y, 4.6, dt * 3));
    p.vy = 0; p.grounded = false;

  } else if (G.pogo > 0) {
    p.vy -= grav() * dt; p.y += p.vy * dt;
    if (p.y <= ground) { p.y = ground; p.vy = JUMP_V * 1.12; Audio2.sfx('jump'); puff(p.x, p.y, p.z, 5); }
    G.pogo -= dt;
  } else {
    const glideBoard=G.boardId && boardById(G.boardId).power==='glide' && p.vy<0 && !p.pendingRoll;
    p.vy -= grav() * dt * (glideBoard ? .45 : 1);
    p.y += p.vy * dt;
    if (p.y <= ground) {
      if (!p.grounded) {
        Audio2.sfx('land');
        // particules d'atterrissage : étincelles si on est sur un toit de train, poussière sinon
        const onRoof = G.supportObj && G.supportObj.style === 'train';
        puff(p.x, ground, p.z, onRoof ? 14 : 5, onRoof ? '#ffd166' : '#8a7355');
      }
      p.y = ground; p.vy = 0; p.grounded = true; p.airJumps = 0;
      if (p.state === 'jump') p.state = 'run';
      if (p.pendingRoll) { p.pendingRoll=false; p.roll=.62; p.state='roll'; G.rolls++; Audio2.sfx('roll'); }
      if (p.jumpBuffer>0) doJump();
    } else {p.grounded=false; if(wasGrounded && p.vy<0)p.coyote=.105;}
  }
  // portage par un train express : sur un toit, le wagon emporte le coureur en avant
  if (p.grounded && G.supportObj && G.supportObj.style === 'train' && G.supportObj.isMoving && G.supportObj.speed > G.speed) {
    p.z += (G.supportObj.speed - G.speed) * dt;
    G.z = p.z;
  }
  // rampe : montée douce
  if (p.grounded && p.y > 0) G.roofTime += dt;

  // glissade
  if (p.roll > 0) { p.roll -= dt; if (p.roll <= 0) p.state = 'run'; }

  // pouvoirs / chronos
  ['x2', 'magnet', 'glide', 'invuln'].forEach(k => { if (G[k] > 0) G[k] = Math.max(0, G[k] - dt); });
  if (p.stumbleT > 0) p.stumbleT = Math.max(0, p.stumbleT - dt);
  if (G.sneakers > 0) { }
  if (G.boardT > 0) { G.boardT -= dt; if (G.boardT <= 0) { G.boardId = null; G.trailOn = false; notify(t('PLANCHE ÉPUISÉE', 'BOARD SPENT'), .8); } }
  if (G.boostT > 0) G.boostT -= Math.max(0, dz);
  if (G.noticeT > 0) G.noticeT -= dt;
  const sector = Math.floor(p.z / 700);
  if (sector !== G.sector) {
    G.sector = sector;
    if (sector > 0) {
      const roman = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(9, sector - 1)];
      notify(nm(G.dest.name).toUpperCase() + ' · ' + t('SECTEUR ', 'SECTOR ') + roman, 1.8);
    }
  }
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 3);

  // poursuite
  if (p.stumbleT <= 0 && G.chaser < 8) G.chaser = Math.min(8, G.chaser + dt * .55);
  if (G.chaser <= 0 && G.invuln <= 0) { caught(); return; }

  // score
  const scoreMult = G.mult * (G.x2 > 0 ? 2 : 1) * (G.boostT > 0 ? G.boostMult : 1) * (G.boardId && boardById(G.boardId).power === 'trail' ? 1.5 : 1);
  const add = dz * scoreMult * 1.0;
  G.score += add;
  if (G.rule.boardOnly && G.boardT <= 0) G.score -= add; // annulé hors planche

  if (G.lavaT > 0) G.lavaT = Math.max(0, G.lavaT - dt * .6);

  // objets
  updateObjects(dt);
  updateBots(dt);

  // particules
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const q = G.parts[i];
    q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += (q.vz - G.speed * .2) * dt; q.vy -= 6 * dt;
    if (q.life <= 0) G.parts.splice(i, 1);
  }
  for (let i = G.fx.length - 1; i >= 0; i--) { G.fx[i].t -= dt; if (G.fx[i].t <= 0) G.fx.splice(i, 1); }

  // spawn
  while (G.spawnZ < p.z + 300) spawnChunk();
  // nettoyage
  if (G.frames++ % 20 === 0) G.objs = G.objs.filter(o => o.z - p.z > -30);
  // particules ambiantes (poussière, étincelles, néons flottants)
  if (!G.ambientParts) G.ambientParts = [];
  if (Math.random() < 0.12) {
    G.ambientParts.push({
      x: (Math.random() < 0.5 ? -9 : 9) + rnd(2, -2),
      y: 1 + Math.random() * 7,
      z: p.z + 250 + rnd(150, -150),
      life: 2.5, max: 2.5,
      c: Math.random() < 0.5 ? 'rgba(190,195,210,.55)' : 'rgba(255,205,110,.45)',
      r: rnd(2, 0.6)
    });
  }
  for (let i = G.ambientParts.length - 1; i >= 0; i--) {
    const q = G.ambientParts[i];
    q.z -= G.speed * dt * 0.6;
    q.life -= dt;
    if (q.life <= 0 || q.z < p.z - 30) G.ambientParts.splice(i, 1);
  }

  // mots / défi chrono
  if (G.rule.time && G.time >= G.rule.time) { endRun('goal'); return; }
  if (G.rule.goalDist && p.z >= G.rule.goalDist) { endRun('goal'); return; }

  // tutoriel
  updateTutorial(dt);


}

/* ---------------- surfaces ---------------- */
function rampTop(o, z) {
  const z0 = o.z - o.d / 2, z1 = o.z + o.d / 2;
  const t = clamp((z - z0) / o.d, 0, 1);
  return o.h * t;
}
function supportAt(x, z, curY) {
  let best = 0;
  G.supportObj = null;
  for (const o of G.objs) {
    if (o.pick || !o.walk) continue;
    if (z < o.z - o.d / 2 + .05 || z > o.z + o.d / 2 - .05) continue;
    if (x < o.x - o.w / 2 + .08 || x > o.x + o.w / 2 - .08) continue;
    let top = o.h;
    if (o.type === 'ramp') top = rampTop(o, z);
    // toit de train : surface praticable seulement à ras du toit (marge d'accroche 0,35)
    // sinon on ne peut pas "coller" au flanc d'un wagon depuis le sol
    if (o.style === 'train' && curY < top - 0.35) continue;
    if (top <= curY + .8 && top > best) { best = top; G.supportObj = o; }
  }
  return best;
}

/* ---------------- objets ---------------- */
function updateObjects(dt) {
  const p = G.p;
  const dz = G.speed * dt;
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i];
    if (o.vz && (o.z-p.z)<95) o.z += o.vz * dt;
    if (o.vx && (o.z-p.z)<85) { o.x += o.vx * dt; if (o.x > LANES[2] || o.x < LANES[0]) {o.x=clamp(o.x,LANES[0],LANES[2]);o.vx*=-1;} }
    if (o.isMoving && !o.vz) {
      o.z += (o.speed - G.speed) * dt;
      // tangage latéral entre les rails (realisme Subway Surfers)
      o.swayPhase = (o.swayPhase || 0) + dt * 5;
      const baseX = LANES[o.swayLane != null ? o.swayLane : laneOf(o.x)];
      o.x = baseX + Math.sin(o.swayPhase) * 0.14;
    }
    if (!o.headlights && o.triggerZ != null && p.z >= o.triggerZ) {
      o.headlights = true;
      Audio2.blip(120, .35, 'sawtooth', .13, 2.4);
      Audio2.blip(250, .25, 'triangle', .09, 1.9);
    }
    const rel = o.z - p.z;
    if (o.pick) {
      // aimant
      if (G.magnet > 0 && !o.taken) {
        const dx = p.x - o.x, dz = p.z - o.z, dy = (p.y + 1) - o.y;
        if (Math.abs(dz) < 9 && Math.abs(dx) < 5) {
          o.x += dx * dt * 5; o.y += dy * dt * 5; o.z += dz * dt * 3;
        }
      }
      if (!o.taken && rel > -1.6 && rel < 1.3 && Math.abs(o.x - p.x) < 1.05) {
        const dyTop = p.y + (p.roll > 0 ? .9 : 1.75);
        if (o.y > p.y - .7 && o.y < dyTop + .55) { collect(o); }
      }
    } else if (o.style === 'lava') {
      const inZ = Math.abs(rel) < o.d / 2 + .3, inX = Math.abs(o.x - p.x) < o.w / 2 - .1;
      if (inZ && inX && p.y < .3) {
        G.lavaT += dt;
        if (G.lavaT > .3) { G.lavaT = 0; softHit(t('LAVE !', 'LAVA!')); }
      }
    } else {
      // collision
      const zO0 = o.z - o.d / 2, zO1 = o.z + o.d / 2;
      const zP0 = p.z - .38, zP1 = p.z + .38;
      if (zO1 > zP0 && zO0 < zP1) {
        const lateralGap=Math.abs(p.x-o.x)-o.w/2-PR;
        if (o.sev==='hard' && lateralGap>0 && lateralGap<.72 && G.time-p.lastLaneTime<.32 && p.y<o.h && !o.hit) o.closePass=true;
        const xO0 = o.x - o.w / 2, xO1 = o.x + o.w / 2;
        if (p.x + PR > xO0 + .06 && p.x - PR < xO1 - .06) {
          const y0 = o.y0 || 0, y1 = (o.y0 || 0) + o.h;
          const ph = p.roll > 0 ? .92 : PH;
          if (!o.hit && o.style==='barrier' && p.y>=y1-.04 && p.y<y1+1.8) o.cleanJump=true;
          if (!o.hit && o.style==='gate' && p.roll>0 && p.y<.2) o.cleanRoll=true;
          if (o.type === 'ramp') {
            const surf = rampTop(o, clamp(p.z, zO0, zO1));
            if (p.y + .8 < surf) softHit(t('RAMPE RATÉE', 'MISSED RAMP'));
          } else if (o.type === 'pad') {
            if (p.y < o.h + .3 && p.grounded) {
              p.vy = 21; p.grounded = false; Audio2.sfx('jump'); puff(p.x, p.y, p.z, 12);
              notify(t('PROPULSÉ !', 'LAUNCHED!'), .6);
            }
          } else if (o.style === 'train') {
            const topY = y1;
            o.topY = topY;
            const onRoof = p.y >= topY - 0.35 && p.y <= topY + 1.6;
            if (onRoof) {
              // toit praticable : le wagon devient le sol courant ;
              // courir, sauter et changer de voie d'un toit à l'autre sans collision
              if (p.vy <= 0 && p.y <= topY + 0.12) { p.y = topY; p.vy = 0; p.grounded = true; }
            } else {
              // sous le niveau du toit : impact frontal (face avant) ou latéral (flanc)
              const closing = dz - (o.vz || 0);
              const hitFace = closing > 0 && p.z + 0.38 > zO0 - 0.45 && (p.z - dz) + 0.38 <= zO0 + 0.45;
              if (hitFace) {
                // face avant : seule collision fatale (bouclier / planche sauf)
                if (!o.hit) { o.hit = true; hardHit(o); }
              } else {
                // flanc : stumble, retour dans la voie d'origine, secousse — pas de Game Over immédiat
                if (!o.hit) {
                  o.hit = true;
                  p.lane = p.prevLane != null ? p.prevLane : p.lane;
                  p.x = LANES[p.lane];
                  softHit(t('CHOC LATÉRAL', 'SIDE HIT'));
                }
              }
            }
          } else if (o.walk && p.y >= y1 - .5 && p.y < y1 + 1.4) {
            if (p.vy <= 0 && p.y <= y1 + .09) {p.y=y1; p.vy=0; p.grounded=true;}
          } else if (o.style === 'lava') {
            /* géré plus bas */
          } else if (p.y + .06 < y1 && p.y + ph > y0) {
            o.hit=true;
            if (o.sev === 'soft') softHit(t('CHOC', 'HIT'));
            else hardHit(o);
            if (G.state !== 'running') return;
          }
        }
      }
      if (!o.scored && rel < -o.d/2-.45) {
        o.scored=true;
        if(!o.hit && !G.glide && !G.invuln) {
          if(o.closePass) cleanMove(t('Frôlé','Near miss'));
          else if(o.cleanJump) cleanMove(t('Saut précis','Clean vault'));
          else if(o.cleanRoll) cleanMove(t('Glisse précise','Clean slide'));
        }
      }
      // comptabiliser les trains dépassés
      if (o.style === 'train' && !o.passed && rel < -o.d / 2 - 1) { o.passed = true; G.trainsPassed++; state.stats.trains++; }
    }
  }
}

function collect(o) {
  const p = G.p;
  o.taken = true;
  const idx = G.objs.indexOf(o); if (idx >= 0) G.objs.splice(idx, 1);
  if (o.type === 'coin') {
    let v = 1 + gearLevel('coinVal') * 2;
    if (G.boardId && boardById(G.boardId).power === 'coinBonus') v *= 2;
    G.coins += v; state.stats.coins += v;
    if (!G.rule.boardOnly || G.boardT > 0) G.score += 10 * G.mult * (G.x2 > 0 ? 2 : 1);
    Audio2.sfx('coin');
    if (state.settings.effects) G.fx.push({ type: 'coin', x: o.x, y: o.y, z: o.z, t: .35 });
  } else if (o.type === 'key') {
    G.keys++; Audio2.sfx('key'); notify('+1 ' + t('CLÉ', 'KEY'), .8);
    state.stats.keysFound = (state.stats.keysFound || 0) + 1;
  } else if (o.type === 'hunt') {
    G.hunt += todsEvent('tokens') ? 2 : 1; Audio2.sfx('key'); notify('+1 ' + t('JETON DE CHASSE', 'HUNT TOKEN'), .8);
    state.stats.huntTokens = (state.stats.huntTokens || 0) + 1;
  } else if (o.type === 'token') {
    G.tokens += todaysEvent().id === 'tokens' ? 2 : 1; Audio2.sfx('key'); notify('+1 ' + t('JETON', 'TOKEN'), .8);
    state.stats.tokensFound = (state.stats.tokensFound || 0) + 1;
  } else if (o.type === 'letter') {
    G.lettersGot.push(o.ch); Audio2.sfx('power');
    if (todaysEvent().id === 'word') { G.keys++; notify('+1 ' + t('CLÉ', 'KEY'), .7); }
    notify(o.ch + ' · ' + G.lettersGot.join(''), 1);
    checkWord();
  } else if (o.type === 'box') { openBoxInRun(o.kind); }
  else if (o.type === 'board') {
    G.boardT = 14 + gearLevel('boardDur') * 2; G.boardTotal = G.boardT; G.boardId = G.boardId || (G.boardReady ? G.boardReady.id : 'plank');
    G.trailOn = boardById(G.boardId).power === 'trail';
    Audio2.sfx('board'); notify(t('PLANCHE TROUVÉE', 'BOARD FOUND'), 1);
    state.stats.boards++;
  } else if (o.type === 'power') {
    applyPower(o.power);
  } else if (o.type === 'warning') { /* décor */ }

}
function applyPower(k) {
  Audio2.sfx('power');
  if (k === 'magnet') { G.magnet = 7 + gearLevel('magnet') * 1.4; notify(t('AIMANT', 'MAGNET'), 1); }
  if (k === 'x2') { G.x2 = 9 + gearLevel('x2') * 1.5; notify(t('SCORE ×2', 'SCORE ×2'), 1); }
  if (k === 'wing') { G.glide = 5.5 + gearLevel('wing') * 1.2; notify(t('AILES', 'WINGS'), 1); }
  if (k === 'sneaker') { G.sneakers = 3; notify(t('SUPER BASKETS ×3', 'SUPER SNEAKERS ×3'), 1); }
  if (k === 'pogo') { G.pogo = 9; notify(t('BÂTON SAUTEUR', 'POGO STICK'), 1); }
  if (k === 'shield') { G.shield = 1; notify(t('BOUCLIER', 'SHIELD'), 1); }
}
function checkWord() {
  const got = G.lettersGot.join('');
  if (G.word && got === G.word && !G.wordDone) {
    G.wordDone = true;
    const reward = 250 + 50 * G.word.length;
    state.coins += reward; state.keys += 1;
    notify(t('MOT COMPLET : +' + reward, 'WORD COMPLETE: +' + reward), 2);
    Audio2.sfx('reward');
    if (state.word.day === dayKey()) { state.word.done = true; }
  }
}
function openBoxInRun(kind) {
  G.boxesFound++;
  state.stats.boxes++;
  Audio2.sfx('box');
  const mult = todaysEvent().id === 'jackpot' ? 5 : 1;
  const jackpot = Math.random() < .06 * mult;
  let msg = '';
  if (jackpot) {
    const gain = 400 + rndi(0, 400);
    state.coins += gain; state.keys += 2;
    msg = t('JACKPOT ! +' + gain + ' fragments, +2 clés', 'JACKPOT! +' + gain + ' coins, +2 keys');
    Audio2.sfx('reward');
  } else {
    const r = Math.random();
    if (r < .38) { const g = 40 + rndi(0, 90); state.coins += g; msg = '+' + g + ' ' + t('fragments', 'coins'); }
    else if (r < .6) { applyPower(pick(['magnet', 'x2', 'wing', 'shield', 'sneaker'])); msg = t('Pouvoir temporaire', 'Temporary power'); }
    else if (r < .78) { state.keys += 1; msg = '+1 ' + t('clé', 'key'); }
    else if (r < .9) { state.hunt += 3; msg = '+3 ' + t('jetons de chasse', 'hunt tokens'); }
    else { state.tokens += 4; msg = '+4 ' + t('jetons', 'tokens'); }
  }
  notify(msg, 1.6);
  save();
}

/* ---------------- chocs ---------------- */
function softHit(msg) {
  const p = G.p;
  if (G.invuln > 0) return;
  if (G.shield > 0) { G.shield = 0; G.invuln = 1; Audio2.sfx('power'); notify(t('BOUCLIER BRISÉ', 'SHIELD BROKEN'), 1); return; }
  if (G.boardT > 0) { breakBoard(); return; }
  Audio2.sfx('hit');
  G.combo=0; G.comboTimer=0; G.stumbles++;
  G.chaser = Math.max(0, G.chaser - 2.0);
  G.shake = .7;
  p.stumbleT = .55; p.roll = 0; p.state = 'run';
  G.invuln = .7;
  notify(msg || t('TRÉBUCHE', 'STUMBLE'), .9);
  if (G.rule.team && G.team) { /* le coéquipier prend le relais */
    G.teamIndex = (G.teamIndex + 1) % 3;
    G.chaser = Math.min(8, G.chaser + 2);

    notify(t('RELAIS !', 'TAG!'), 1);
  }
  if (G.chaser <= 0) caught();
}
function breakBoard() {
  G.boardT = 0; G.boardId = null; G.trailOn = false;
  G.invuln = 1.4;
  Audio2.sfx('crash');
  G.shake = 1;
  notify(t('PLANCHE BRISÉE', 'BOARD BROKEN'), 1.2);
  puff(G.p.x, G.p.y + .4, G.p.z, 18);
}
function hardHit(o) {
  const p = G.p;
  if (G.invuln > 0) return;
  if (G.shield > 0) { G.shield = 0; G.invuln = 1.2; Audio2.sfx('power'); notify(t('BOUCLIER BRISÉ', 'SHIELD BROKEN'), 1); return; }
  if (G.boardT > 0) { breakBoard(); return; }
  crash(t('COLLISION', 'CRASH'));
}
function crash(reason) {
  if (G.state !== 'running') return;
  Audio2.sfx('crash');
  G.shake = 1.6;
  const p = G.p;
  p.y = Math.max(p.y, 0);
  if (G.callbacks.onRescueAsk) {
    G.state = 'rescue';
    G.callbacks.onRescueAsk(rescueCost());
  } else endRun('crash');
}
function caught() {
  Audio2.sfx('catch');
  G.shake = 1.8;
  if (G.callbacks.onRescueAsk) { G.state = 'rescue'; G.callbacks.onRescueAsk(rescueCost(), true); }
  else endRun('caught');
}
function rescueCost() {
  const base = 1;
  const raw = base * Math.pow(2, G.rescues);
  return Math.max(1, Math.round(raw * (1 - gearLevel('saveDisc') * .15)));
}
function cancelRescueTimer(){ if (G.rescueTimer) { clearInterval(G.rescueTimer); G.rescueTimer = null; } }
function doRescue(free = false) {
  if (G.state !== 'rescue') return false;
  const cost = free ? 0 : rescueCost();
  if (state.keys < cost) return false;
  state.keys -= cost; G.rescues++; state.stats.saves++;
  G.state = 'running'; G.invuln = 2.2; G.chaser = 6.5; G.p.stumbleT = 0; G.lavaT = 0;
  const p = G.p;
  // nettoyer la zone
  G.objs = G.objs.filter(o => o.pick || Math.abs(o.z - p.z) > 26 || Math.abs(o.x - p.x) > 3);
  p.y = supportAt(p.x, p.z, 99); p.vy = 0;
  Audio2.sfx('reward');
  save();
  return true;
}
function endRun(reason) {
  if (G.state === 'over' || G.state === 'idle') return;
  G.state = 'over';
  Audio2.stopMusic();
  const dist = Math.floor(G.p.z);
  const score = Math.floor(G.score);
  // bilan
  state.coins += G.coins + (state.boosts.doubleCoins ? G.coins : 0);
  state.keys += G.keys;
  state.tokens += G.tokens;
  state.hunt += G.hunt;
  state.stats.distance += dist;
  state.stats.runs++;
  state.best = Math.max(state.best, score);
  state.bestDistance = Math.max(state.bestDistance, dist);
  state.daily.coins += G.coins; state.daily.runs++; state.daily.distance += dist;
  state.daily.score = Math.max(state.daily.score, score);
  state.week.score = Math.max(state.week.score, score);
  state.history.push({ date: Date.now(), score, distance: dist, mode: G.mode.id, dest: G.dest.id });
  state.history = state.history.sort((a, b) => b.score - a.score).slice(0, 10);
  progressMissions({
    distanceTotal: dist, distance: dist, coinsTotal: G.coins, coinsRun: G.coins,
    jumps: G.jumps, rolls: G.rolls, roofs: Math.floor(G.roofTime / 2),
    trains: G.trainsPassed, boards: G.boardUses, runs: 1,
    keysFound: G.keys, words: G.wordDone ? 1 : 0, boxes: G.boxesFound, score
  }, true);
  state.season.tokens += Math.floor(dist / 90);
  if (G.rule.showdown) {
    state.stats.showdowns++;
    const won = (G.bots || []).every(b => !b.alive || b.z < G.p.z) && reason !== 'caught';
    if (won) { state.stats.showdownWins++; state.tokens += 6; }
    G.showdownWon = won;
  }
  save(true);
  Audio2.sfx(reason === 'goal' ? 'reward' : 'catch');
  if (G.callbacks.onEnd) G.callbacks.onEnd({
    reason, score, distance: dist, coins: G.coins, keys: G.keys, tokens: G.tokens, hunt: G.hunt,
    boxes: G.boxesFound, trains: G.trainsPassed, roofs: Math.floor(G.roofTime / 2),
    comboBest:G.comboBest, stylePoints:G.stylePoints, boardUses: G.boardUses, rescues: G.rescues, word: G.wordDone, won: G.showdownWon,
    mult: G.mult, rank: botRank()
  });
}

/* ---------------- bots (showdown) ---------------- */
function updateBots(dt) {
  if (!G.bots.length) return;
  const p = G.p;
  for (const b of G.bots) {
    if (!b.alive) continue;
    b.z += (b.speed) * dt;
    if (Math.random() < dt * .06) { b.speed *= .55; b.stun = 1.2; }
    if (b.stun > 0) { b.stun -= dt; } else b.speed = lerp(b.speed, 25 + Math.min(20, G.time * .4), dt);
    // esquive naïve
    const near = G.objs.find(o => !o.pick && Math.abs(o.z - b.z) < 9 && Math.abs(o.x - b.x) < 1.2);
    if (near) { const free = [0, 1, 2].find(i => !G.objs.some(o => !o.pick && Math.abs(o.z - b.z - 10) < 8 && Math.abs(o.x - LANES[i]) < 1.4)); if (free !== undefined) { b.lane = free; } else { b.stun = 1.4; b.speed = 12; } }
    b.x = lerp(b.x, LANES[b.lane], dt * 6);
    if (Math.abs(b.z - p.z) > 260) b.z = p.z + 160;
  }
  G.botRank = botRank();
}
function botRank() {
  if (!G.bots || !G.bots.length) return 1;
  return 1 + G.bots.filter(b => b.alive && b.z > G.p.z).length;
}

/* ---------------- tutoriel ---------------- */
const TUT = [
  { id: 'jump', fr: 'Saute au-dessus des braises', en: 'Jump over the embers', check: () => G.jumps > 0 },
  { id: 'move', fr: 'Change de voie vers la rangée de fragments', en: 'Switch lanes toward the coins', check: () => G.p.lane !== 1 },
  { id: 'ramp', fr: 'Monte sur le toit par la rampe', en: 'Run up the ramp onto the roof', check: () => G.roofTime > .4 },
  { id: 'roll', fr: 'Glisse sous le portique', en: 'Slide under the gate', check: () => G.rolls > 0 },
  { id: 'board', fr: 'Active ta planche pour absorber un choc', en: 'Activate your board to absorb a hit', check: () => G.boardUses > 0 }
];
function updateTutorial(dt) {
  if (!G.tutorial) return;
  const step = TUT[G.tutorial.step];
  if (!step) { finishTutorial(); return; }
  if (step.check()) {
    G.tutorial.step++;
    if (G.tutorial.step >= TUT.length) finishTutorial();
    else if (G.callbacks.onTutorial) G.callbacks.onTutorial(TUT[G.tutorial.step]);
    return;
  }
  if (G.callbacks.onTutorial && G.frames % 30 === 0) G.callbacks.onTutorial(step);
}
function finishTutorial() {
  G.tutorial = null;
  state.tutorial.done = true;
  state.coins += 150;
  if (G.callbacks.onTutorialDone) G.callbacks.onTutorialDone();
  save(true);
}
function todsEvent(id) { return todaysEvent().id === id; }
