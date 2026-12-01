/* ============================================================
   INTERFACE  ·  écrans de jeu
   ============================================================ */
const UI = { view: 'home', charTab: 'chars', shopTab: 'offers', missionTab: 'sets', lbTab: 'week', studioChar: null, studioPose: 'run', studioBg: 0, studioFrame: 'gold' };

const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bar = (pct, cls) => '<div class="meter ' + (cls || '') + '"><span style="width:' + clamp(pct, 0, 100) + '%"></span></div>';
const coinTag = n => '<span style="display:inline-flex;align-items:center;gap:4px">' + icon('shard') + fmt(n) + '</span>';
const keyTag = n => '<span style="display:inline-flex;align-items:center;gap:4px">' + icon('key') + fmt(n) + '</span>';
function pCanvas(charId, opts) {
  opts = opts || {};
  if (!opts.board) return '<img class="crew-face" alt="" src="'+artURL('face-'+charId)+'" style="filter:'+outfitFilter(charId,opts.outfit||state.outfit[charId])+'">';
  return '<canvas class="cardart" data-portrait="' + charId + '" data-pose="' + (opts.pose || 'run') + '" data-board="' + (opts.board || '') + '" width="300" height="230"></canvas>';
}
function curHTML(cur, cost) {
  const ic = cur === 'coins' ? 'shard' : cur === 'keys' ? 'key' : cur === 'hunt' ? 'hunt' : cur === 'season' ? 'star' : 'token';
  return icon(ic) + ' ' + fmt(cost);
}

/* ---------------- navigation ---------------- */
const NAV = [
  { id: 'home', icon: 'play', label: { fr: 'Jouer', en: 'Play' } },
  { id: 'arsenal', icon: 'sword', label: { fr: 'Arsenal', en: 'Arsenal' } },
  { id: 'missions', icon: 'scroll', label: { fr: 'Missions', en: 'Missions' } },
  { id: 'shop', icon: 'shop', label: { fr: 'Boutique', en: 'Shop' } },
  { id: 'season', icon: 'star', label: { fr: 'Saison', en: 'Season' } },
  { id: 'world', icon: 'map', label: { fr: 'Tour du monde', en: 'World tour' } },
  { id: 'records', icon: 'trophy', label: { fr: 'Classements', en: 'Ranks' } },
  { id: 'profile', icon: 'user', label: { fr: 'Profil', en: 'Profile' } }
];
function paintNav() {
  const item=n=>'<button data-go="'+n.id+'" class="'+(UI.view===n.id?'selected':'')+'" '+(UI.view===n.id?'aria-current="page"':'')+'>'+icon(n.icon)+'<span>'+nm(n.label)+'</span></button>';
  const main=['home','arsenal','missions','world'];
  const more=NAV.filter(n=>!main.includes(n.id)&&n.id!=='profile');
  $('#nav').innerHTML=main.map(id=>item(NAV.find(n=>n.id===id))).join('')+'<details class="nav-extra"><summary>'+t('Plus','More')+' <span>⌄</span></summary><div>'+more.map(item).join('')+'</div></details>';
  const face=$('#profile-face'); face.style.backgroundImage='url("'+artURL('face-'+state.char)+'")';
}
function go(v) {
  if (v === 'settings') { openSettings(); return; }
  UI.view = v;
  paintNav(); paintWallet(); paintScreen(); window.scrollTo(0, 0);
}

/* ---------------- rendu de l'écran courant ---------------- */
const VIEWS = {};
function paintScreen() {
  const el = $('#screens');
  const fn = VIEWS[UI.view] || VIEWS.home;
  el.classList.toggle('lobby-page',UI.view==='home');
  el.innerHTML = fn();
  afterRender();
}
function afterRender() {
  $$('[data-portrait]').forEach(cv => {
    const id = cv.dataset.portrait;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w=Number(cv.dataset.baseW||cv.width), h=Number(cv.dataset.baseH||cv.height); cv.dataset.baseW=w;cv.dataset.baseH=h;
    cv.width = w * dpr; cv.height = h * dpr;
    cv.style.width = '100%'; cv.style.height = '100%';
    try {
      renderPortrait(cv, id, { pose: cv.dataset.pose, board: cv.dataset.board || null, bg: null, dpr });
    } catch (e) { }
  });
  $$('[data-boardart]').forEach(cv => {
    const b = boardById(cv.dataset.boardart);
    const ctx = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = 240 * dpr; cv.height = 150 * dpr; ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, 240, 150);
    ctx.save(); ctx.translate(120, 85); ctx.rotate(-.18);
    ctx.fillStyle = b.col[0]; ctx.beginPath(); ctx.ellipse(0, 0, 92, 16, 0, 0, 7); ctx.fill();
    ctx.fillStyle = b.col[1]; ctx.beginPath(); ctx.ellipse(0, -4, 74, 9, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = .5; ctx.fillStyle = b.col[1]; ctx.beginPath(); ctx.ellipse(0, 14, 100, 16, 0, 0, 7); ctx.fill();
    ctx.restore();
  });
  $$('[data-qr]').forEach(cv => drawQR(cv, cv.dataset.qr));
}

