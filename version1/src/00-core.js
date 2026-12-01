'use strict';
/* ============================================================
   RIFT RUNNER — ÉCLIPSE  ·  noyau (état, i18n, audio, icônes)
   ============================================================ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const rndi = (a, b) => Math.floor(rnd(b + 1, a));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const fmt = n => Math.floor(n).toLocaleString(S.lang === 'fr' ? 'fr-FR' : 'en-US');
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const weekKey = (d = new Date()) => { const t = new Date(d); const day = (t.getDay() + 6) % 7; t.setDate(t.getDate() - day); return dayKey(t); };
const monthKey = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1);
const daysBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

/* ---------------- i18n (FR / EN / ES) ---------------- */
const S = { lang: 'fr' };
function t(fr, en, es) {
  if (S.lang === 'en') return en;
  if (S.lang === 'es') return es || en;
  return fr;
}
function nm(o) { if (o == null) return ''; if (typeof o === 'string') return o; return o[S.lang] || o.fr || o.en || ''; }

/* ---------------- icônes SVG ---------------- */
const ICONS = {
  sliders:'<path d="M3 7h8m5 0h5M3 17h3m5 0h10"/><circle cx="13" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  rune: '<path d="M12 2l8 10-8 10-8-10z"/><path d="M12 6l4 6-4 6-4-6z" opacity=".55"/>',
  shard: '<path fill="currentColor" fill-opacity=".14" d="M12 1l7 10-7 12-7-12z"/><path d="M12 1l1 10-1 12M5 11l8 1 6-1"/>',
  key: '<circle cx="8" cy="8" r="4"/><path d="M11 11l8 8m-3-3 2-2m-4 0 2-2"/>',
  token: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10m-3-7h6m-6 4h6"/>',
  hunt: '<path d="M12 2l2.6 6.2L21 9l-5 4.2 1.6 6.6L12 16.4 6.4 19.8 8 13.2 3 9l6.4-.8z"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.2 5.2l2.1 2.1M16.7 16.7l2.1 2.1M18.8 5.2l-2.1 2.1M7.3 16.7l-2.1 2.1"/>',
  play: '<path fill="currentColor" stroke="none" d="M7 4l13 8-13 8z"/>',
  pause: '<path d="M8 4v16M16 4v16" stroke-width="3.4"/>',
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  sword: '<path d="M3 3l4 1 12 13-2 2L4 7z"/><path d="M5 20l3-3m-5-2l6 6m4-16l4-2 1 1-2 4"/>',
  scroll: '<path d="M6 3h13a2 2 0 012 2v3h-5V5a2 2 0 012-2"/><path d="M6 3a2 2 0 00-2 2v12m12-6v9a2 2 0 01-2 2H5a3 3 0 01-3-3v-1h10v2a2 2 0 004 0V11"/><path d="M7 8h6M7 12h6"/>',
  trophy: '<path d="M7 3h10v5c0 3.2-2.2 6-5 6s-5-2.8-5-6z"/><path d="M7 5H3v2c0 2.8 2 5 5 5m9-7h4v2c0 2.8-2 5-5 5m-4 2v4m-4 1h8"/>',
  shop: '<path d="M3 9l2-6h14l2 6"/><path d="M3 9h18v11H3z"/><path d="M9 20v-6h6v6"/>',
  map: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.4 3 14.2 0 18M12 3c-3 3.4-3 14.2 0 18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.4-4.2 4.4-6 8-6s6.6 1.8 8 6"/>',
  friends: '<circle cx="9" cy="8" r="3.4"/><path d="M2 20c1-3.6 3.6-5.4 7-5.4S15 16.4 16 20"/><path d="M16 5.2a3.4 3.4 0 010 6.4M18 20c-.4-2-1.2-3.6-2.4-4.7"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2v5m8-5v5"/>',
  box: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  gift: '<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M3 13h18M12 9v12"/><path d="M12 9C9 9 6 8 6 6a2.5 2.5 0 015 0c0 2 1 3 1 3s1-1 1-3a2.5 2.5 0 015 0c0 2-3 3-6 3z"/>',
  magnet: '<path d="M5 3v10a7 7 0 0014 0V3h-4v10a3 3 0 01-6 0V3z"/><path d="M5 8h4m6 0h4"/>',
  x2: '<path d="M4 5l6 7-6 7M14 5l6 7-6 7"/>',
  wings: '<path d="M12 20l-4-8-6-6 8 3 2 5 2-5 8-3-6 6z"/>',
  shield: '<path d="M12 2l8 4v6c0 4-4 8-8 10-4-2-8-6-8-10V6z"/><path d="M8 12l3 3 5-7"/>',
  sneaker: '<path d="M3 16h13l5 2v2H3z"/><path d="M3 16V9h4l3 4h4l4 3"/><path d="M7 9V6"/>',
  pogo: '<path d="M12 3v13"/><circle cx="12" cy="19" r="2.6"/><path d="M8 6h8M8 9h8"/>',
  board: '<rect x="2" y="14" width="20" height="4" rx="2"/><circle cx="7" cy="20" r="1.6"/><circle cx="17" cy="20" r="1.6"/>',
  train: '<rect x="5" y="3" width="14" height="13" rx="3"/><path d="M5 10h14M9 16l-2 4m10-4l2 4"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/>',
  ramp: '<path d="M2 20h20L8 6z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  flame: '<path d="M12 2c1 6 7 7 7 13a7 7 0 11-14 0c0-3 2-6 5-9 0 3 1 4 2 4 1-2 1-5 0-8z"/>',
  star: '<path d="M12 3l2.7 5.9 6.3.7-4.7 4.4 1.3 6.4L12 17.2 6.4 20.4 7.7 14 3 9.6l6.3-.7z"/>',
  medal: '<circle cx="12" cy="15" r="6"/><path d="M8 3l2 6m6-6l-2 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 010 18M12 3a15 15 0 000 18"/>',
  music: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/><path d="M9 18V5l12-2v13"/>',
  lang: '<path d="M3 5h9M7 3v2c0 4-2 7-4 8m2-5c0 3 2 5 5 6"/><path d="M11 21l4-11 4 11m-7-4h6"/>',
  camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13" r="4"/><path d="M8 7l2-3h4l2 3"/>',
  download: '<path d="M12 3v12m-5-5l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 21V9m-5 5l5-5 5 5M4 4h16"/>',
  cloud: '<path d="M6 18a4 4 0 010-8 6 6 0 0111.6-1.5A3.5 3.5 0 0118 18z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18 15l.9 2.1 2.1.9-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z"/>',
  warn: '<path d="M12 3l9 17H3z"/><path d="M12 9v5m0 3v.5"/>',
  news: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h10M7 16h6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 015 1c0 1.8-2.5 2-2.5 4"/><path d="M12 17.5v.4"/>',
  chevR: '<path d="M9 5l7 7-7 7"/>',
  chevL: '<path d="M15 5l-7 7 7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  redo: '<path d="M3 12a9 9 0 1115.5 6.2"/><path d="M21 5v6h-6"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  bolt: '<path d="M14 2l-9 12h6l-1 8 9-13h-6z"/>',
  skull: '<path d="M12 2a8 8 0 00-8 8c0 3 1.5 4.6 3 5.6V20h10v-4.4c1.5-1 3-2.6 3-5.6a8 8 0 00-8-8z"/><circle cx="9" cy="10" r="1.4" fill="currentColor"/><circle cx="15" cy="10" r="1.4" fill="currentColor"/><path d="M10 15h4"/>',
  leave: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  tap: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>'
};
function icon(name, cls = '') {
  const p = ICONS[name] || ICONS.star;
  return '<i data-icon="' + name + '" class="ic ' + cls + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg></i>';
}

