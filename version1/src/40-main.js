/* ============================================================
   AMORÇAGE  ·  navigation, entrées, boucle, dialogues
   ============================================================ */
let modalKind = '';
const dlg = () => $('#dialog');
function openModal(html, kind) {
  modalKind = kind || '';
  $('#dialog-inner').innerHTML = html;
  if (!dlg().open) dlg().showModal();
  afterRender();
}
function closeModal() { modalKind = ''; if (dlg().open) dlg().close(); }

/* ---------------- pied de page ---------------- */
function paintFooter() {
  $('#ctrls').innerHTML =
    `<span><kbd>←</kbd><kbd>→</kbd> ${t('Voies', 'Lanes')}</span>
     <span><kbd>↑</kbd> ${t('Sauter', 'Jump')}</span>
     <span><kbd>↓</kbd> ${t('Glisser', 'Roll')}</span>
     <span><kbd>B</kbd> ${t('Planche', 'Board')}</span>
     <span><kbd>Échap</kbd> ${t('Pause', 'Pause')}</span>`;
  const b = $('#soundbtn');
  b.innerHTML = icon(state.settings.music || state.settings.sfx ? 'music' : 'close');
  b.title = t('Son', 'Sound');
  b.dataset.act = 'toggleSound';
}

/* ---------------- actions ---------------- */
const A = {
  start: () => startGame(),
  setMode: id => { state.mode = id; save(); Audio2.sfx('ui'); paintScreen(); },
  modif: k => { state.modifiers[k] = !state.modifiers[k]; save(true); Audio2.sfx('ui'); paintScreen(); },
  tab: (arg, el) => { const g = el.dataset.group; UI[g] = arg; Audio2.sfx('ui'); paintScreen(); },
  travel: id => { if (travel(id)) { paintScreen(); } },
  buyChar: id => { if (buyCharacter(id)) paintScreen(); },
  equipChar: id => { equipCharacter(id); paintScreen(); },
  buyOutfit: arg => { const [c, o] = arg.split(':'); if (buyOutfit(c, o)) paintScreen(); },
  buyBoard: id => { if (buyBoard(id)) paintScreen(); },
  equipBoard: id => { equipBoard(id); paintScreen(); },
  buyStock: id => { if (buyBoardStock(id, 3)) paintScreen(); },
  buyGear: id => { if (buyGear(id)) paintScreen(); },
  buyBooster: id => { if (buyBooster(id, 1)) paintScreen(); },
  buyBooster5: id => { if (buyBooster(id, 5)) paintScreen(); },
  buyBox: id => { if (buyBox(id)) paintScreen(); },
  openBox: id => {
    if ((state.box[id] || 0) <= 0) { if (buyBox(id)) { paintScreen(); } return; }
    const res = openBox(id);
    if (!res) return;
    Audio2.sfx('box');
    openModal(`<div class="dialog-top"><span class="eyebrow">${icon('box')} ${t('BOÎTE', 'BOX')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
      <h2>${res.jackpot ? t('Jackpot !', 'Jackpot!') : t('Contenu de la boîte', 'Box content')}</h2>
      <div class="list">${res.lines.map(l => `<div class="listrow"><span style="color:var(--gold)">${icon(l.icon)}</span><b>${l.txt}</b></div>`).join('')}</div>
      <div class="dialog-actions"><button class="btn gold" data-act="close">${t('Récupérer', 'Collect')}</button></div>`, 'box');
    paintScreen();
  },
  claimOffer: id => { if (claimOffer(id)) { paintScreen(); } },
  restore: () => { toast(t('Achats restaurés', 'Purchases restored')); },
  doubleCoins: () => { state.boosts.doubleCoins = true; save(true); toast(t('Fragments doublés activés', 'Double coins enabled')); paintScreen(); },
  seasonalOffer: () => { A.claimOffer('seasonal'); },
  watchAd: i => { if (watchAd(i)) paintScreen(); },
  exchange: k => {
    if (k === 'k2c') { if (state.keys < 5) return toast(t('5 clés requises', '5 keys required')); state.keys -= 5; state.coins += 1500; }
    else { if (state.hunt < 10) return toast(t('10 jetons requis', '10 tokens required')); state.hunt -= 10; state.coins += 600; }
    Audio2.sfx('buy'); save(true); paintScreen();
  },
  claimMission: id => { if (claimMission(id)) paintScreen(); },
  skipMission: id => { if (skipMission(id)) paintScreen(); },
  claimDaily: id => { if (claimDailyQuest(id)) paintScreen(); },
  claimAch: id => { const a = ACHIEVEMENTS.find(x => x.id === id); if (claimAch(a)) paintScreen(); },
  claimColl: id => { if (claimCollection(id)) paintScreen(); },
  claimSeason: n => { if (claimSeasonTier(+n)) paintScreen(); },
  claimStreak: () => { if (claimStreak()) paintScreen(); },
  claimChest: () => { if (claimChest()) paintScreen(); },
  claimTier: i => { if (claimScoreTier(+i)) paintScreen(); },
  claimWeek: () => { if (claimWeekReward()) paintScreen(); },
  addFriend: () => { const v = $('#friendcode'); addFriend(v ? v.value : ''); paintScreen(); },
  setFrame: f => { state.profile.frame = f; save(true); paintScreen(); },
  cloudSync: () => { cloudSync(); toast(t('Progression synchronisée (local)', 'Progress synced (local)')); paintScreen(); },
  exportSave: () => {
    const code = exportSave();
    openModal(`<div class="dialog-top"><span class="eyebrow">${icon('download')} ${t('EXPORT', 'EXPORT')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
      <h2>${t('Votre code de sauvegarde', 'Your save code')}</h2>
      <p class="sub">${t('Copiez ce code et collez-le dans Importer sur un autre appareil.', 'Copy this code and paste it into Import on another device.')}</p>
      <textarea id="savecode" style="width:100%;height:150px;background:#0e1216;border:1px solid var(--line2);border-radius:10px;color:var(--pale);padding:10px;font-size:11px">${esc(code)}</textarea>
      <div class="dialog-actions"><button class="btn gold" data-act="copyCode">${t('Copier', 'Copy')}</button><button class="btn" data-act="close">${t('Fermer', 'Close')}</button></div>`, 'export');
  },
  copyCode: () => { const el = $('#savecode'); if (el) { el.select(); try { document.execCommand('copy'); toast(t('Copié', 'Copied')); } catch (e) { } } },
  importSave: () => {
    openModal(`<div class="dialog-top"><span class="eyebrow">${icon('upload')} ${t('IMPORT', 'IMPORT')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
      <h2>${t('Importer une sauvegarde', 'Import a save')}</h2>
      <textarea id="importcode" placeholder="${t('Collez le code ici', 'Paste the code here')}" style="width:100%;height:140px;background:#0e1216;border:1px solid var(--line2);border-radius:10px;color:var(--pale);padding:10px;font-size:11px"></textarea>
      <div class="dialog-actions"><button class="btn gold" data-act="doImport">${t('Importer', 'Import')}</button><button class="btn" data-act="close">${t('Annuler', 'Cancel')}</button></div>`, 'import');
  },
  doImport: () => { const v = $('#importcode'); if (v && importSave(v.value)) { closeModal(); paintNav(); paintWallet(); paintScreen(); } },
  openFAQ: () => openModal(`<div class="dialog-top"><span class="eyebrow">${icon('help')} ${t('ASSISTANCE', 'SUPPORT')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
    <h2>${t('Questions fréquentes', 'FAQ')}</h2>
    <div class="list">${FAQ.map(f => `<div class="listrow" style="display:block"><b>${nm(f.q)}</b><p class="sub" style="font-size:12.5px;margin-top:4px">${nm(f.a)}</p></div>`).join('')}</div>
    <p class="sub" style="font-size:12px">${t('Version locale : aucune donnée ne quitte votre machine.', 'Local build: no data leaves your machine.')}</p>
    <div class="dialog-actions"><button class="btn gold" data-act="close">${t('Fermer', 'Close')}</button></div>`, 'faq'),
  openNews: () => openModal(`<div class="dialog-top"><span class="eyebrow">${icon('news')} ${t('ACTUALITÉS', 'NEWS')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
    <h2>${t('Boîte aux lettres', 'Inbox')}</h2>
    <div class="list">${NEWS.map(n => `<div class="listrow"><span style="color:var(--gold)">${icon(n.icon)}</span><span class="grow"><b>${nm(n.title)}</b><small>${n.date} · ${nm(n.body)}</small></span></div>`).join('')}</div>
    <div class="dialog-actions"><button class="btn gold" data-act="claimGift">${icon('gift')} ${t('Réclamer le cadeau de lancement', 'Claim launch gift')}</button><button class="btn" data-act="close">${t('Fermer', 'Close')}</button></div>`, 'news'),
  claimGift: () => {
    if (state.news.read.includes('gift1')) return toast(t('Déjà réclamé', 'Already claimed'));
    state.news.read.push('gift1'); state.coins += 500; state.keys += 3;
    Audio2.sfx('reward'); save(true); toast(t('+500 fragments, +3 clés', '+500 coins, +3 keys')); paintScreen();
  },
  openBoxes: () => { UI.shopTab = 'boxes'; go('shop'); },
  openBoosters: () => {
    const list = BOOSTERS.filter(b => (state.consumables[b.id] || 0) > 0);
    openModal(`<div class="dialog-top"><span class="eyebrow">${icon('bolt')} ${t('BOOSTERS DE DÉPART', 'STARTING BOOSTERS')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
      <h2>${t('Préparer la course', 'Prepare the run')}</h2>
      <p class="sub">${t('Les boosters cochés seront consommés au départ.', 'Checked boosters are consumed at start.')}</p>
      <div class="list">${list.length ? list.map(b => `<label class="listrow" style="cursor:pointer"><span style="color:var(--gold)">${icon(b.icon)}</span>
        <span class="grow"><b>${nm(b.name)}</b><small>${nm(b.desc)} · ×${state.consumables[b.id]}</small></span>
        <input type="checkbox" data-booster="${b.id}" ${(state.boostersRun || {})[b.id] ? 'checked' : ''} style="width:20px;height:20px"></label>`).join('') : '<div class="empty">' + t('Aucun booster. Achetez-en dans la boutique.', 'No boosters. Buy some in the shop.') + '</div>'}</div>
      <div class="dialog-actions"><button class="btn gold" data-act="startFromBooster">${icon('play')} ${t('Lancer', 'Start')}</button><button class="btn" data-act="close">${t('Fermer', 'Close')}</button></div>`, 'boosters');
  },
  startFromBooster: () => {
    state.boostersRun = {};
    $$('[data-booster]').forEach(cb => { if (cb.checked) state.boostersRun[cb.dataset.booster] = true; });
    save(); closeModal(); startGame();
  },
  close: () => closeOverlay(),
  pause: () => pauseGame(),
  resume: () => resumeGame(),
  quit: () => quitRun(),
  replay: () => { closeModal(); hideArena(); startGame(); },
  changeMode: () => { quitRun(); chooseMode(); },
  openStudio: () => openStudio(),
  shareCard: () => openShareCard(),
  downloadShare: () => downloadCanvas('#sharecanvas', 'rift-runner-profil.png'),
  downloadStudio: () => downloadCanvas('#studiocanvas', 'rift-runner-studio.png'),
  setStudioChar: id => { UI.studioChar = id; openStudio(); },
  setStudioPose: p => { UI.studioPose = p; openStudio(); },
  setStudioBg: i => { UI.studioBg = +i; openStudio(); },
  resetSave: () => {
    openModal(`<div class="dialog-top"><span class="eyebrow">${icon('warn')} ${t('RÉINITIALISER', 'RESET')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
      <h2>${t('Tout effacer ?', 'Erase everything?')}</h2><p class="sub">${t('Progression, personnages, records, saison. Cette action est définitive.', 'Progress, characters, records, season. This cannot be undone.')}</p>
      <div class="dialog-actions"><button class="btn danger" data-act="confirmReset">${t('Confirmer', 'Confirm')}</button><button class="btn" data-act="close">${t('Annuler', 'Cancel')}</button></div>`, 'reset');
  },
  confirmReset: () => { resetSave(); ensureDaily(); closeModal(); paintNav(); paintWallet(); paintScreen(); toast(t('Sauvegarde réinitialisée', 'Save reset')); },
  settings: () => openSettings(),
  toggleSound: () => {
    const on = state.settings.music || state.settings.sfx;
    state.settings.music = !on; state.settings.sfx = !on;
    if (state.settings.music) Audio2.playTrack(state.settings.boombox === 'auto' ? 'eclipse' : state.settings.boombox);
    else Audio2.stopMusic();
    save(true); paintFooter(); toast(state.settings.sfx ? t('Son activé', 'Sound on') : t('Son coupé', 'Sound off'));
  },
  lang: v => { S.lang = v; state.lang = v; state.settings.lang = v; save(true); document.documentElement.lang = v; paintNav(); paintFooter(); paintScreen(); openSettings(); },
  resetOnboarding: () => { state.tutorial.done = false; save(true); toast(t('Tutoriel réactivé pour la prochaine course', 'Tutorial re-enabled for next run')); },
  tutorialReplay: () => { state.tutorial.done = false; save(true); startGame(); }
};