/* ---------------- SANCTUAIRE ---------------- */
VIEWS.home = function () {
  ensureDaily();
  const m = modeById(state.mode), d = destById(state.dest), ev = todaysEvent();
  const st = dailyChests();
  const seasonPct = state.season.tokens / SEASON.tiers[SEASON.tiers.length - 1].need * 100;
  const missions = missionState();
  const ready = missions.filter(x => x.ready).length;
  return `
  <section class="launch-hero" style="--keyart:url('${artURL('hero')}')">
    <div class="launch-copy">
      <div class="season-stamp"><b>${t('SAISON 01','SEASON 01')}</b><span>${t('ÉDITION ÉCLIPSE','ECLIPSE EDITION')}</span></div>
      <h1 class="race-title">RIFT<span>RUNNER</span></h1>
      <p>${t('Enchaîne les toits. Sème le garde. Bats ton record.', 'Chain the rooftops. Lose the guard. Beat your record.')}</p>
      <div class="launch-actions"><button class="race-play" data-act="start">${icon('play')} ${t('Lancer la course','Start run')} <kbd>↵</kbd></button><button class="mode-btn" data-act="chooseMode">${icon('sliders')} ${nm(m.name)} <span aria-hidden="true">⌄</span></button></div>
    </div>
    <div class="hero-best">${icon('trophy')}<span>${t('Record personnel','Personal best')}<strong>${fmt(state.best)} <small>PTS</small></strong></span></div>
  </section>
  <section class="loadout">
    <div class="section-top"><h2>${t('Configuration de course','Run loadout')}</h2><button class="boost-link" data-act="openBoosters">${icon('bolt')} Boosters <b>${boosterCount()}</b></button></div>
    <div class="loadout-cards">
      <button class="load-card runner-card" data-act="openLoadout" data-arg="chars" style="--art:url('${artURL('face-'+state.char)}')"><span class="load-text"><small>${icon('user')} ${t('Coureur','Runner')}</small><strong>${nm(charById(state.char).name)}</strong></span><i>›</i></button>
      <button class="load-card board-card" data-act="openLoadout" data-arg="boards" style="--art:url('${artURL('board')}');--board-hue:${BOARDS.findIndex(x=>x.id===state.board)*29}deg"><span class="load-text"><small>${icon('board')} ${t('Planche','Board')}</small><strong>${nm(boardById(state.board).name)}</strong></span><i>›</i></button>
      <button class="load-card dest-card" data-go="world" style="--art:url('${artURL('world-'+d.id)}')"><span class="load-text"><small>${icon('map')} Destination</small><strong>${nm(d.name)}</strong></span><i>›</i></button>
    </div>
  </section>
  <div class="section-top progress-title"><h2>${t('Progression','Progress')}</h2></div>
  <div class="grid g2" style="margin-top:22px">
    <div class="panel">
      <div class="rowline"><h3 style="font-family:var(--serif);font-size:17px">${icon('calendar')} ${t('Connexion quotidienne', 'Daily login')}</h3>
        <span class="chip gold">${t('Série', 'Streak')} ${state.streak.count || 0}/7</span></div>
      <div style="display:flex;gap:6px;margin:12px 0">
        ${LOGIN_REWARDS.map((r, i) => `<div style="flex:1;text-align:center;padding:8px 4px;border-radius:9px;border:1px solid ${i === (state.streak.count || 0) % 7 && canClaimStreak() ? 'var(--gold)' : 'var(--line2)'};background:rgba(255,255,255,.03);font-size:11px">
          <div style="font-size:16px;color:var(--gold)">${icon(r.icon)}</div>${i + 1}</div>`).join('')}
      </div>
      <button class="btn gold" style="width:100%;justify-content:center" data-act="claimStreak" ${canClaimStreak() ? '' : 'disabled'}>
        ${canClaimStreak() ? icon('gift') + ' ' + t('Réclamer le jour ' + ((state.streak.count || 0) + 1), 'Claim day ' + ((state.streak.count || 0) + 1)) : icon('check') + ' ' + t('Déjà réclamé', 'Already claimed')}
      </button>
    </div>

    <div class="panel">
      <div class="rowline"><h3 style="font-family:var(--serif);font-size:17px">${icon('sparkle')} ${t('Mot du jour', 'Word of the day')}</h3>
        <span class="chip">${state.word.done ? icon('check') + ' ' + t('Complet', 'Done') : t('En cours', 'Active')}</span></div>
      <div style="display:flex;gap:6px;margin:14px 0;justify-content:center">
        ${(state.word.word || '').split('').map((ch, i) => `<span style="width:34px;height:42px;display:grid;place-items:center;border-radius:8px;border:1px solid var(--line);font-family:var(--serif);font-size:19px;background:rgba(255,255,255,.04);color:${state.word.done ? 'var(--gold2)' : 'var(--muted)'}">${state.word.done ? ch : '·'}</span>`).join('')}
      </div>
      <p class="sub" style="font-size:12.5px">${t('Ramassez les lettres en course pour former le mot. Chaque mot complet rapporte 250 fragments et une clé.', 'Collect letters during runs to spell the word. Each completed word grants 250 coins and a key.')}</p>
    </div>
  </div>

  <div class="grid g3" style="margin-top:14px">
    <div class="panel">
      <div class="rowline"><span class="eyebrow">${t('QUÊTES DU JOUR', 'DAILY QUESTS')}</span>${icon('scroll')}</div>
      <div class="list" style="margin-top:10px">
        ${dailyQuestState().map(q => `<div class="listrow"><span class="grow"><b style="font-size:13px">${nm(q.name)}</b>${bar(q.prog / q.goal * 100, 'good')}<small>${fmt(q.prog)} / ${fmt(q.goal)}</small></span>
          <button class="btn" data-act="claimDaily" data-arg="${q.id}" ${q.ready ? '' : 'disabled'} style="padding:6px 10px;font-size:12px">${q.claimed ? icon('check') : '+' + q.reward}</button></div>`).join('')}
      </div>
    </div>
    <div class="panel">
      <div class="rowline"><span class="eyebrow">${t('SAISON EN COURS', 'CURRENT SEASON')}</span>${icon('star')}</div>
      <p style="font-family:var(--serif);font-size:16px;margin:8px 0">${nm(SEASON.name)}</p>
      ${bar(seasonPct)}
      <div class="rowline" style="margin-top:8px;font-size:12px;color:var(--muted)">
        <span>${icon('hunt')} ${fmt(state.season.tokens)} ${t('jetons', 'tokens')}</span>
        <span>${icon('clock')} ${currentSeason().daysLeft} ${t('jours restants', 'days left')}</span>
      </div>
      <button class="btn" style="width:100%;justify-content:center;margin-top:12px" data-go="season">${t('Voir la piste de récompenses', 'View reward track')} ${icon('chevR')}</button>
    </div>
    <div class="panel">
      <div class="rowline"><span class="eyebrow">${t('MISSIONS', 'MISSIONS')}</span>${ready ? '<span class="badge hot">' + ready + '</span>' : ''}</div>
      <p style="font-family:var(--serif);font-size:16px;margin:8px 0">${t('Série', 'Set')} ${state.missionSet + 1} / ${MISSION_SETS}</p>
      ${bar((missions.filter(x => x.claimed).length / 3) * 100)}
      <p class="sub" style="font-size:12px;margin-top:8px">${t('Chaque série terminée augmente le multiplicateur de base.', 'Each completed set raises the base multiplier.')}</p>
      <button class="btn" style="width:100%;justify-content:center;margin-top:12px" data-go="missions">${t('Ouvrir les missions', 'Open missions')} ${icon('chevR')}</button>
    </div>
  </div>

  <div class="panel" style="margin-top:14px;display:flex;gap:16px;align-items:center;flex-wrap:wrap">
    <div style="font-size:26px;color:var(--gold)">${icon(ev.icon)}</div>
    <div style="flex:1;min-width:200px">
      <div class="eyebrow">${t('ÉVÉNEMENT DU JOUR', 'TODAY’S EVENT')}</div>
      <b style="font-family:var(--serif);font-size:17px">${nm(ev.name)}</b>
      <p class="sub" style="font-size:13px">${nm(ev.desc)}</p>
    </div>
    <div style="display:flex;gap:8px">
      <button class="btn" data-act="openBoxes">${icon('box')} ${t('Boîtes', 'Boxes')} ${state.box.mystery + state.box.super + state.box.mini + state.box.token > 0 ? '<span class="badge hot">' + (state.box.mystery + state.box.super + state.box.mini + state.box.token) + '</span>' : ''}</button>
      <button class="btn" data-act="claimChest" ${st.claimed < st.total ? '' : 'disabled'}>${icon('shard')} ${t('Coffre', 'Chest')} ${st.claimed}/${st.total}</button>
    </div>
  </div>`;
};
function boosterCount() { return Object.values(state.consumables).reduce((a, b) => a + b, 0); }

