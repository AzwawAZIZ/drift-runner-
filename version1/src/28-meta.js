/* ============================================================
   MÉTA-JEU  ·  économie, missions, saisons, boîtes, classements
   ============================================================ */

function genCode() { return (Math.random().toString(36).slice(2, 7) + '-' + Math.random().toString(36).slice(2, 6)).toUpperCase(); }

function ensureDaily() {
  const d = dayKey();
  if (!state.daily.prog) state.daily.prog = {};
  if (state.daily.day !== d) {
    state.daily = { day: d, quests: rollDailyQuests(d).map(q => q.id), claimed: [], coins: 0, runs: 0, distance: 0, score: 0, chest: 0, tiers: [], prog: {}, chestCount: 0 };
  }
  if (!state.daily.quests || !state.daily.quests.length) state.daily.quests = rollDailyQuests(d).map(q => q.id);
  if (state.week.key !== weekKey()) { state.week = { key: weekKey(), score: 0, claimed: false, entries: null }; }
  if (state.word.day !== d) { state.word = { day: d, word: wordOfDay(), done: false }; G.letterIdx = 0; }
  if (!state.friendCode) state.friendCode = genCode();
  if (state.box.lastMini !== d) { state.box.mini = (state.box.mini || 0) + 1; state.box.lastMini = d; }
  if (state.streak.last !== d) state.canClaimStreak = true;
  const s = currentSeason();
  if (!s.active && state.season.id === SEASON.id) { /* saison terminée, on laisse l'historique */ }
}

/* ---------------- quêtes & missions ---------------- */
function trackDaily(map) {
  ensureDaily();
  for (const k in map) state.daily.prog[k] = (state.daily.prog[k] || 0) + map[k];
}
function dailyQuestState() {
  ensureDaily();
  return (state.daily.quests || []).map(id => {
    const q = DAILY_QUEST_POOL.find(x => x.id === id) || DAILY_QUEST_POOL[0];
    const prog = Math.min(q.goal, state.daily.prog[q.stat] || 0);
    return { ...q, prog, claimed: (state.daily.claimed || []).includes(q.id), ready: prog >= q.goal && !(state.daily.claimed || []).includes(q.id) };
  });
}
function claimDailyQuest(id) {
  const q = dailyQuestState().find(x => x.id === id);
  if (!q || !q.ready) return false;
  state.coins += q.reward; state.daily.claimed.push(id);
  state.tokens += 2;
  save(true); Audio2.sfx('reward'); toast('+' + q.reward + ' ' + t('fragments', 'coins'));
  return true;
}
function progressMissions(delta) {
  const list = currentMissions();
  for (const m of list) {
    const type = MISSION_TYPES.find(x => x.id === m.type);
    if (!type) continue;
    const add = delta[type.stat] || 0;
    if (!add) continue;
    const prev = state.missionProgress[m.id] || 0;
    state.missionProgress[m.id] = m.perRun ? Math.max(prev, add) : prev + add;
  }
}
function missionState() {
  return currentMissions().map(m => {
    const prog = Math.min(m.goal, state.missionProgress[m.id] || 0);
    const claimed = !!(state.missionDone[m.id]);
    return { ...m, prog, claimed, ready: prog >= m.goal && !claimed };
  });
}
function claimMission(id) {
  const m = missionState().find(x => x.id === id);
  if (!m || !m.ready) return false;
  state.missionDone[id] = true;
  state.coins += m.reward;
  if (m.keys) state.keys += m.keys;
  state.tokens += 2;
  const set = currentMissions();
  const allDone = set.every(x => state.missionDone[x.id]);
  if (allDone) {
    state.missionSet = Math.min(MISSION_SETS - 1, state.missionSet + 1);
    const bonus = 150 + state.missionSet * 50;
    state.coins += bonus;
    state.keys += 1;
    toast(t('Série terminée ! Multiplicateur ×' + (1 + state.missionSet * 2) + ' · +' + bonus, 'Set complete! Multiplier ×' + (1 + state.missionSet * 2) + ' · +' + bonus), 3200);
    Audio2.sfx('reward');
  } else toast('+' + m.reward + ' ' + t('fragments', 'coins'));
  Audio2.sfx('buy');
  save(true);
  return true;
}
function skipMission(id) {
  if (state.keys < 2) { Audio2.sfx('nope'); toast(t('2 clés requises', '2 keys required')); return false; }
  state.keys -= 2; state.missionDone[id] = true;
  save(true); toast(t('Mission passée', 'Mission skipped'));
  return true;
}