/* ---------------- état / sauvegarde ---------------- */
const SAVE_KEY = 'riftRunner.eclipse.v2';
function freshState() {
  return {
    v: 2,
    lang: 'fr',
    coins: 250, keys: 3, tokens: 0, hunt: 0,
    best: 0, bestDistance: 0,
    history: [],
    chars: ['ash'], char: 'ash',
    outfits: { ash: ['default'] }, outfit: {},
    boards: ['plank'], board: 'plank', boardStock: { plank: 3 }, boardActive: null,
    gear: { magnet: 0, x2: 0, glide: 0, wing: 0, headstart: 0, boost: 0, boardDur: 0, coinVal: 0, saveDisc: 0, jetpack: 0 },
    upgrades: {},
    consumables: { headstart: 0, mega: 0, boost: 0, megaBoost: 0 },
    powerLevel: 1, missionSet: 0, missionProgress: {}, missionIndex: 0, missionDone: {}, missionSkips: 0,
    daily: { day: dayKey(), quests: [], claimed: [], coins: 0, runs: 0, distance: 0, score: 0, chest: 0, tiers: [] },
    week: { key: weekKey(), score: 0, rank: 0, claimed: false, entries: null },
    streak: { count: 0, last: '', calendar: {} },
    box: { mini: 0, mystery: 0, super: 0, token: 0, lastMini: '' },
    word: { day: '', word: '', letters: [], collected: [], done: false, reward: 0 },
    season: { id: 's1', start: '2026-11-24', end: '2026-12-21', tokens: 0, tier: 0, claimed: [], quests: {} },
    collections: {}, collPoints: 0, collClaimed: [],
    achievements: {},
    destinations: ['citadel'], dest: 'citadel',
    stats: { runs: 0, jumps: 0, rolls: 0, distance: 0, coins: 0, boards: 0, saves: 0, trains: 0, roofs: 0, boxes: 0, showdowns: 0, showdownWins: 0, missions: 0 },
    records: [], friends: [], friendCode: null,
    profile: { name: 'Coureur', avatar: 'rune', frame: 'none', show: ['destinations', 'collection', 'medals'], medals: [] },
    settings: { music: true, sfx: true, musicVol: .32, sfxVol: .6, effects: true, shake: true, sens: 1, invert: false, lang: 'fr', boombox: 'auto', hints: true, quality: 1 },
    unlocks: { tower: false },
    tutorial: { done: false, step: 0 },
    news: { read: [] },
    ads: { last: '' },
    mode: 'classic',
    modifiers: { lowG: false, mirror: false },
    prevMode: 'classic',
    pendingRun: null,
    cloud: { user: '', synced: '', code: '' },
    boosts: { doubleCoins: false }
  };
}
let state = freshState();
function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (!raw) return;
    const base = freshState();
    state = deepMerge(base, raw);
  } catch (e) { console.warn('save illisible', e); }
}
function deepMerge(base, over) {
  if (Array.isArray(base)) return Array.isArray(over) ? over : base;
  if (base && typeof base === 'object') {
    const out = Array.isArray(over) ? base : Object.assign({}, base);
    if (over && typeof over === 'object') for (const k in over) out[k] = k in base ? deepMerge(base[k], over[k]) : over[k];
    return out;
  }
  return over === undefined ? base : over;
}
let saveTimer = 0;
function save(now) {
  clearTimeout(saveTimer);
  const write = () => {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { }
    paintWallet();
  };
  if (now) write(); else saveTimer = setTimeout(write, 220);
}
function resetSave() { localStorage.removeItem(SAVE_KEY); state = freshState(); save(true); }