/* ---------------- ARSENAL ---------------- */
VIEWS.arsenal = function () {
  const tabs = [['chars', t('Personnages', 'Characters'), 'user'], ['outfits', t('Tenues', 'Outfits'), 'sparkle'], ['boards', t('Planches', 'Boards'), 'board'], ['gear', t('Équipement', 'Gear'), 'gear']];
  let body = '';
  if (UI.charTab === 'chars') {
    body = '<div class="grid g3">' + CHARACTERS.map(c => {
      const owned = state.chars.includes(c.id), equipped = state.char === c.id;
      return `<article class="card ${equipped ? 'selected' : ''}">
        <div class="art">${pCanvas(c.id, { pose: 'run' })}${equipped ? '<span class="badge owned">' + t('Équipé', 'Equipped') + '</span>' : owned ? '<span class="badge">' + t('Possédé', 'Owned') + '</span>' : ''}</div>
        <h4>${nm(c.name)}</h4>
        <p class="tiny">${nm(c.desc)}</p>
        <button class="btn ${owned ? '' : 'gold'}" style="justify-content:center" data-act="${owned ? 'equipChar' : 'buyChar'}" data-arg="${c.id}" ${(!owned && c.seasonOnly) ? 'disabled' : ''}>
          ${owned ? (equipped ? icon('check') + ' ' + t('Équipé', 'Equipped') : t('Équiper', 'Equip')) : c.seasonOnly ? icon('star') + ' ' + t('Chasse de saison', 'Season hunt') : curHTML(c.cur, c.cost)}
        </button>
        ${!owned ? '<button class="btn trial-btn" data-act="tryRunner" data-arg="'+c.id+'">'+icon('play')+' '+t('Essayer en course','Try in a run')+'</button>' : ''}

      </article>`;
    }).join('') + '</div>';
  } else if (UI.charTab === 'outfits') {
    body = '<div class="grid g3">' + CHARACTERS.filter(c => state.chars.includes(c.id)).map(c => {
      const outs = OUTFITS[c.id] || [];
      return `<article class="card"><div class="art">${pCanvas(c.id, { pose: 'run' })}</div><h4>${nm(c.name)}</h4>
        <div style="display:flex;flex-direction:column;gap:6px">
        ${outs.map(o => {
        const owned = (state.outfits[c.id] || ['default']).includes(o.id), eq = (state.outfit[c.id] || 'default') === o.id;
        return `<button class="btn" style="justify-content:space-between;font-size:12.5px" data-act="buyOutfit" data-arg="${c.id}:${o.id}">
            <span>${nm(o.name)}</span><span>${eq ? icon('check') : owned ? t('Équiper', 'Equip') : coinTag(o.cost)}</span></button>`;
      }).join('')}
        </div></article>`;
    }).join('') + '</div>';
  } else if (UI.charTab === 'boards') {
    body = '<div class="grid g3">' + BOARDS.map(b => {
      const owned = state.boards.includes(b.id), equipped = state.board === b.id, stock = state.boardStock[b.id] || 0;
      return `<article class="card ${equipped ? 'selected' : ''}">
        <div class="art"><img class="crew-face board-img" alt="" src="${artURL('board')}" style="filter:hue-rotate(${BOARDS.indexOf(b)*29}deg)">${owned ? '<span class="badge owned">×' + stock + '</span>' : ''}</div>
        <h4>${nm(b.name)}</h4>
        <p class="tiny">${nm(b.desc)}<br><span class="chip" style="margin-top:6px">${icon('clock')} ${b.dur} s</span></p>
        <div style="display:flex;gap:6px">
        <button class="btn ${owned ? '' : 'gold'}" style="flex:1;justify-content:center" data-act="${owned ? 'equipBoard' : 'buyBoard'}" data-arg="${b.id}">
          ${owned ? (equipped ? icon('check') + ' ' + t('Choisie', 'Chosen') : t('Choisir', 'Choose')) : curHTML(b.cur, b.cost)}</button>
        ${owned ? `<button class="btn" data-act="buyStock" data-arg="${b.id}" title="${t('Acheter 3 planches', 'Buy 3 boards')}">+3 · ${coinTag(270)}</button>` : ''}
        </div>
      </article>`;
    }).join('') + '</div>';
  } else {
    body = '<div class="grid g2">' + GEAR.map(g => {
      const lvl = gearLevel(g.id), max = lvl >= g.max, cost = g.cost * (lvl + 1);
      return `<article class="card"><div class="rowline"><span style="font-size:24px;color:var(--gold)">${icon(g.icon)}</span><span class="chip">${t('Niv.', 'Lv.')} ${lvl}/${g.max}</span></div>
        <h4>${nm(g.name)}</h4><p class="tiny">${nm(g.desc)}</p>${bar(lvl / g.max * 100)}
        <button class="btn ${max ? '' : 'gold'}" style="justify-content:center" data-act="buyGear" data-arg="${g.id}" ${max ? 'disabled' : ''}>
          ${max ? t('Niveau maximum', 'Max level') : coinTag(cost) + ' · ' + t('Améliorer', 'Upgrade')}</button></article>`;
    }).join('') + '</div>';
  }
  return head(t('Arsenal', 'Arsenal'), t('Personnages, tenues, planches et équipement permanent.', 'Characters, outfits, boards and permanent gear.')) +
    '<div class="tabs">' + tabs.map(x => `<button class="${UI.charTab === x[0] ? 'active' : ''}" data-act="tab" data-group="charTab" data-arg="${x[0]}">${icon(x[2])} ${x[1]}</button>`).join('') + '</div>' + body;
};