/* ---------------- succès ---------------- */
function achTier(a) {
  const v = state.stats[a.stat] || 0;
  let tier = 0;
  for (let i = 0; i < a.tiers.length; i++) if (v >= a.tiers[i]) tier = i + 1;
  return { tier, value: v, next: a.tiers[Math.min(tier, a.tiers.length - 1)], done: tier >= a.tiers.length };
}
function claimAch(a) {
  const key = a.id + ':' + achTier(a).tier;
  if (state.achievements[a.id] === achTier(a).tier || achTier(a).tier === 0) return false;
  state.achievements[a.id] = achTier(a).tier;
  const names = ['bronze', 'argent', 'or', 'diamant'];
  const gain = 150 * achTier(a).tier;
  state.coins += gain; state.tokens += 3;
  toast(t('Succès ' + names[achTier(a).tier - 1] + ' · +' + gain, 'Achievement ' + names[achTier(a).tier - 1] + ' · +' + gain));
  Audio2.sfx('reward'); save(true); return true;
}

/* ---------------- collections ---------------- */
function collState(c) {
  const have = c.members.filter(id => state.chars.includes(id)).length + c.boards.filter(id => state.boards.includes(id)).length;
  const total = c.members.length + c.boards.length;
  const pts = have * 10;
  return { have, total, pts, complete: have >= total, claimed: state.collClaimed.includes(c.id) };
}
function claimCollection(id) {
  const c = COLLECTIONS.find(x => x.id === id);
  const st = collState(c);
  if (!st.complete || st.claimed) return false;
  state.collClaimed.push(id);
  state.coins += c.reward; state.keys += 2;
  toast(t('Collection complétée · +' + c.reward, 'Collection complete · +' + c.reward));
  Audio2.sfx('reward'); save(true); return true;
}
function collPoints() {
  return COLLECTIONS.reduce((n, c) => n + collState(c).pts, 0);
}

/* ---------------- saison ---------------- */
function seasonTier() {
  const tk = state.season.tokens || 0;
  let tier = 0;
  for (const tr of SEASON.tiers) if (tk >= tr.need) tier = tr.n;
  return tier;
}
function claimSeasonTier(n) {
  const tr = SEASON.tiers.find(x => x.n === n);
  if (!tr || state.season.tokens < tr.need || state.season.claimed.includes(n)) return false;
  state.season.claimed.push(n);
  applyReward(tr.reward);
  Audio2.sfx('reward'); save(true);
  return true;
}
function applyReward(r) {
  if (!r) return;
  if (r.coins) state.coins += r.coins;
  if (r.keys) state.keys += r.keys;
  if (r.hunt) state.hunt += r.hunt;
  if (r.tokens) state.tokens += r.tokens;
  if (r.box) state.box[r.box] = (state.box[r.box] || 0) + 1;
  if (r.board && !state.boards.includes(r.board)) { state.boards.push(r.board); state.boardStock[r.board] = (state.boardStock[r.board] || 0) + 2; }
  if (r.char && !state.chars.includes(r.char)) state.chars.push(r.char);
}