function closeOverlay() {
  if (modalKind === 'pause') return resumeGame();
  if (modalKind === 'result') return quitRun();
  closeModal();
  if (G.state === 'paused') pauseGame();
}
function chooseMode() {
  const active = modeById(state.mode);
  const items = MODES.map(m => '<button data-act="pickRunMode" data-arg="'+m.id+'" aria-pressed="'+(m.id===active.id)+'">'+icon(m.icon)+nm(m.name)+'</button>').join('');
  const mods = [['lowG',t('Faible gravité','Low gravity')],['mirror',t('Miroir','Mirror')]].map(([key,label]) =>
    '<button data-act="toggleRunMod" data-arg="'+key+'" class="chip '+(state.modifiers[key]?'gold':'')+'" aria-pressed="'+state.modifiers[key]+'">'+(state.modifiers[key]?icon('check'):'')+label+'</button>').join('');
  openModal('<div class="dialog-top"><h2>'+t('Mode de course','Run mode')+'</h2><button class="icon-btn" data-act="close" aria-label="'+t('Fermer','Close')+'">'+icon('close')+'</button></div><div class="modes-list">'+items+'</div><p class="sub">'+nm(active.desc)+'</p><div class="mode-mods">'+mods+'</div><div class="dialog-actions"><button class="btn gold" data-act="start">'+icon('play')+' '+t('Lancer la course','Start run')+'</button><button class="btn" data-act="close">'+t('Valider','Done')+'</button></div>','modes');
}
A.chooseMode = chooseMode;
A.tryRunner = id => startGame(id);
A.pickRunMode = id => { A.setMode(id); chooseMode(); };
A.toggleRunMod = key => { A.modif(key); chooseMode(); };
A.openLoadout = tab => { UI.charTab=tab; go('arsenal'); };
/* ---------------- dialogues ---------------- */
function openSettings() {
  const s = state.settings;
  openModal(`<div class="dialog-top"><span class="eyebrow">${icon('gear')} ${t('RÉGLAGES', 'SETTINGS')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
    <h2>${t('Réglages', 'Settings')}</h2>
    <div class="setting"><span>${t('Musique', 'Music')}<span class="hint">${t('Bande originale procédurale', 'Procedural soundtrack')}</span></span>
      <button class="switch" data-toggle="music" aria-pressed="${s.music}">${s.music ? t('Activée', 'On') : t('Coupée', 'Off')}</button></div>
    <label class="setting"><span>${t('Volume musique', 'Music volume')}</span><input type="range" min="0" max="100" value="${Math.round(s.musicVol * 100)}" data-range="musicVol"></label>
    <div class="setting"><span>${t('Effets sonores', 'Sound effects')}</span>
      <button class="switch" data-toggle="sfx" aria-pressed="${s.sfx}">${s.sfx ? t('Activés', 'On') : t('Coupés', 'Off')}</button></div>
    <label class="setting"><span>${t('Volume effets', 'SFX volume')}</span><input type="range" min="0" max="100" value="${Math.round(s.sfxVol * 100)}" data-range="sfxVol"></label>
    <div class="setting"><span>${t('Particules et traînées', 'Particles and trails')}</span>
      <button class="switch" data-toggle="effects" aria-pressed="${s.effects}">${s.effects ? t('Activées', 'On') : t('Coupées', 'Off')}</button></div>
    <div class="setting"><span>${t('Secousses de caméra', 'Camera shake')}</span>
      <button class="switch" data-toggle="shake" aria-pressed="${s.shake}">${s.shake ? t('Activées', 'On') : t('Coupées', 'Off')}</button></div>
    <div class="setting"><span>${t('Commandes inversées', 'Inverted controls')}</span>
      <button class="switch" data-toggle="invert" aria-pressed="${s.invert}">${s.invert ? t('Oui', 'Yes') : t('Non', 'No')}</button></div>
    <div class="setting"><span>${t('Boombox', 'Boombox')}</span>
      <select data-act="setBoombox">${BOOMBOX.map(b => `<option value="${b.id}" ${s.boombox === b.id ? 'selected' : ''}>${nm(b.name)}</option>`).join('')}</select></div>
    <div class="setting"><span>${t('Langue', 'Language')}</span>
      <select data-act="setLang">${[['fr', 'Français'], ['en', 'English'], ['es', 'Español']].map(l => `<option value="${l[0]}" ${S.lang === l[0] ? 'selected' : ''}>${l[1]}</option>`).join('')}</select></div>
    <div class="setting"><span>${t('Qualité d’image', 'Graphics quality')}</span>
      <select data-act="setQuality">${[[1, t('Élevée', 'High')], [.75, t('Moyenne', 'Medium')], [.5, t('Basse', 'Low')]].map(q => `<option value="${q[0]}" ${s.quality === q[0] ? 'selected' : ''}>${q[1]}</option>`).join('')}</select></div>
    <div class="setting"><span>${t('Tutoriel', 'Tutorial')}</span><button class="switch" data-act="resetOnboarding">${t('Relancer', 'Replay')}</button></div>
    <div class="dialog-actions">
      <button class="btn gold" data-act="close">${t('Terminer', 'Done')}</button>
      <button class="btn danger" data-act="resetSave">${t('Réinitialiser la sauvegarde', 'Reset save')}</button>
    </div>` , 'settings');
}