/* ---------------- audio ---------------- */
const Audio2 = {
  ctx: null, master: null, musicGain: null, sfxGain: null,
  music: { on: false, track: null, step: 0, next: 0, timer: 0 },
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = .9; this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = state.settings.musicVol; this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = state.settings.sfxVol; this.sfxGain.connect(this.master);
  },
  ok() { return this.ctx && this.ctx.state === 'running'; },
  blip(freq, dur, type = 'sine', vol = .18, slide = 0, dest) {
    if (!this.ok() || !state.settings.sfx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), now = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), now + dur);
    g.gain.setValueAtTime(.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + .008);
    g.gain.exponentialRampToValueAtTime(.0001, now + dur);
    o.connect(g); g.connect(dest || this.sfxGain); o.start(now); o.stop(now + dur + .02);
  },
  noise(dur = .2, vol = .18, freq = 900, q = 1) {
    if (!this.ok() || !state.settings.sfx) return;
    const c = this.ctx, n = c.sampleRate * dur, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = c.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(this.sfxGain); src.start();
  },
  sfx(name) {
    if (!this.ok() || !state.settings.sfx) return;
    switch (name) {
      case 'coin': this.blip(920, .09, 'triangle', .13, 1.9); break;
      case 'key': this.blip(680, .18, 'square', .11, 2.2); setTimeout(() => this.blip(1180, .2, 'triangle', .1, 1.4), 70); break;
      case 'jump': this.blip(240, .16, 'sine', .12, 2.6); break;
      case 'land': this.noise(.11, .1, 420, .8); break;
      case 'roll': this.noise(.26, .12, 700, .7); break;
      case 'power': this.blip(420, .1, 'triangle', .13, 1.6); setTimeout(() => this.blip(760, .18, 'triangle', .12, 1.5), 80); break;
      case 'hit': this.noise(.22, .3, 240, .6); this.blip(140, .3, 'sawtooth', .16, .4); break;
      case 'crash': this.noise(.5, .35, 160, .5); this.blip(90, .5, 'square', .18, .35); break;
      case 'catch': this.blip(200, .6, 'sawtooth', .2, .25); this.noise(.6, .3, 300, .4); break;
      case 'board': this.blip(520, .1, 'sawtooth', .1, 1.5); this.noise(.3, .1, 1400, 1.2); break;
      case 'ui': this.blip(430, .06, 'sine', .08, 1.4); break;
      case 'buy': this.blip(560, .1, 'triangle', .12, 1.5); setTimeout(() => this.blip(840, .16, 'triangle', .1, 1.3), 70); break;
      case 'nope': this.blip(200, .14, 'square', .1, .7); break;
      case 'reward': [0, 90, 180, 300].forEach((d, i) => setTimeout(() => this.blip([520, 660, 780, 1040][i], .22, 'triangle', .11, 1.1), d)); break;
      case 'box': this.noise(.18, .12, 1100, .9); setTimeout(() => this.blip(700, .2, 'triangle', .12, 2), 60); break;
      case 'portal': this.blip(160, .5, 'sine', .12, 4); break;
      case 'count': this.blip(880, .07, 'square', .08); break;
    }
  },
  /* --- séquenceur musical procédural --- */
  TRACKS: null,
  playTrack(id) {
    this.init();
    if (!this.ok()) return;
    if (!state.settings.music || id === 'none') { this.stopMusic(); return; }
    if (this.music.track === id && this.music.on) return;
    this.music.track = id; this.music.on = true; this.music.step = 0; this.music.next = this.ctx.currentTime + .1;
    clearInterval(this.music.timer);
    this.music.timer = setInterval(() => this.tick(), 60);
  },
  stopMusic() { this.music.on = false; clearInterval(this.music.timer); },
  tick() {
    if (!this.ok() || !this.music.on) return;
    const th = (this.TRACKS || {})[this.music.track] || (this.TRACKS || {})['citadel'];
    if (!this.music.track) this.music.track = 'citadel';
    const spb = 60 / th.bpm / 2;
    while (this.music.next < this.ctx.currentTime + .35) {
      this.playStep(th, this.music.step, this.music.next, spb);
      this.music.step = (this.music.step + 1) % 32;
      this.music.next += spb;
    }
  },
  playStep(th, step, time, spb) {
    const c = this.ctx;
    const root = th.root;
    const chordIdx = Math.floor(step / 8) % th.chords.length;
    const chord = th.chords[chordIdx];
    const sc = th.scale;
    const note = (deg, oct = 0) => root * Math.pow(2, (sc[((deg % sc.length) + sc.length) % sc.length] + 12 * oct) / 12);
    if (state.settings.music) {
      // basse
      if (step % 4 === 0) this.mnote(note(chord[0], -2), spb * 3.4, 'triangle', .18, time, this.musicGain);
      // arpège
      if (step % 2 === 0) this.mnote(note(chord[(step / 2) % chord.length] + (step % 8 === 0 ? 0 : 1), 0), spb * 1.6, th.lead || 'square', th.leadVol || .045, time, this.musicGain);
      // pad
      if (step % 16 === 0) { chord.forEach((d, i) => this.mnote(note(d, 0), spb * 15, 'sine', .03, time, this.musicGain)); }
      // percussion
      if (th.perc !== false) {
        if (step % 8 === 0) this.drum(time, 'kick');
        if (step % 8 === 4) this.drum(time, 'snare');
        if (step % 2 === 1) this.drum(time, 'hat', .35);
      }
      if (step === 0 && th.bell) this.mnote(note(4, 1), spb * 6, 'triangle', .05, time, this.musicGain);
    }
  },
  mnote(freq, dur, type, vol, time, dest) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(.0001, time);
    g.gain.exponentialRampToValueAtTime(vol, time + .02);
    g.gain.exponentialRampToValueAtTime(.0001, time + dur);
    o.connect(g); g.connect(dest || this.musicGain); o.start(time); o.stop(time + dur + .03);
  },
  drum(time, kind, vol = 1) {
    if (!this.ok()) return;
    const c = this.ctx;
    if (kind === 'kick') {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(140, time); o.frequency.exponentialRampToValueAtTime(48, time + .16);
      g.gain.setValueAtTime(.22 * vol, time); g.gain.exponentialRampToValueAtTime(.0001, time + .18);
      o.connect(g); g.connect(this.musicGain); o.start(time); o.stop(time + .2);
    } else {
      const n = c.sampleRate * (kind === 'hat' ? .05 : .13), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = c.createBufferSource(); src.buffer = buf;
      const f = c.createBiquadFilter(); f.type = kind === 'hat' ? 'highpass' : 'bandpass';
      f.frequency.value = kind === 'hat' ? 7000 : 1600; f.Q.value = .8;
      const g = c.createGain(); g.gain.value = (kind === 'hat' ? .05 : .13) * vol;
      src.connect(f); f.connect(g); g.connect(this.musicGain); src.start(time);
    }
  }
};

/* ---------------- ui helpers ---------------- */
let toastTimer = 0;
function toast(msg, ms = 2200) {
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function walletHTML() {
  return '<span class="wallet" title="' + t('Fragments', 'Coins') + '">' + icon('shard') + '<b>' + fmt(state.coins) + '</b></span>' +
    '<span class="wallet keys" title="' + t('Clés', 'Keys') + '">' + icon('key') + '<b>' + fmt(state.keys) + '</b></span>' +
    '<span class="wallet tok" title="' + t('Jetons d\'événement', 'Event tokens') + '">' + icon('token') + '<b>' + fmt(state.tokens) + '</b></span>' +
    '<span class="wallet hunt" title="' + t('Jetons de chasse', 'Hunt tokens') + '">' + icon('hunt') + '<b>' + fmt(state.hunt) + '</b></span>';
}
function paintWallet() { const w = $('#wallet'); if (w) w.innerHTML = walletHTML(); }