/* ---------------- boîtes ---------------- */
function boxCount(kind) { return state.box[kind] || 0; }
function grantBox(kind, n = 1) { state.box[kind] = (state.box[kind] || 0) + n; save(); }
function openBox(kind) {
  if ((state.box[kind] || 0) <= 0) return null;
  state.box[kind]--;
  state.stats.boxes++;
  Audio2.sfx('box');
  const jackpotMod = todaysEvent().id === 'jackpot' ? 4 : 1;
  const luck = { mini: .02, mystery: .07, super: .16, token: .1 }[kind] || .05;
  const jackpot = Math.random() < luck * jackpotMod;
  let out = { jackpot, lines: [] };
  if (jackpot) {
    const coins = 800 + rndi(0, 700);
    out.lines.push({ icon: 'shard', txt: '+' + fmt(coins) + ' ' + t('fragments', 'coins') });
    state.coins += coins; state.keys += 2; state.tokens += 5;
    out.lines.push({ icon: 'key', txt: '+2 ' + t('clés', 'keys') });
    out.lines.push({ icon: 'token', txt: '+5 ' + t('jetons', 'tokens') });
  } else {
    const pool = kind === 'mini' ? ['coins', 'coins', 'power'] :
      kind === 'token' ? ['tokens', 'tokens', 'hunt', 'coins'] :
        kind === 'super' ? ['board', 'char', 'coins', 'keys', 'hunt'] :
          ['coins', 'coins', 'keys', 'hunt', 'power', 'board'];
    for (let i = 0; i < (kind === 'mini' ? 1 : kind === 'super' ? 3 : 2); i++) {
      const p = pick(pool);
      if (p === 'coins') { const n = (kind === 'mini' ? 40 : 90) + rndi(0, 120); state.coins += n; out.lines.push({ icon: 'shard', txt: '+' + fmt(n) + ' ' + t('fragments', 'coins') }); }
      if (p === 'keys') { state.keys += 1; out.lines.push({ icon: 'key', txt: '+1 ' + t('clé', 'key') }); }
      if (p === 'tokens') { state.tokens += 6; out.lines.push({ icon: 'token', txt: '+6 ' + t('jetons', 'tokens') }); }
      if (p === 'hunt') { state.hunt += 4; out.lines.push({ icon: 'hunt', txt: '+4 ' + t('jetons de chasse', 'hunt tokens') }); }
      if (p === 'power') {
        const b = pick(Object.keys(state.boardStock));
        state.boardStock[b] = (state.boardStock[b] || 0) + 1;
        out.lines.push({ icon: 'board', txt: '+1 ' + nm(boardById(b).name) });
      }
      if (p === 'board') {
        const owned = BOARDS.filter(b => !state.boards.includes(b.id));
        if (owned.length && Math.random() < .5) { const b = pick(owned); state.boards.push(b.id); state.boardStock[b.id] = (state.boardStock[b.id] || 0) + 2; out.lines.push({ icon: 'board', txt: nm(b.name) + ' ' + t('débloquée', 'unlocked') }); }
        else { state.boardStock.plank = (state.boardStock.plank || 0) + 3; out.lines.push({ icon: 'board', txt: '+3 ' + nm(BOARDS[0].name) }); }
      }
      if (p === 'char') {
        const owned = CHARACTERS.filter(c => !state.chars.includes(c.id) && !c.seasonOnly);
        if (owned.length && Math.random() < .35) { const ch = pick(owned); state.chars.push(ch.id); out.lines.push({ icon: 'user', txt: nm(ch.name) + ' ' + t('rejoint', 'joined') }); }
        else { state.coins += 250; out.lines.push({ icon: 'shard', txt: '+250 ' + t('fragments', 'coins') }); }
      }
    }
  }
  state.collPoints = collPoints();
  save(true);
  return out;
}
function buyBox(kind) {
  const price = { mini: 150, mystery: 500, super: 1200, token: 8 }[kind];
  const cur = kind === 'token' ? 'tokens' : 'coins';
  const have = state[cur];
  if (have < price) { Audio2.sfx('nope'); toast(t('Ressource insuffisante', 'Not enough resources')); return false; }
  state[cur] -= price; grantBox(kind);
  Audio2.sfx('buy'); save(true);
  return true;
}