function pauseGame() {
  if (G.state !== 'running' && G.state !== 'paused') return;
  G.state = 'paused';
  openModal(`<div class="dialog-top"><span class="eyebrow">${t('COURSE SUSPENDUE', 'RUN PAUSED')}</span><button class="icon-btn" data-act="resume">${icon('play')}</button></div>
    <h2>${t('Pause', 'Paused')}</h2>
    <div class="result-grid"><div><small>${t('Score', 'Score')}</small><b>${fmt(G.score)}</b></div><div><small>${t('Distance', 'Distance')}</small><b>${fmt(G.p.z)} m</b></div><div><small>${t('Fragments', 'Coins')}</small><b>${G.coins}</b></div></div>
    <div class="dialog-actions"><button class="btn gold" data-act="resume">${icon('play')} ${t('Reprendre', 'Resume')}</button>
      <button class="btn" data-act="settings">${icon('gear')} ${t('Réglages', 'Settings')}</button>
      <button class="btn danger" data-act="quit">${icon('leave')} ${t('Quitter', 'Quit')}</button></div>`, 'pause');
}
function resumeGame() { closeModal(); if (G.state === 'paused') { G.state = 'running'; } }

/* ---------------- démarrage / fin de course ---------------- */
function startGame(trialRunner = null) {
  const runMode = trialRunner ? 'classic' : state.mode;
  Audio2.init();
  if (runMode === 'onrun' && !onrunAvailable()) { toast(t('Défi unique déjà utilisé aujourd’hui', 'One-run challenge already used today')); return; }
  closeModal();
  const boosters = {};
  for (const k in (trialRunner ? {} : state.boostersRun || {})) {
    if (state.boostersRun[k] && (state.consumables[k] || 0) > 0) { boosters[k] = true; state.consumables[k]--; }
  }
  if (!trialRunner) state.boostersRun = {};
  const boardId = state.board;
  const stock = state.boardStock[boardId] || 0;
  save();
  document.body.classList.add('playing');
  const arena = $('#arena'); arena.hidden = false;
  G.cv = $('#track');
  lastHudTag=''; lastPowerMarkup=null;
  getArt('crew-'+(trialRunner || state.char)); getArt('crew-iron'); getArt('world-'+state.dest);
  initCanvas();
  buildPlayButtons();
  $('#saveprompt').hidden = true;
  $('#hud-objective').hidden = true;
  $('#tutorial').hidden = true;
  Audio2.init();
  startRun({
    dest: state.dest, mode: runMode, runner: trialRunner || state.char, boosters,
    board: stock > 0 ? { id: boardId } : null,
    onHud: updateHud,
    onEnd: showResult,
    onRescueAsk: showRescue,
    onTutorial: tip => showTutorialTip(tip),
    onTutorialDone: () => { $('#tutorial').hidden = true; toast(t('Tutoriel terminé · +150 fragments', 'Tutorial complete · +150 coins')); }
  });
  if (runMode === 'onrun') consumeOnrun();
  updateHud();
}
function hideArena() {
  document.body.classList.remove('playing');
  $('#arena').hidden = true;
  Audio2.stopMusic();
}
function quitRun() {
  cancelRescueTimer();
  closeModal();
  $('#saveprompt').hidden = true;
  if (G.state === 'running' || G.state === 'paused' || G.state === 'rescue') {
    endRun('quit');
  } else { hideArena(); go('home'); }
}
function showResult(r) {
  afterRun(r);
  const won = r.reason === 'goal' || r.won;
  const title = r.reason === 'goal' ? t('Objectif atteint', 'Goal reached')
    : r.reason === 'quit' ? t('Course terminée', 'Run ended')
      : r.reason === 'caught' ? t('Rattrapé par le garde', 'Caught by the guard')
        : t('Course terminée', 'Run ended');
  openModal(`<div class="dialog-top"><span class="eyebrow">${icon(won ? 'trophy' : 'skull')} ${nm(modeById(G.mode.id).name).toUpperCase()}</span><button class="icon-btn" data-act="quit">${icon('close')}</button></div>
    <h2>${title}</h2>
    ${r.score >= state.best && r.score > 0 ? '<span class="badge hot">' + t('Nouveau record', 'New record') + '</span>' : ''}
    <div class="result-grid">
      <div><small>${t('Score', 'Score')}</small><b>${fmt(r.score)}</b></div>
      <div><small>${t('Distance', 'Distance')}</small><b>${fmt(r.distance)} m</b></div>
      <div><small>${t('Fragments', 'Coins')}</small><b>+${fmt(r.coins)}</b></div>
    </div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center">
      ${r.keys ? '<span class="chip gold">' + icon('key') + ' +' + r.keys + '</span>' : ''}
      ${r.hunt ? '<span class="chip">' + icon('hunt') + ' +' + r.hunt + '</span>' : ''}
      ${r.tokens ? '<span class="chip">' + icon('token') + ' +' + r.tokens + '</span>' : ''}
      ${r.stylePoints ? '<span class="chip gold">Combo ×'+r.comboBest+' · +'+fmt(r.stylePoints)+' pts</span>' : ''}
      ${r.roofs ? '<span class="chip">' + icon('ramp') + ' ' + r.roofs + ' ' + t('toits', 'roofs') + '</span>' : ''}
      ${r.trains ? '<span class="chip">' + icon('train') + ' ' + r.trains + '</span>' : ''}
      ${r.boxes ? '<span class="chip">' + icon('box') + ' ' + r.boxes + '</span>' : ''}
      ${r.word ? '<span class="chip good">' + icon('sparkle') + ' ' + t('Mot complet', 'Word done') + '</span>' : ''}
      ${r.rank && G.rule.showdown ? '<span class="chip ' + (r.rank === 1 ? 'good' : '') + '">' + icon('skull') + ' #' + r.rank + '</span>' : ''}
      <span class="chip">${icon('star')} ×${r.mult}</span>
    </div>
    <div class="dialog-actions">
      <button class="btn gold" data-act="replay">${icon('play')} ${t('Rejouer', 'Play again')}</button>
      ${state.boardStock[state.board] > 0 ? '' : ''}
      <button class="btn" data-act="quit">${t('Sanctuaire', 'Sanctuary')}</button>
      <button class="btn" data-act="changeMode">${t('Modes', 'Modes')}</button>
    </div>`, 'result');
}
function showRescue(cost, caught) {
  const total = 6;
  $('#saveprompt').hidden = false;
  $('#saveprompt').innerHTML = `<div class="box">
    <div class="eyebrow">${icon(caught ? 'skull' : 'warn')} ${caught ? t('RATTRAPÉ', 'CAUGHT') : t('COLLISION', 'CRASH')}</div>
    <h3>${t('Se relever ?', 'Get back up?')}</h3>
    <p class="sub">${t('Chaque sauvetage de la course coûte le double du précédent.', 'Each rescue in the run costs double the previous one.')}</p>
    <div class="timer" id="rescuetimer">${total}</div>
    <div class="dialog-actions" style="justify-content:center">
      <button class="btn gold" data-act="doRescue" ${state.keys < cost ? 'disabled' : ''}>${icon('key')} ${t('Se relever', 'Rescue')} · ${cost}</button>
      <button class="btn" data-act="adRescue">${icon('play')} ${t('Pub gratuite', 'Free ad')}</button>
      <button class="btn danger" data-act="giveUp">${t('Terminer', 'Give up')}</button>
    </div>
    <p class="tiny">${t('Clés disponibles', 'Keys available')} : ${state.keys}</p>
  </div>`;
  let n = total;
  clearInterval(G.rescueTimer);
  G.rescueTimer = setInterval(() => {
    n--; const el = $('#rescuetimer'); if (el) el.textContent = n;
    if (n <= 0) { clearInterval(G.rescueTimer); A.giveUp(); }
  }, 1000);
}
A.doRescue = () => {
  if (doRescue()) { cancelRescueTimer(); $('#saveprompt').hidden = true; } else { toast(t('Pas assez de clés', 'Not enough keys')); }
};
A.adRescue = () => {
  const key=dayKey()+'ad2';
  if(state.ads[key]) {toast(t('Sauvetage offert déjà utilisé','Free rescue already used')); return;}
  if(G.state!=='rescue') return;
  state.ads[key]=true;
  if(doRescue(true)) { cancelRescueTimer(); $('#saveprompt').hidden=true; toast(t('Sauvetage offert','Free rescue')); }
};
A.giveUp = () => { clearInterval(G.rescueTimer); $('#saveprompt').hidden = true; if (G.state === 'rescue') endRun('crash'); };