/* ---------------- MISSIONS ---------------- */
VIEWS.missions = function () {
  ensureDaily();
  const tabs = [['sets', t('Séries', 'Sets')], ['daily', t('Quotidiennes', 'Daily')], ['ach', t('Succès', 'Achievements')]];
  let body = '';
  if (UI.missionTab === 'sets') {
    const ms = missionState();
    body = `<div class="panel" style="margin-bottom:14px">
      <div class="rowline"><div><div class="eyebrow">${t('SÉRIE EN COURS', 'CURRENT SET')}</div>
      <b style="font-family:var(--serif);font-size:20px">${t('Série', 'Set')} ${state.missionSet + 1} / ${MISSION_SETS}</b></div>
      <span class="chip gold">${icon('star')} ${t('Multiplicateur ×' + (1 + state.missionSet * 2), 'Multiplier ×' + (1 + state.missionSet * 2))}</span></div>
      ${bar((ms.filter(x => x.claimed).length / 3) * 100)}
      <p class="sub" style="font-size:12.5px;margin-top:8px">${t('Terminez les trois missions de la série pour faire monter le multiplicateur de base, jusqu’à ×30.', 'Complete all three missions in the set to raise your base multiplier, up to ×30.')}</p>
    </div>` +
      '<div class="list">' + ms.map(m => `<div class="listrow"><span style="font-size:20px;color:var(--gold)">${icon(m.icon)}</span>
        <span class="grow"><b>${esc(m.label)}</b>${bar(m.prog / m.goal * 100)}
        <small>${fmt(m.prog)} / ${fmt(m.goal)} ${m.unit} · ${icon('shard')} ${m.reward}${m.keys ? ' · ' + icon('key') + m.keys : ''}</small></span>
        <button class="btn" data-act="claimMission" data-arg="${m.id}" ${m.ready ? '' : 'disabled'}>${m.claimed ? icon('check') : t('Réclamer', 'Claim')}</button>
        ${!m.claimed ? `<button class="btn" data-act="skipMission" data-arg="${m.id}" title="${t('Passer · 2 clés', 'Skip · 2 keys')}">${icon('redo')}</button>` : ''}
      </div>`).join('') + '</div>';
  } else if (UI.missionTab === 'daily') {
    const tiers = DAILY_SCORE_TIERS;
    body = '<div class="grid g2">' +
      '<div class="panel"><div class="eyebrow">' + t('QUÊTES DU JOUR', 'DAILY QUESTS') + '</div><div class="list" style="margin-top:10px">' +
      dailyQuestState().map(q => `<div class="listrow"><span style="color:var(--gold)">${icon(q.icon)}</span><span class="grow"><b>${nm(q.name)}</b>${bar(q.prog / q.goal * 100, 'good')}<small>${fmt(q.prog)} / ${fmt(q.goal)}</small></span>
        <button class="btn" data-act="claimDaily" data-arg="${q.id}" ${q.ready ? '' : 'disabled'}>${q.claimed ? icon('check') : '+' + q.reward}</button></div>`).join('') +
      '</div></div>' +
      '<div class="panel"><div class="eyebrow">' + t('PALIERS DE SCORE DU JOUR', 'DAILY SCORE TIERS') + '</div><div class="list" style="margin-top:10px">' +
      tiers.map((need, i) => {
        const done = (state.daily.tiers || []).includes(i);
        return `<div class="listrow"><span class="rank">${i + 1}</span><span class="grow">${bar(Math.min(100, (state.daily.score || 0) / need * 100))}<small>${fmt(state.daily.score || 0)} / ${fmt(need)} pts</small></span>
          <button class="btn" data-act="claimTier" data-arg="${i}" ${(!done && (state.daily.score || 0) >= need) ? '' : 'disabled'}>${done ? icon('check') : '+' + (150 + i * 120)}</button></div>`;
      }).join('') + '</div></div></div>';
  } else {
    body = '<div class="grid g2">' + ACHIEVEMENTS.map(a => {
      const t2 = achTier(a), claimed = state.achievements[a.id] || 0;
      const names = ['', t('Bronze', 'Bronze'), t('Argent', 'Silver'), t('Or', 'Gold'), t('Diamant', 'Diamond')];
      return `<article class="card"><div class="rowline"><span style="font-size:22px;color:var(--gold)">${icon(a.icon)}</span>
        <span class="chip ${t2.tier ? 'gold' : ''}">${t2.tier ? names[t2.tier] : t('Verrouillé', 'Locked')}</span></div>
        <h4>${nm(a.name)}</h4>
        <p class="tiny">${fmt(t2.value)} / ${fmt(t2.next)}${a.unit ? ' ' + a.unit : ''}</p>${bar(t2.value / t2.next * 100)}
        <div style="display:flex;gap:4px">${a.tiers.map((x, i) => `<span class="chip" style="flex:1;justify-content:center;font-size:10px;${i < t2.tier ? 'color:var(--gold2);border-color:var(--gold)' : ''}">${i + 1}</span>`).join('')}</div>
        ${t2.tier > claimed ? `<button class="btn gold" style="justify-content:center" data-act="claimAch" data-arg="${a.id}">${t('Réclamer ' + names[t2.tier], 'Claim ' + names[t2.tier])}</button>` : ''}
      </article>`;
    }).join('') + '</div>';
  }
  return head(t('Missions', 'Missions'), t('Séries, quêtes quotidiennes et succès à paliers.', 'Sets, daily quests and tiered achievements.')) +
    '<div class="tabs">' + tabs.map(x => `<button class="${UI.missionTab === x[0] ? 'active' : ''}" data-act="tab" data-group="missionTab" data-arg="${x[0]}">${x[1]}</button>`).join('') + '</div>' + body;
};