/* ---------------- achats ---------------- */
function canAfford(cur, cost) { return cur === 'season' ? state.season.tokens >= cost : (state[cur] || 0) >= cost; }
function payCur(cur, cost) {
  if (cur === 'season') state.season.tokens -= cost; else state[cur] -= cost;
}
function buyCharacter(id) {
  const c = charById(id);
  if (state.chars.includes(id)) { equipCharacter(id); return true; }
  if (c.seasonOnly) { toast(t('Exclusivité de saison', 'Season exclusive')); return false; }
  if (!canAfford(c.cur, c.cost)) { Audio2.sfx('nope'); toast(t('Il manque ', 'Missing ') + (c.cost - (state[c.cur] || 0))); return false; }
  payCur(c.cur, c.cost);
  state.chars.push(id);
  if (!state.outfits[id]) state.outfits[id] = ['default'];
  equipCharacter(id);
  Audio2.sfx('buy'); state.collPoints = collPoints(); save(true);
  toast(nm(c.name) + ' ' + t('rejoint votre équipe', 'joined your team'));
  return true;
}
function equipCharacter(id) {
  if (!state.chars.includes(id)) return false;
  state.char = id; Audio2.sfx('ui'); save(true); return true;
}
function buyOutfit(charId, outfitId) {
  const o = (OUTFITS[charId] || []).find(x => x.id === outfitId);
  if (!o) return false;
  state.outfits[charId] = state.outfits[charId] || ['default'];
  if (!state.outfits[charId].includes(outfitId)) {
    if (state.coins < o.cost) { Audio2.sfx('nope'); toast(t('Fragments insuffisants', 'Not enough coins')); return false; }
    state.coins -= o.cost; state.outfits[charId].push(outfitId);
  }
  state.outfit[charId] = outfitId;
  Audio2.sfx('buy'); save(true); return true;
}
function buyBoard(id) {
  const b = boardById(id);
  if (state.boards.includes(id)) { equipBoard(id); return true; }
  if (!canAfford(b.cur, b.cost)) { Audio2.sfx('nope'); toast(t('Il manque ', 'Missing ') + (b.cost - (state[b.cur] || 0))); return false; }
  payCur(b.cur, b.cost);
  state.boards.push(id);
  state.boardStock[id] = (state.boardStock[id] || 0) + 3;
  state.board = id;
  Audio2.sfx('buy'); state.collPoints = collPoints(); save(true);
  toast(nm(b.name) + ' ' + t('débloquée', 'unlocked'));
  return true;
}
function equipBoard(id) { if (!state.boards.includes(id)) return false; state.board = id; Audio2.sfx('ui'); save(true); return true; }
function buyBoardStock(id, n = 1) {
  const cost = 90 * n;
  if (state.coins < cost) { Audio2.sfx('nope'); toast(t('Fragments insuffisants', 'Not enough coins')); return false; }
  state.coins -= cost; state.boardStock[id] = (state.boardStock[id] || 0) + n;
  Audio2.sfx('buy'); save(true); return true;
}
function buyGear(id) {
  const g = GEAR_BY[id], lvl = gearLevel(id);
  if (lvl >= g.max) return false;
  const cost = g.cost * (lvl + 1);
  if (state.coins < cost) { Audio2.sfx('nope'); toast(t('Il manque ', 'Missing ') + (cost - state.coins)); return false; }
  state.coins -= cost; state.gear[id] = lvl + 1;
  Audio2.sfx('buy'); save(true); toast(nm(g.name) + ' · ' + t('niveau ', 'level ') + (lvl + 1));
  return true;
}
function buyBooster(id, n = 1) {
  const b = BOOST_BY[id];
  const cost = b.price * n, cur = b.cur;
  if ((state[cur] || 0) < cost) { Audio2.sfx('nope'); toast(t('Ressource insuffisante', 'Not enough resources')); return false; }
  state[cur] -= cost; state.consumables[id] = (state.consumables[id] || 0) + n;
  Audio2.sfx('buy'); save(true); return true;
}
function claimOffer(id) {
  const o = OFFERS.find(x => x.id === id);
  if (!o) return false;
  applyReward({ coins: o.give.coins, keys: o.give.keys, hunt: o.give.hunt, tokens: o.give.tokens, box: o.give.boxes ? 'token' : undefined });
  if (o.give.boxes && o.give.boxes.token) state.box.token += o.give.boxes.token;
  if (o.give.boards) o.give.boards.forEach(b => { if (!state.boards.includes(b)) state.boards.push(b); state.boardStock[b] = (state.boardStock[b] || 0) + 3; });
  if (o.give.chars) o.give.chars.forEach(c => { if (!state.chars.includes(c)) state.chars.push(c); });
  if (o.give.doubleCoins) state.boosts.doubleCoins = true;
  state.purchased = state.purchased || {};
  state.purchased[id] = true;
  Audio2.sfx('reward'); save(true);
  toast(t('Achat simulé · contenu livré', 'Simulated purchase · content delivered'));
  return true;
}
function watchAd(idx) {
  ensureDaily();
  const today = dayKey();
  state.ads = state.ads || {};
  const key = 'ad' + idx;
  if (state.ads[today + key]) { toast(t('Déjà utilisé aujourd’hui', 'Already used today')); return false; }
  state.ads[today + key] = true;
  const r = AD_REWARDS[idx];
  if (r && r.gives) r.gives();
  Audio2.sfx('reward'); save(true);
  toast(t('Récompense publicitaire obtenue', 'Ad reward granted'));
  return true;
}