/* ---------------- HUD ---------------- */
let lastHudTag = '', lastPowerMarkup = null;
function updateHud() {
  const p = G.p; if (!p) return;
  const dist = Math.floor(p.z);
  const powers = [['magnet', 'AIMANT', 'magnet'], ['x2', 'SCORE ×2', 'x2'], ['glide', 'AILES', 'glide'], ['sneakers', 'SAUTS', 'sneak'], ['pogo', 'POGO', 'pogo']];
  const tag = [Math.floor(G.score), dist, G.coins, G.keys, Math.ceil(G.chaser * 10), G.x2, G.magnet, G.glide, G.sneakers, G.pogo, G.boardT, G.notice, G.noticeT > 0,G.combo,state.boardStock[state.board],G.shield].join('|');
  if (tag === lastHudTag) return;
  lastHudTag = tag;
  $('#hud-score').textContent = fmt(G.score);
  $('#hud-dist').textContent = fmt(dist);
  $('#hud-mult').textContent = '×' + (G.mult * (G.x2 > 0 ? 2 : 1) * (G.boostT > 0 ? G.boostMult : 1));
  $('#hud-coins').textContent = fmt(G.coins);
  $('#hud-keys').textContent = state.keys;
  $('#hud-chaser').style.width = clamp(G.chaser / 8 * 100, 0, 100) + '%';
  $('#hud-chaser').style.background = G.chaser < 3 ? 'linear-gradient(90deg,#ff3b3b,#ff8a3b)' : '';
  const combo=$('#combo-meter'); combo.hidden=G.combo === 0;
  if(G.combo) combo.textContent='Combo ×'+G.combo;
  const boardLabel=$('#playbottom .board span');
  if(boardLabel) boardLabel.textContent=t('PLANCHE','BOARD')+' ('+(state.boardStock[state.board]||0)+')';
  const powerMarkup = powers.filter(x => G[x[0]] > 0).map(x => `<span class="pw ${x[2]}">${x[1]} ${Math.ceil(G[x[0]])}</span>`).join('') +
    (G.boardT > 0 ? `<span class="pw x2">${icon('board')} ${nm(boardById(G.boardId).name)} ${Math.ceil(G.boardT)} s</span>` : '') +
    (G.shield > 0 ? `<span class="pw shield">${icon('shield')} BOUCLIER</span>` : '');
  if (powerMarkup!==lastPowerMarkup) { lastPowerMarkup=powerMarkup; $('#powerrow').innerHTML=powerMarkup; }
  // objectif
  const obj = $('#hud-objective');
  let objTxt = '';
  if (G.rule.goalDist) objTxt = `<b>${fmt(dist)}</b> / ${fmt(G.rule.goalDist)} m`;
  else if (G.rule.time) objTxt = `<b>${Math.max(0, Math.ceil(G.rule.time - G.time))}</b> s · ${fmt(dist)} m`;
  else if (G.rule.showdown) objTxt = `${icon('skull')} ${t('Rang', 'Rank')} <b>${G.botRank}/3</b>`;
  else if (G.word && !G.wordDone && G.word.length) objTxt = `${icon('sparkle')} ${G.lettersGot.join('') || '·'.repeat(G.word.length)} (${G.lettersGot.length}/${G.word.length})`;
  else if (state.streak.count) objTxt = `${icon('flame')} ${t('Série', 'Streak')} ${state.streak.count} · ${nm(todaysEvent().name)}`;
  if (objTxt) { obj.hidden = false; obj.innerHTML = objTxt; } else obj.hidden = true;
  const callout = $('#callout');
  if (G.noticeT > 0 && G.notice) { callout.textContent = G.notice; callout.classList.add('show'); }
  else callout.classList.remove('show');
}
function buildPlayButtons() {
  const coarse = matchMedia('(pointer:coarse)').matches;
  $('#playbottom').innerHTML = `
    <button class="tbtn" data-ract="left">${icon('chevL')}</button>
    <button class="tbtn" data-ract="jump">${icon('wings')}<span>${t('SAUT', 'JUMP')}</span></button>
    <button class="tbtn" data-ract="roll">${icon('redo')}<span>${t('GLISSE', 'ROLL')}</span></button>
    <button class="tbtn" data-ract="right">${icon('chevR')}</button>
    <button class="tbtn board" data-ract="board">${icon('board')}<span>${t('PLANCHE', 'BOARD')} (${state.boardStock[state.board] || 0})</span></button>`;
  $('#touchhint').textContent = coarse ? t('Balaye pour esquiver · double touche pour la planche', 'Swipe to dodge · double tap for board') : t('← → voies · ↑ saut · ↓ glisse · B planche', '← → lanes · ↑ jump · ↓ roll · B board');
}
function showTutorialTip(step) {
  const el = $('#tutorial');
  el.hidden = false;
  const coarse=matchMedia('(pointer:coarse)').matches;
  const keys={jump:'↑',move:'← →',ramp:'',roll:'↓',board:'B'};
  const action=coarse ? '' : '<kbd>'+keys[step.id]+'</kbd> ';
  el.innerHTML = action + t(step.fr,step.en);
}