/* ---------------- BOUTIQUE ---------------- */
VIEWS.shop = function () {
  const tabs = [['offers', t('Offres', 'Offers'), 'gift'], ['boxes', t('Boîtes', 'Boxes'), 'box'], ['boosters', t('Boosters', 'Boosters'), 'bolt'], ['ads', t('Récompenses', 'Rewards'), 'play']];
  let body = '';
  if (UI.shopTab === 'offers') {
    body = OFFERS.map(o => {
      const bought = state.purchased && state.purchased[o.id];
      return `<div class="shophero" style="margin-bottom:12px">
        <div><div class="eyebrow">${icon(o.icon)} ${t('LOT', 'BUNDLE')}</div><b style="font-family:var(--serif);font-size:19px">${nm(o.name)}</b>
        <p class="sub" style="font-size:13px">${nm(o.desc)}</p></div>
        <div style="text-align:right;display:flex;flex-direction:column;gap:8px">
          <span class="chip gold" style="justify-content:center">${o.price}</span>
          <button class="btn gold" data-act="claimOffer" data-arg="${o.id}" ${(o.once && bought) ? 'disabled' : ''}>${(o.once && bought) ? icon('check') + ' ' + t('Acheté', 'Bought') : t('Acheter', 'Buy')}</button>
        </div></div>`;
    }).join('') +
      `<div class="panel"><div class="eyebrow">${t('ACHATS INTÉGRÉS', 'IN-APP PURCHASES')}</div>
      <p class="sub" style="font-size:12.5px;margin:8px 0">${t('Les achats sont simulés dans cette version locale : le contenu est livré immédiatement, sans paiement réel.', 'Purchases are simulated in this local build: content is delivered instantly, with no real payment.')}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-act="restore">${icon('redo')} ${t('Restaurer les achats', 'Restore purchases')}</button>
        <button class="btn" data-act="doubleCoins">${icon('shard')} ${t('Fragments ×2 permanent', 'Permanent double coins')} · 6,99 €</button>
        <button class="btn" data-act="seasonalOffer">${icon('star')} ${t('Lot de saison', 'Season bundle')} · 9,99 €</button>
      </div></div>`;
  } else if (UI.shopTab === 'boxes') {
    body = '<div class="grid g4">' + [['mini', t('Mini-boîte', 'Mini box'), 150, 'coins'], ['mystery', t('Boîte mystère', 'Mystery box'), 500, 'coins'], ['super', t('Super-boîte', 'Super box'), 1200, 'coins'], ['token', t('Boîte à jetons', 'Token box'), 8, 'tokens']].map(b => `
      <article class="card"><div class="art">${icon('box')}<span class="badge">×${state.box[b[0]] || 0}</span></div>
      <h4>${b[1]}</h4>
      <button class="btn ${(state.box[b[0]] || 0) > 0 ? 'gold' : ''}" style="justify-content:center" data-act="openBox" data-arg="${b[0]}">${(state.box[b[0]] || 0) > 0 ? t('Ouvrir', 'Open') : t('Acheter', 'Buy') + ' · ' + curHTML(b[3], b[2])}</button>
      ${(state.box[b[0]] || 0) > 0 ? `<button class="btn" style="justify-content:center;font-size:12px" data-act="buyBox" data-arg="${b[0]}">${t('Acheter une autre', 'Buy another')} · ${curHTML(b[3], b[2])}</button>` : ''}
      </article>`).join('') + '</div>';
  } else if (UI.shopTab === 'boosters') {
    body = '<div class="grid g2">' + BOOSTERS.map(b => `<article class="card"><div class="rowline"><span style="font-size:22px;color:var(--gold)">${icon(b.icon)}</span>
      <span class="chip">×${state.consumables[b.id] || 0}</span></div><h4>${nm(b.name)}</h4><p class="tiny">${nm(b.desc)}</p>
      <div style="display:flex;gap:6px"><button class="btn gold" style="flex:1;justify-content:center" data-act="buyBooster" data-arg="${b.id}">${curHTML(b.cur, b.price)} · ×1</button>
      <button class="btn" data-act="buyBooster5" data-arg="${b.id}">×5</button></div></article>`).join('') + '</div>';
  } else {
    body = '<div class="grid g2">' + AD_REWARDS.map((r, i) => {
      const used = (state.ads || {})[dayKey() + 'ad' + i];
      return `<article class="card"><div class="rowline"><span style="font-size:22px;color:var(--gold)">${icon(r.icon)}</span>
        ${used ? '<span class="chip">' + t('Utilisé', 'Used') + '</span>' : ''}</div>
        <h4 style="font-size:14px">${nm(r.label)}</h4>
        <button class="btn" style="justify-content:center" data-act="watchAd" data-arg="${i}" ${used || r.runOnly ? 'disabled' : ''}>${icon('play')} ${t('Regarder', 'Watch')}</button>
        ${r.runOnly ? '<p class="tiny">' + t('Disponible seulement pendant une course.', 'Only available during a run.') + '</p>' : ''}</article>`;
    }).join('') + '</div>' +
      `<div class="panel" style="margin-top:14px"><div class="eyebrow">${t('ÉCHANGE DE MONNAIE', 'CURRENCY EXCHANGE')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="btn" data-act="exchange" data-arg="k2c">5 ${t('clés', 'keys')} → 1 500 ${t('fragments', 'coins')}</button>
        <button class="btn" data-act="exchange" data-arg="h2c">10 ${t('jetons de chasse', 'hunt tokens')} → 600 ${t('fragments', 'coins')}</button>
      </div></div>`;
  }
  return head(t('Boutique', 'Shop'), t('Lots, boîtes, boosters et récompenses facultatives.', 'Bundles, boxes, boosters and optional rewards.')) +
    '<div class="tabs">' + tabs.map(x => `<button class="${UI.shopTab === x[0] ? 'active' : ''}" data-act="tab" data-group="shopTab" data-arg="${x[0]}">${icon(x[2])} ${x[1]}</button>`).join('') + '</div>' + body;
};