/* ---------------- connexion quotidienne ---------------- */
const LOGIN_REWARDS = [
  { icon: 'shard', coins: 150 }, { icon: 'key', keys: 1 }, { icon: 'shard', coins: 300 },
  { icon: 'box', box: 'mystery' }, { icon: 'key', keys: 2 }, { icon: 'hunt', hunt: 10 },
  { icon: 'gift', coins: 800, keys: 2 }
];
function canClaimStreak() { ensureDaily(); return state.streak.last !== dayKey(); }
function claimStreak() {
  ensureDaily();
  if (!canClaimStreak()) return false;
  const d = dayKey();
  const y = new Date(Date.now() - 86400000);
  const contiguous = state.streak.last === dayKey(y);
  state.streak.count = contiguous ? Math.min(7, (state.streak.count || 0) + 1) : 1;
  state.streak.last = d;
  const r = LOGIN_REWARDS[state.streak.count - 1];
  applyReward({ coins: r.coins, keys: r.keys, hunt: r.hunt, box: r.box });
  Audio2.sfx('reward'); save(true);
  toast(t('Jour ' + state.streak.count + ' réclamé', 'Day ' + state.streak.count + ' claimed'));
  return true;
}
/* jauge de fragments quotidienne → coffres */
function dailyChests() {
  ensureDaily();
  const n = Math.floor((state.daily.prog.coins || 0) / 220);
  return { total: n, claimed: state.daily.chest || 0 };
}
function claimChest() {
  ensureDaily();
  const { total, claimed } = dailyChests();
  if (claimed >= total) return false;
  state.daily.chest = claimed + 1;
  state.coins += 200; state.keys += 1;
  Audio2.sfx('reward'); save(true);
  toast(t('Coffre de fragments · +200 fragments, +1 clé', 'Coin chest · +200 coins, +1 key'));
  return true;
}
const DAILY_SCORE_TIERS = [5000, 12000, 22000, 40000, 65000];
function claimScoreTier(i) {
  ensureDaily();
  const need = DAILY_SCORE_TIERS[i];
  if ((state.daily.score || 0) < need || (state.daily.tiers || []).includes(i)) return false;
  state.daily.tiers.push(i);
  state.coins += 150 + i * 120; state.tokens += 3;
  Audio2.sfx('reward'); save(true);
  return true;
}