/* ---------------- boucle ---------------- */
let lastT = 0, lastHudFrame = 0;
function loop(ts) {
  const dt = lastT ? clamp((ts-lastT)/1000,0,.1) : 0;
  lastT = ts;
  try {
    if (!$('#arena').hidden) {
      if (G.state === 'running') {
        const steps=Math.max(1,Math.ceil(dt*100));
        for(let i=0;i<steps && G.state==='running';i++) updateRun(dt/steps);
        if(ts-lastHudFrame>=32) { updateHud(); lastHudFrame=ts; }
      }
      render();
    }
  } catch (err) {
    if (!loop.warned) { console.error(err); loop.warned = true; }
  }
  requestAnimationFrame(loop);
}

/* ---------------- entrées ---------------- */
function setupInput() {
  // clavier
  document.addEventListener('keydown', e => {
    if (dlg().open && e.key !== 'Escape') {
      if (dlg().open && modalKind === 'pause' && e.code === 'Escape') { resumeGame(); }
      return;
    }
    if (e.code === 'Escape') {
      e.preventDefault();
      if (dlg().open) { closeOverlay(); }
      else if (G.state === 'running') pauseGame();
      return;
    }
    if (G.state === 'running') {
      const map = { ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', KeyZ: 'jump', ArrowDown: 'roll', KeyS: 'roll', Space: 'jump', KeyB: 'board', ShiftLeft: 'board' };
      const a = map[e.code];
      if (a) { e.preventDefault(); if (!e.repeat) act(a); }
      if (e.code === 'KeyP') pauseGame();
      return;
    }
    if (e.code === 'Enter' && !dlg().open && !e.repeat && !e.target.closest('button,summary,input,textarea,select')) {
      if (!$('#arena').hidden) { if (G.state === 'over' || G.state === 'idle') { closeModal(); hideArena(); startGame(); } }
      else if (UI.view === 'home' && !e.target.closest('input,textarea')) startGame();
    }
  });
  // clics
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { Audio2.init(); Audio2.sfx('ui'); go(g.dataset.go); if (state.settings.music) Audio2.playTrack(state.settings.boombox === 'auto' ? 'eclipse' : state.settings.boombox); return; }
    const ra = e.target.closest('[data-ract]');
    if (ra) { act(ra.dataset.ract); return; }
    const el = e.target.closest('[data-act]');
    if (el && !el.disabled) {
      const fn = A[el.dataset.act];
      if (fn) { Audio2.init(); fn(el.dataset.arg, el); }
    }
    const tg = e.target.closest('[data-toggle]');
    if (tg) {
      const k = tg.dataset.toggle;
      state.settings[k] = !state.settings[k];
      if (k === 'music') { if (state.settings.music) Audio2.playTrack(state.settings.boombox === 'auto' ? 'eclipse' : state.settings.boombox); else Audio2.stopMusic(); }
      save(true); openSettings(); paintFooter();
    }
  });
  // champs
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.dataset.range) {
      const k = el.dataset.range;
      state.settings[k] = Number(el.value) / 100;
      if (k === 'musicVol' && Audio2.musicGain) Audio2.musicGain.gain.value = state.settings.musicVol;
      if (k === 'sfxVol' && Audio2.sfxGain) Audio2.sfxGain.gain.value = state.settings.sfxVol;
      save();
    }
    if (el.id === 'profilename') { state.profile.name = el.value.slice(0, 16) || 'Coureur'; save(); }
  });
  document.addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.act === 'setLang') A.lang(el.value);
    else if (el.dataset.act === 'setBoombox') { state.settings.boombox = el.value; save(true); Audio2.playTrack(el.value === 'auto' ? 'eclipse' : el.value); }
    else if (el.dataset.act === 'setQuality') { state.settings.quality = Number(el.value); save(true); initCanvas(); }
    else if (el.dataset.act === 'filterCountry') { state.week.filterCountry = el.value; state.week.entries = null; paintScreen(); }
  });
  // tactile
  const cv = $('#track');
  let finger = null, lastTap = 0;
  cv.addEventListener('pointerdown', e => {
    if (G.state !== 'running' || finger) return;
    finger = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try { cv.setPointerCapture(e.pointerId); } catch (err) { }
  });
  function detectSwipe(e) {
    if (!finger || finger.id !== e.pointerId || finger.handled) return;
    const dx=e.clientX-finger.x, dy=e.clientY-finger.y;
    if (Math.max(Math.abs(dx),Math.abs(dy)) < 16*(state.settings.sens||1)) return;
    finger.handled=true;
    lastTap=0;
    act(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'roll':'jump'));
  }
  cv.addEventListener('pointermove',detectSwipe);
  cv.addEventListener('pointerup', e => {
    if (!finger || finger.id!==e.pointerId) return;
    detectSwipe(e);
    if (!finger.handled && G.state==='running') {
      const now=performance.now();
      if(lastTap && now-lastTap<300) {act('board'); lastTap=0;} else lastTap=now;
    }
    finger=null;
  });
  cv.addEventListener('pointercancel', e => { if (finger && finger.id===e.pointerId) {finger=null; lastTap=0;} });
  dlg().addEventListener('cancel', e => { e.preventDefault(); closeOverlay(); });
  window.addEventListener('resize', () => { if (!$('#arena').hidden) initCanvas(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'running') pauseGame(); });
}