/* ---------------- SAISON ---------------- */
VIEWS.season = function () {
  const s = currentSeason();
  const tier = seasonTier();
  const nextNeed = SEASON.tiers[Math.min(tier, SEASON.tiers.length - 1)].need;
  return head(nm(SEASON.name), t('Récoltez des jetons de chasse en course : chaque palier débloque une récompense. Rim est exclusif à cette saison.', 'Collect hunt tokens in runs: every tier unlocks a reward. Rim is exclusive to this season.'), '<span class="chip gold">' + icon('clock') + ' ' + s.daysLeft + ' ' + t('jours', 'days') + '</span>') +
    `<div class="panel gold" style="margin-bottom:16px">
      <div class="rowline"><b style="font-family:var(--serif);font-size:18px">${t('Palier', 'Tier')} ${tier} / ${SEASON.tiers.length}</b>
      <span class="chip gold">${icon('hunt')} ${fmt(state.season.tokens)} / ${fmt(nextNeed)}</span></div>
      ${bar(state.season.tokens / SEASON.tiers[SEASON.tiers.length - 1].need * 100)}
      <p class="sub" style="font-size:12.5px;margin-top:8px">${t('Période', 'Runs from')} ${SEASON.start} → ${SEASON.end}. ${t('Les jetons restent acquis après la saison.', 'Tokens are kept after the season.')}</p>
    </div>
    <div class="grid g4">` + SEASON.tiers.map(tr => {
    const unlocked = state.season.tokens >= tr.need, claimed = state.season.claimed.includes(tr.n);
    return `<article class="card ${claimed ? '' : unlocked ? 'selected' : ''}" style="opacity:${unlocked ? 1 : .6}">
        <div class="art" style="height:56px">${icon(tr.icon)}<span class="badge">${tr.n}</span></div>
        <p class="tiny" style="min-height:32px">${rewardText(tr.reward)}</p>
        ${bar(Math.min(100, state.season.tokens / tr.need * 100))}
        <button class="btn ${unlocked && !claimed ? 'gold' : ''}" style="justify-content:center" data-act="claimSeason" data-arg="${tr.n}" ${unlocked && !claimed ? '' : 'disabled'}>
          ${claimed ? icon('check') + ' ' + t('Réclamé', 'Claimed') : unlocked ? t('Réclamer', 'Claim') : fmt(tr.need) + ' ' + t('jetons', 'tokens')}</button>
      </article>`;
  }).join('') + '</div>' +
    '<h3 style="font-family:var(--serif);font-size:20px;margin:24px 0 12px">' + t('Quêtes de saison', 'Season quests') + '</h3><div class="grid g3">' +
    SEASON_QUESTS.map(q => {
      const prog = Math.min(q.goal, state.stats[q.stat === 'huntTokens' ? 'huntTokens' : q.stat] || 0);
      return `<article class="card"><div class="rowline"><span style="font-size:20px;color:var(--gold)">${icon(q.icon)}</span><span class="chip">${prog}/${q.goal}</span></div>
        <h4 style="font-size:14px">${nm(q.name)}</h4>${bar(prog / q.goal * 100)}
        <p class="tiny">${rewardText(q.reward)}</p></article>`;
    }).join('') + '</div>';
};
function rewardText(r) {
  const out = [];
  if (r.coins) out.push(coinTag(r.coins));
  if (r.keys) out.push(keyTag(r.keys));
  if (r.hunt) out.push(icon('hunt') + ' ' + r.hunt);
  if (r.tokens) out.push(icon('token') + ' ' + r.tokens);
  if (r.box) out.push(icon('box') + ' ' + t('boîte', 'box'));
  if (r.board) out.push(icon('board') + ' ' + nm(boardById(r.board).name));
  if (r.char) out.push(icon('user') + ' ' + nm(charById(r.char).name));
  return out.join(' · ');
}

/* ---------------- TOUR DU MONDE ---------------- */
VIEWS.world = function () {
  return head(t('Tour du monde', 'World tour'), t('Six destinations, six ambiances : décor, palette, musique et obstacles changent réellement.', 'Six destinations, six moods: decor, palette, music and obstacles really change.')) +
    '<div class="grid g2">' + DESTINATIONS.map(d => {
      const unlocked = destUnlocked(d), current = state.dest === d.id;
      return `<article class="card ${current ? 'selected' : ''}" style="padding:0;overflow:hidden">
        <div style="height:130px;position:relative;background:url('${artURL('world-'+d.id)}') center/cover">
          <div style="position:absolute;inset:0;background:radial-gradient(circle at 52% 62%,${d.pal.sun}66,transparent 55%)"></div>
          <div style="position:absolute;bottom:0;left:0;right:0;height:34px;background:linear-gradient(transparent,${d.pal.ground})"></div>
          <div style="position:absolute;right:10px;top:10px" class="badge">${d.idx}</div>
          ${d.collab ? '<div class="badge hot" style="left:10px;right:auto">' + t('Collab', 'Crossover') + '</div>' : ''}
          <div style="position:absolute;left:12px;bottom:8px;font-family:var(--serif);font-size:18px;text-shadow:0 2px 8px #000">${nm(d.name)}</div>
        </div>
        <div style="padding:14px;display:flex;flex-direction:column;gap:8px">
          <p class="tiny">${nm(d.tag)}</p>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="chip">${icon('music')} ${nm((BOOMBOX.find(b => b.id === d.music) || BOOMBOX[0]).name)}</span>
            <span class="chip">${icon('train')} ${t('décor propre', 'unique decor')}</span>
          </div>
          <button class="btn ${current ? '' : 'gold'}" style="justify-content:center" data-act="travel" data-arg="${d.id}" ${current || !unlocked ? 'disabled' : ''}>
            ${current ? icon('check') + ' ' + t('Destination active', 'Active destination') : unlocked ? t('Voyager', 'Travel') : icon('lock') + ' ' + fmt(d.unlock) + ' m'}
          </button>
        </div></article>`;
    }).join('') + '</div>';
};