/* ---------------- classement Top Run ---------------- */
function topRunEntries() {
  ensureDaily();
  const key = weekKey() + '|' + (state.week.filterCountry || 'ALL') + '|' + (state.week.filterFriend ? 'F' : 'A');
  if (state.week.entries && state.week.entriesKey === key) return state.week.entries;
  let list = makeRanking(key, 9, 1);
  if (state.week.filterCountry && state.week.filterCountry !== 'ALL') {
    list = list.filter(e => e.country.code === state.week.filterCountry);
    while (list.length < 6) { const m = makeRanking(key + list.length, 1)[0]; if (m.country.code !== state.week.filterCountry) m.country = COUNTRIES.find(c => c.code === state.week.filterCountry); list.push(m); }
  }
  if (state.week.filterFriend) {
    list = state.friends.map(f => ({ name: f.name, country: COUNTRIES[0], score: f.score })).concat(list.slice(0, 4));
  }
  list.push({ name: state.profile.name || 'Vous', country: COUNTRIES[0], score: state.week.score || 0, me: true });
  list.sort((a, b) => b.score - a.score);
  state.week.entries = list; state.week.entriesKey = key;
  return list;
}
function myRank() { const l = topRunEntries(); return l.findIndex(e => e.me) + 1; }
function medalFor(rank) { return rank === 1 ? 'gold' : rank <= 3 ? 'silver' : rank <= 10 ? 'bronze' : null; }
function claimWeekReward() {
  ensureDaily();
  if (state.week.claimed) return false;
  const rank = myRank();
  const medal = medalFor(rank);
  if (!medal) { toast(t('Entrez dans le top 10 pour une médaille', 'Reach the top 10 for a medal')); return false; }
  state.week.claimed = true;
  const gain = rank === 1 ? 1200 : rank <= 3 ? 700 : 350;
  state.coins += gain; state.keys += rank === 1 ? 3 : 1;
  if (!state.profile.medals.includes(medal)) state.profile.medals.push(medal);
  Audio2.sfx('reward'); save(true);
  toast(t('Récompense de classement · +' + gain, 'Rank reward · +' + gain));
  return true;
}
function addFriend(code) {
  if (!code || code.length < 4) { toast(t('Code invalide', 'Invalid code')); return false; }
  if (state.friends.find(f => f.code === code)) { toast(t('Déjà ami', 'Already friends')); return false; }
  const name = PSEUDOS[Math.floor(Math.random() * PSEUDOS.length)] + rndi(10, 99);
  state.friends.push({ code: code.toUpperCase(), name, score: rndi(9000, 90000) });
  Audio2.sfx('buy'); save(true);
  toast(name + ' ' + t('ajouté', 'added'));
  return true;
}

/* ---------------- destinations ---------------- */
function destUnlocked(d) { return state.bestDistance >= (d.unlock || 0) || state.destinations.includes(d.id); }
function travel(id) {
  const d = destById(id);
  if (!destUnlocked(d)) { Audio2.sfx('nope'); toast(t('Parcourez ' + fmt(d.unlock) + ' m pour ouvrir cette destination', 'Run ' + fmt(d.unlock) + ' m to unlock')); return false; }
  state.dest = id;
  if (!state.destinations.includes(id)) state.destinations.push(id);
  Audio2.sfx('portal'); save(true);
  toast(nm(d.name));
  return true;
}

/* ---------------- profil / sauvegarde ---------------- */
function exportSave() {
  const json = JSON.stringify(state);
  const b64 = btoa(unescape(encodeURIComponent(json)));
  return b64;
}
function importSave(str) {
  try {
    const json = decodeURIComponent(escape(atob(str.trim())));
    const obj = JSON.parse(json);
    if (!obj || typeof obj !== 'object') throw 0;
    state = deepMerge(freshState(), obj);
    save(true);
    toast(t('Sauvegarde importée', 'Save imported'));
    return true;
  } catch (e) { toast(t('Code invalide', 'Invalid code')); return false; }
}
function cloudSync() {
  state.cloud.synced = new Date().toISOString();
  state.cloud.user = state.cloud.user || state.profile.name;
  save(true);
  return true;
}

/* ---------------- stats de course ---------------- */
function afterRun(summary) {
  ensureDaily();
  trackDaily({
    runs: 1, coins: summary.coins, distance: summary.distance,
    jumps: G.jumps, rolls: G.rolls, roofs: summary.roofs,
    boards: summary.boardUses, score: summary.score,
    keysFound: summary.keys, words: summary.word ? 1 : 0
  });
  if (summary.word && !state.word.done) {
    state.word.done = true;
    state.coins += 250;
  }
  // saison : jetons de chasse dépensés ? on ajoute les jetons gagnés
  if (state.boosts.doubleCoins) state.coins += summary.coins;
  // offre du vendredi
  if (todaysEvent().id === 'superbox' && state.daily.runs === 1) state.box.super = (state.box.super || 0) + 1;
  save(true);
}

/* ---------------- mode défi unique ---------------- */
function onrunAvailable() { ensureDaily(); return state.daily.onrun !== dayKey(); }
function consumeOnrun() { state.daily.onrun = dayKey(); save(); }