/* ---------------- carte de profil / studio ---------------- */
function openShareCard() {
  openModal(`<div class="dialog-top"><span class="eyebrow">${icon('camera')} ${t('CARTE DE PROFIL', 'PROFILE CARD')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
    <canvas id="sharecanvas" width="640" height="360" style="width:100%;border-radius:12px;border:1px solid var(--line)"></canvas>
    <div class="dialog-actions"><button class="btn gold" data-act="downloadShare">${icon('download')} ${t('Télécharger', 'Download')}</button><button class="btn" data-act="close">${t('Fermer', 'Close')}</button></div>`, 'share');
  drawShareCard();
}
function drawShareCard() {
  const cv = $('#sharecanvas'); if (!cv) return;
  const c = cv.getContext('2d');
  const g = c.createLinearGradient(0, 0, 640, 360);
  g.addColorStop(0, '#12161a'); g.addColorStop(1, '#1d242b');
  c.fillStyle = g; c.fillRect(0, 0, 640, 360);
  const rg = c.createRadialGradient(420, 120, 10, 420, 140, 320);
  rg.addColorStop(0, 'rgba(229,192,123,.25)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rg; c.fillRect(0, 0, 640, 360);
  c.strokeStyle = 'rgba(229,192,123,.35)'; c.lineWidth = 2; c.strokeRect(14, 14, 612, 332);
  c.fillStyle = '#0c0e10';
  c.fillRect(24, 250, 300, 72);
  const tmp = document.createElement('canvas'); tmp.width = 300; tmp.height = 260;
  renderPortrait(tmp, state.char, { pose: 'board', board: state.board, bg: null });
  c.drawImage(tmp, 30, 70, 220, 190);
  c.fillStyle = '#f6dfae'; c.font = '600 13px Trebuchet MS';
  c.fillText('RIFT RUNNER · ÉCLIPSE', 270, 60);
  c.font = 'bold 34px Georgia';
  c.fillStyle = '#ffffff'; c.fillText(esc(state.profile.name).slice(0, 14), 268, 100);
  const rows = [
    [t('Meilleur score', 'Best score'), fmt(state.best)],
    [t('Distance record', 'Best distance'), fmt(state.bestDistance) + ' m'],
    [t('Points de collection', 'Collection points'), fmt(collPoints())],
    [t('Rang cette semaine', 'Rank this week'), '#' + myRank()],
    [t('Saison', 'Season'), t('Palier', 'Tier') + ' ' + seasonTier()]
  ];
  c.font = '13px Trebuchet MS';
  rows.forEach((r, i) => {
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText(r[0], 268, 132 + i * 24);
    c.fillStyle = '#e5c07b'; c.font = 'bold 15px Georgia'; c.fillText(r[1], 470, 132 + i * 24);
    c.font = '13px Trebuchet MS';
  });
  c.fillStyle = 'rgba(255,255,255,.35)'; c.font = '11px Trebuchet MS';
  c.fillText(state.friendCode + ' · ' + new Date().toLocaleDateString(), 268, 330);
  c.fillStyle = '#e5c07b'; c.font = 'bold 12px Trebuchet MS';
  c.fillText(t('CODE AMI', 'FRIEND CODE'), 30, 275);
  c.fillStyle = '#fff'; c.font = 'bold 24px Georgia';
  c.fillText(state.friendCode, 30, 305);
}
function downloadCanvas(sel, name) {
  const cv = $(sel); if (!cv) return;
  try {
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png'); a.download = name; a.click();
    toast(t('Image téléchargée', 'Image downloaded'));
  } catch (e) { toast(t('Téléchargement bloqué par le navigateur', 'Download blocked by browser')); }
}
function openStudio() {
  const bgs = [{ name: t('Citadelle', 'Citadel'), c: ['#0a0d11', '#4a3527', 'rgba(255,200,120,.35)'] }, { name: t('Néon', 'Neon'), c: ['#07091a', '#3d2468', 'rgba(127,217,255,.35)'] }, { name: t('Dunes', 'Dunes'), c: ['#141018', '#d78a4a', 'rgba(255,233,176,.4)'] }, { name: t('Jade', 'Jade'), c: ['#04100c', '#1e5a3c', 'rgba(200,255,176,.3)'] }];
  const ch = UI.studioChar || state.char;
  openModal(`<div class="dialog-top"><span class="eyebrow">${icon('camera')} ${t('STUDIO PHOTO', 'PHOTO STUDIO')}</span><button class="icon-btn" data-act="close">${icon('close')}</button></div>
    <canvas id="studiocanvas" width="640" height="420" style="width:100%;border-radius:12px;border:1px solid var(--line)"></canvas>
    <div class="tabs" style="margin:0">
      ${CHARACTERS.filter(c => state.chars.includes(c.id)).map(c => `<button class="${c.id === ch ? 'active' : ''}" data-act="setStudioChar" data-arg="${c.id}">${nm(c.name)}</button>`).join('')}
    </div>
    <div class="tabs" style="margin:0">
      ${[['run', t('Course', 'Run')], ['board', t('Planche', 'Board')], ['jump', t('Saut', 'Jump')], ['roll', t('Roulade', 'Roll')]].map(p => `<button class="${UI.studioPose === p[0] ? 'active' : ''}" data-act="setStudioPose" data-arg="${p[0]}">${p[1]}</button>`).join('')}
    </div>
    <div class="tabs" style="margin:0">
      ${bgs.map((b, i) => `<button class="${UI.studioBg === i ? 'active' : ''}" data-act="setStudioBg" data-arg="${i}">${b.name}</button>`).join('')}
    </div>
    <div class="dialog-actions"><button class="btn gold" data-act="downloadStudio">${icon('download')} ${t('Télécharger en PNG', 'Download PNG')}</button><button class="btn" data-act="close">${t('Fermer', 'Close')}</button></div>`, 'studio');
  const cv = $('#studiocanvas'), ctx = cv.getContext('2d');
  const bg = bgs[UI.studioBg];
  const g = ctx.createLinearGradient(0, 0, 0, cv.height);
  g.addColorStop(0, bg.c[0]); g.addColorStop(1, bg.c[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, cv.width, cv.height);
  const rg = ctx.createRadialGradient(cv.width * .5, cv.height * .3, 6, cv.width * .5, cv.height * .4, cv.height);
  rg.addColorStop(0, bg.c[2]); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, cv.width, cv.height);
  const tmp = document.createElement('canvas'); tmp.width = 420; tmp.height = 420;
  renderPortrait(tmp, ch, { pose: UI.studioPose, board: UI.studioPose === 'board' ? state.board : null, bg: null, scale: 1.05 });
  ctx.drawImage(tmp, cv.width / 2 - 250, cv.height - 440, 500, 500);
  // cadre
  const fr = state.profile.frame;
  if (fr !== 'none') {
    ctx.strokeStyle = fr === 'rift' ? '#7fd9ff' : fr === 'ember' ? '#ff9b4a' : '#e5c07b';
    ctx.lineWidth = 8; ctx.strokeRect(16, 16, cv.width - 32, cv.height - 32);
  }
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = '13px Trebuchet MS'; ctx.textAlign = 'center';
  ctx.fillText('RIFT RUNNER · ' + nm(charById(ch).name).toUpperCase(), cv.width / 2, cv.height - 18);
}

function paintStaticIcons() {
  $$('[data-icon]').forEach(el => {
    if (el.querySelector('svg')) return;
    el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[el.dataset.icon] || ICONS.star) + '</svg>';
  });
}

/* ---------------- amorçage ---------------- */
function boot() {
  loadState();
  getArt('crew-'+state.char); getArt('world-'+state.dest);
  S.lang = state.lang || 'fr';
  document.documentElement.lang = S.lang;
  ensureDaily();
  paintStaticIcons(); paintNav(); paintWallet(); paintScreen(); paintFooter();
  setupInput();
  updateWalletLabelFix();
  requestAnimationFrame(loop);
}
function updateWalletLabelFix() {
  // première interaction : musique du menu
  const once = () => {
    Audio2.init();
    if (state.settings.music) Audio2.playTrack(state.settings.boombox === 'auto' ? 'eclipse' : state.settings.boombox);
    document.removeEventListener('pointerdown', once);
    document.removeEventListener('keydown', once);
  };
  document.addEventListener('pointerdown', once);
  document.addEventListener('keydown', once);
}
window.addEventListener('error', e => {
  console.error(e.error || e.message);
});
boot();