/* ---------------- CLASSEMENTS ---------------- */
VIEWS.records = function () {
  ensureDaily();
  const tabs = [['week', t('Top Run', 'Top Run')], ['friends', t('Amis', 'Friends')], ['runs', t('Mes courses', 'My runs')]];
  let body = '';
  if (UI.lbTab === 'week') {
    const list = topRunEntries(), rank = myRank();
    body = `<div class="panel" style="margin-bottom:14px;display:flex;gap:14px;align-items:center;flex-wrap:wrap">
      <div class="medal ${medalFor(rank) ? (rank === 1 ? '' : rank <= 3 ? 's' : 'b') : ''}" style="width:44px;height:44px;font-size:16px">${rank}</div>
      <div style="flex:1;min-width:180px">
        <div class="eyebrow">${t('VOTRE RANG CETTE SEMAINE', 'YOUR RANK THIS WEEK')}</div>
        <b style="font-family:var(--serif);font-size:18px">${t('Semaine du', 'Week of')} ${state.week.key}</b>
        <p class="sub" style="font-size:12.5px">${t('Meilleur score de la semaine', 'Best score this week')} : ${fmt(state.week.score)}</p>
      </div>
      <div style="display:flex;gap:6px;align-items:center">
        <select data-act="filterCountry">${['ALL', ...COUNTRIES.map(c => c.code)].map(c => `<option value="${c}" ${((state.week.filterCountry || 'ALL') === c) ? 'selected' : ''}>${c === 'ALL' ? t('Monde', 'World') : c}</option>`).join('')}</select>
        <button class="btn ${state.week.claimed ? '' : 'gold'}" data-act="claimWeek" ${state.week.claimed ? 'disabled' : ''}>${icon('trophy')} ${state.week.claimed ? t('Réclamé', 'Claimed') : t('Récompense', 'Reward')}</button>
      </div></div>
      <div class="list">` + list.map((e, i) => `<div class="listrow ${e.me ? 'selected' : ''}" style="${e.me ? 'border-color:var(--gold)' : ''}">
        <span class="rank">${i + 1}</span>
        <span class="chip" style="font-size:11px;padding:3px 7px">${e.country.code}</span>
        <span class="grow"><b>${esc(e.name)}</b><small>${e.country.name}</small></span>
        <b style="font-family:var(--serif);color:var(--gold2)">${fmt(e.score)}</b>
        ${i === 0 ? '<span class="medal">1</span>' : i < 3 ? '<span class="medal s">' + (i + 1) + '</span>' : i < 10 ? '<span class="medal b">' + (i + 1) + '</span>' : ''}
      </div>`).join('') + '</div>';
  } else if (UI.lbTab === 'friends') {
    body = `<div class="panel" style="margin-bottom:14px;display:flex;gap:16px;flex-wrap:wrap;align-items:center">
      <div><div class="eyebrow">${t('VOTRE CODE', 'YOUR CODE')}</div><b style="font-family:var(--serif);font-size:20px;letter-spacing:.1em">${state.friendCode}</b>
      <p class="sub" style="font-size:12px">${t('Partagez ce code ou le QR pour ajouter des amis.', 'Share this code or QR to add friends.')}</p></div>
      <canvas data-qr="${state.friendCode}" width="140" height="140" style="background:#fff;border-radius:8px;padding:4px"></canvas>
      <div style="flex:1;min-width:200px;display:flex;gap:8px">
        <input type="text" id="friendcode" placeholder="${t('Code ami', 'Friend code')}" style="flex:1">
        <button class="btn gold" data-act="addFriend">${icon('plus')} ${t('Ajouter', 'Add')}</button>
      </div></div>
      <div class="list">${state.friends.length ? state.friends.map(f => `<div class="listrow"><span>${icon('user')}</span><span class="grow"><b>${esc(f.name)}</b><small>${f.code}</small></span><b>${fmt(f.score)}</b></div>`).join('') : '<div class="empty">' + t('Aucun ami pour l’instant.', 'No friends yet.') + '</div>'}</div>`;
  } else {
    body = state.history.length ? '<div class="list">' + state.history.map((r, i) => `<div class="listrow"><span class="rank">${String(i + 1).padStart(2, '0')}</span>
      <span class="grow"><b>${fmt(r.score)} pts</b><small>${new Date(r.date).toLocaleDateString(state.lang === 'fr' ? 'fr-FR' : 'en-US', { day: 'numeric', month: 'short' })} · ${fmt(r.distance)} m · ${nm(modeById(r.mode).name)} · ${nm(destById(r.dest).name)}</small></span></div>`).join('') + '</div>'
      : '<div class="empty">' + t('Votre premier record vous attend.', 'Your first record awaits.') + '</div>';
  }
  return head(t('Classements', 'Leaderboards'), t('Top Run hebdomadaire par pays, amis et historique local.', 'Weekly Top Run by country, friends and local history.')) +
    '<div class="tabs">' + tabs.map(x => `<button class="${UI.lbTab === x[0] ? 'active' : ''}" data-act="tab" data-group="lbTab" data-arg="${x[0]}">${x[1]}</button>`).join('') + '</div>' + body;
};

/* ---------------- PROFIL ---------------- */
VIEWS.profile = function () {
  const st = state.stats;
  const pts = collPoints();
  return head(t('Profil', 'Profile'), t('Vitrine, médailles, sauvegarde et partage.', 'Showcase, medals, save and sharing.')) +
    `<div class="grid g2">
      <div class="panel gold">
        <div style="display:flex;gap:14px;align-items:center">
          <div style="width:110px;height:130px;border-radius:12px;border:1px solid var(--line);overflow:hidden;background:radial-gradient(circle at 50% 30%,rgba(229,192,123,.18),transparent 70%)">${pCanvas(state.char, { pose: 'run' })}</div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <div class="eyebrow">${t('COUREUR', 'RUNNER')}</div>
            <input type="text" id="profilename" value="${esc(state.profile.name)}" style="font-size:17px;font-family:var(--serif)">
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <span class="chip gold">${icon('star')} ${fmt(pts)} ${t('pts de collection', 'collection pts')}</span>
              <span class="chip">${icon('trophy')} ${fmt(state.best)}</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:14px">
          ${['none', 'gold', 'rift', 'ember'].map(f => `<button class="chip ${state.profile.frame === f ? 'gold' : ''}" data-act="setFrame" data-arg="${f}">${icon('star')} ${f}</button>`).join('')}
        </div>
        <div class="dialog-actions">
          <button class="btn gold" data-act="shareCard">${icon('camera')} ${t('Carte de profil', 'Profile card')}</button>
          <button class="btn" data-act="openStudio">${icon('camera')} ${t('Studio photo', 'Photo studio')}</button>
        </div>
      </div>
      <div class="panel">
        <div class="eyebrow">${t('STATISTIQUES', 'STATISTICS')}</div>
        <div class="grid g2" style="margin-top:10px;gap:8px">
          ${[['runs', t('Courses', 'Runs'), 'play'], ['distance', t('Distance totale', 'Total distance'), 'map', ' m'], ['coins', t('Fragments', 'Coins'), 'shard'], ['trains', t('Trains dépassés', 'Trains passed'), 'train'], ['roofs', t('Toits parcourus', 'Rooftops'), 'ramp'], ['boards', t('Planches', 'Boards'), 'board'], ['saves', t('Sauvetages', 'Rescues'), 'key'], ['showdownWins', t('Showdown gagnés', 'Showdown wins'), 'skull']].map(x => `
            <div style="display:flex;gap:8px;align-items:center;padding:8px;border-radius:9px;background:rgba(255,255,255,.03);border:1px solid var(--line2)">
              <span style="color:var(--gold)">${icon(x[2])}</span><span style="font-size:12px;color:var(--muted)">${x[1]}</span><b style="margin-left:auto;font-family:var(--serif)">${fmt(st[x[0]] || 0)}${x[3] || ''}</b></div>`).join('')}
        </div>
      </div>
    </div>
    <div class="grid g2" style="margin-top:14px">
      <div class="panel"><div class="eyebrow">${t('COLLECTIONS', 'COLLECTIONS')}</div>
        <div class="list" style="margin-top:10px">${COLLECTIONS.map(c => {
      const s2 = collState(c);
      return `<div class="listrow"><span style="color:var(--gold)">${icon('star')}</span><span class="grow"><b>${nm(c.name)}</b>
          ${bar(s2.have / s2.total * 100, s2.complete ? 'good' : '')}<small>${s2.have}/${s2.total} · ${nm(c.desc)}</small></span>
          ${s2.complete && !s2.claimed ? `<button class="btn gold" data-act="claimColl" data-arg="${c.id}">+${c.reward}</button>` : s2.claimed ? '<span class="chip good">' + icon('check') + '</span>' : '<span class="chip">' + icon('lock') + '</span>'}</div>`;
    }).join('')}</div>
      </div>
      <div class="panel"><div class="eyebrow">${t('COMPTE & SAUVEGARDE', 'ACCOUNT & SAVE')}</div>
        <div class="list" style="margin-top:10px">
          <div class="listrow"><span>${icon('cloud')}</span><span class="grow"><b>${t('Sauvegarde en ligne', 'Cloud save')}</b><small>${state.cloud.synced ? t('Synchronisé', 'Synced') + ' ' + new Date(state.cloud.synced).toLocaleString() : t('Jamais synchronisé', 'Never synced')}</small></span>
            <button class="btn" data-act="cloudSync">${t('Synchroniser', 'Sync')}</button></div>
          <div class="listrow"><span>${icon('download')}</span><span class="grow"><b>${t('Exporter / Importer', 'Export / Import')}</b><small>${t('Transférez votre progression sur un autre appareil.', 'Move your progress to another device.')}</small></span>
            <button class="btn" data-act="exportSave">${t('Exporter', 'Export')}</button>
            <button class="btn" data-act="importSave">${t('Importer', 'Import')}</button></div>
          <div class="listrow"><span>${icon('help')}</span><span class="grow"><b>${t('Assistance', 'Support')}</b><small>${t('Questions fréquentes et contact.', 'FAQ and contact.')}</small></span>
            <button class="btn" data-act="openFAQ">${t('Ouvrir', 'Open')}</button></div>
          <div class="listrow"><span>${icon('news')}</span><span class="grow"><b>${t('Actualités & cadeaux', 'News & gifts')}</b><small>${t('Notes de version et boîte aux lettres.', 'Patch notes and inbox.')}</small></span>
            <button class="btn" data-act="openNews">${t('Ouvrir', 'Open')}</button></div>
        </div>
      </div>
    </div>`;
};

/* ---------------- helpers de mise en page ---------------- */
function head(title, sub, extra) {
  return `<div class="screen-head"><div><div class="eyebrow"><span class="rune-line"></span> RIFT RUNNER</div>
    <h2 class="title">${title}</h2><p class="sub" style="margin-top:6px">${sub}</p></div>
    <div style="display:flex;gap:8px;align-items:center">${extra || ''}</div></div>`;
}

/* ---------------- QR (pseudo) ---------------- */
function drawQR(cv, code) {
  const ctx = cv.getContext('2d');
  const n = 21, cell = cv.width / n;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#0c0e10';
  let s = [...String(code)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (r() > .55) ctx.fillRect(x * cell, y * cell, cell, cell);
  const finder = (x, y) => {
    ctx.fillStyle = '#fff'; ctx.fillRect(x * cell, y * cell, 7 * cell, 7 * cell);
    ctx.fillStyle = '#0c0e10'; ctx.fillRect(x * cell, y * cell, 7 * cell, cell); ctx.fillRect(x * cell, (y + 6) * cell, 7 * cell, cell);
    ctx.fillRect(x * cell, y * cell, cell, 7 * cell); ctx.fillRect((x + 6) * cell, y * cell, cell, 7 * cell);
    ctx.fillRect((x + 2) * cell, (y + 2) * cell, 3 * cell, 3 * cell);
  };
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
}
