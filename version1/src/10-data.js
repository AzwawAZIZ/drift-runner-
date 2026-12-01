/* ============================================================
   DONNÉES DE JEU  ·  destinations, personnages, planches, méta
   ============================================================ */

const DESTINATIONS = [
  {
    id: 'citadel', idx: 'I', unlock: 0,
    name: { fr: 'Citadelle des Cendres', en: 'Cinder Citadel', es: 'Ciudadela de Cenizas' },
    tag: { fr: 'Ruines sous l’éclipse', en: 'Ruins under the eclipse', es: 'Ruinas bajo el eclipse' },
    pal: { sky: ['#0a0d11', '#241d1a', '#5a3b25'], sun: '#ffca7a', haze: '#2a221d', ground: '#5a4d41', ground2: '#3b322b', line: '#6d5b46', rail: '#c2a37a', rail2: '#6a5442', side: '#2e2823', side2: '#4a3f34', accent: '#e5c07b', accent2: '#ff9b4a', fog: '#241f1c', particle: '#ffb066' },
    decor: 'ruins', music: 'citadel', obstacle: ['#8a7355', '#6b563d'], train: ['#8c5b3c', '#b07a4f', '#5b3a27']
  },
  {
    id: 'neon', idx: 'II', unlock: 900,
    name: { fr: 'Tokyo Néon', en: 'Neon Tokyo', es: 'Tokio Neón' },
    tag: { fr: 'Toits saturés de lumière', en: 'Rooftops drowning in light', es: 'Azoteas de neón' },
    pal: { sky: ['#07091a', '#1b1240', '#3d2468'], sun: '#7fd9ff', haze: '#191233', ground: '#2a2740', ground2: '#1c1a2e', line: '#5b55a0', rail: '#6f68c9', rail2: '#3b3670', side: '#161327', side2: '#241f42', accent: '#7fd9ff', accent2: '#ff5fa2', fog: '#1b1636', particle: '#8fd9ff' },
    decor: 'city', music: 'neon', obstacle: ['#4a4470', '#37325a'], train: ['#2f3b7a', '#4c62c4', '#20264f']
  },
  {
    id: 'dunes', idx: 'III', unlock: 1400,
    name: { fr: 'Dunes de Verre', en: 'Glass Dunes', es: 'Dunas de Vidrio' },
    tag: { fr: 'Le désert qui chante', en: 'The singing desert', es: 'El desierto que canta' },
    pal: { sky: ['#141018', '#4a2c2a', '#d78a4a'], sun: '#ffe9b0', haze: '#6b432c', ground: '#c79a5f', ground2: '#a87b48', line: '#e0bd86', rail: '#b58a55', rail2: '#8a6640', side: '#7a5232', side2: '#a87d4f', accent: '#ffd9a0', accent2: '#ff7a3c', fog: '#8a6440', particle: '#ffe0a8' },
    decor: 'dunes', music: 'dunes', obstacle: ['#b58a55', '#8a6640'], train: ['#9a6a3f', '#c88f52', '#6d482a']
  },
  {
    id: 'venice', idx: 'IV', unlock: 1900,
    name: { fr: 'Venise Nocturne', en: 'Nocturne Venice', es: 'Venecia Nocturna' },
    tag: { fr: 'Canaux et pierres froides', en: 'Canals and cold stone', es: 'Canales y piedra fría' },
    pal: { sky: ['#050d12', '#0d2730', '#1d5560'], sun: '#bff4ff', haze: '#0d2b33', ground: '#2c3a3a', ground2: '#1e2a2b', line: '#7fa8a4', rail: '#6d928c', rail2: '#43605c', side: '#182322', side2: '#28393a', accent: '#9ef0e0', accent2: '#ffc46b', fog: '#123037', particle: '#a8f0e0' },
    decor: 'canal', music: 'venice', obstacle: ['#4a6360', '#354a48'], train: ['#2f4a52', '#4a7c86', '#1d3138']
  },
  {
    id: 'jade', idx: 'V', unlock: 2500,
    name: { fr: 'Forêt de Jade', en: 'Jade Forest', es: 'Bosque de Jade' },
    tag: { fr: 'Les racines ont repris la gare', en: 'Roots took the station back', es: 'Las raíces tomaron la estación' },
    pal: { sky: ['#04100c', '#0c2a1f', '#1e5a3c'], sun: '#c8ffb0', haze: '#0d2b1e', ground: '#2f4433', ground2: '#223228', line: '#79a878', rail: '#5d8a63', rail2: '#3c5d44', side: '#16231a', side2: '#25382a', accent: '#a8f0a0', accent2: '#ffd36b', fog: '#11291d', particle: '#baffab' },
    decor: 'forest', music: 'jade', obstacle: ['#3f5c45', '#2c4433'], train: ['#33543c', '#4f7a52', '#213a28']
  },
  {
    id: 'vegas', idx: 'VI', unlock: 3200,
    name: { fr: 'Néons de Minuit', en: 'Midnight Strip', es: 'Franja de Medianoche' },
    tag: { fr: 'Collaboration · La Maison des Cartes', en: 'Crossover · The House of Cards', es: 'Colaboración · La Casa de Cartas' },
    pal: { sky: ['#0b0410', '#2a0a2e', '#6b1440'], sun: '#ff9ecb', haze: '#2a0a24', ground: '#33202f', ground2: '#241621', line: '#a04a76', rail: '#b0557f', rail2: '#6d2f4c', side: '#1c101a', side2: '#331d2b', accent: '#ff5fa2', accent2: '#ffd166', fog: '#280e22', particle: '#ff9ecb' },
    decor: 'vegas', music: 'vegas', obstacle: ['#6b2f4c', '#4a1f36'], train: ['#7a1f4a', '#c02a64', '#4a0f2b'], collab: true
  }
];
const destById = id => DESTINATIONS.find(d => d.id === id) || DESTINATIONS[0];

/* ---------------- personnages ---------------- */
const CHARACTERS = [
  { id: 'ash', cost: 0, cur: 'coins', head: 'horns', name: { fr: 'Veilleur des Cendres', en: 'Ash Warden' }, desc: { fr: 'Le veilleur d’origine, forgé sous l’éclipse.', en: 'The original warden, forged under the eclipse.' }, col: { armor: '#3d4a58', trim: '#e5c07b', skin: '#c9a882', cape: '#8a3b32', glow: '#7fd9ff' } },
  { id: 'nova', cost: 900, cur: 'coins', head: 'phones', name: { fr: 'Nova', en: 'Nova' }, desc: { fr: 'DJ des toits, casque vissé sur les oreilles.', en: 'Rooftop DJ, headphones glued on.' }, col: { armor: '#2b3350', trim: '#7fd9ff', skin: '#8d6047', cape: '#ff5fa2', glow: '#7fd9ff' } },
  { id: 'kaito', cost: 260, cur: 'keys', head: 'visor', name: { fr: 'Kaito', en: 'Kaito' }, desc: { fr: 'Messager de Tokyo Néon, visière toujours allumée.', en: 'Neon Tokyo courier, visor always lit.' }, col: { armor: '#1f2a3a', trim: '#ff5fa2', skin: '#e0b58c', cape: '#7fd9ff', glow: '#ff5fa2' } },
  { id: 'sable', cost: 1400, cur: 'coins', head: 'hood', name: { fr: 'Sable', en: 'Sable' }, desc: { fr: 'Elle connaît chaque dune par son nom.', en: 'She knows every dune by name.' }, col: { armor: '#c79a5f', trim: '#fff0d0', skin: '#6d4326', cape: '#d96b2f', glow: '#ffd9a0' } },
  { id: 'dogana', cost: 1800, cur: 'coins', head: 'hat', name: { fr: 'Dogana', en: 'Dogana' }, desc: { fr: 'Gondolière des canaux noirs de Venise.', en: 'Gondolier of the black canals.' }, col: { armor: '#1e2a2b', trim: '#9ef0e0', skin: '#e6c1a0', cape: '#b03a4a', glow: '#9ef0e0' } },
  { id: 'root', cost: 60, cur: 'hunt', head: 'antler', name: { fr: 'Racine', en: 'Root' }, desc: { fr: 'Un gardien de la Forêt de Jade, à moitié écorce.', en: 'A Jade Forest guardian, half bark.' }, col: { armor: '#2f4433', trim: '#a8f0a0', skin: '#7a9a6a', cape: '#1e3a28', glow: '#c8ffb0' } },
  { id: 'vesper', cost: 2200, cur: 'coins', head: 'crown', name: { fr: 'Vesper', en: 'Vesper' }, desc: { fr: 'Reine des machines à sous et des néons.', en: 'Queen of slots and neon.' }, col: { armor: '#331d2b', trim: '#ffd166', skin: '#e8bd9c', cape: '#ff5fa2', glow: '#ff5fa2' } },
  { id: 'iron', cost: 900, cur: 'keys', head: 'helm', name: { fr: 'Fer-Blanc', en: 'Tin Iron' }, desc: { fr: 'Vieux wagonnier blindé, increvable.', en: 'Old armored wagon-man, unbreakable.' }, col: { armor: '#5a6068', trim: '#b0b8c0', skin: '#6d5a4a', cape: '#8a3b32', glow: '#ffd166' } },
  { id: 'lumen', cost: 3500, cur: 'coins', head: 'halo', name: { fr: 'Lumen', en: 'Lumen' }, desc: { fr: 'Une étincelle d’éclipse devenue coureuse.', en: 'A spark of the eclipse turned runner.' }, col: { armor: '#f0f0f0', trim: '#ffd166', skin: '#f6e6d0', cape: '#7fd9ff', glow: '#ffffff' } },
  { id: 'rim', cur: 'season', cost: 0, head: 'mask', name: { fr: 'Rim', en: 'Rim' }, desc: { fr: 'Exclusivité de la chasse de saison.', en: 'Season hunt exclusive.' }, col: { armor: '#1a2430', trim: '#ff5fa2', skin: '#cfd8e3', cape: '#7fd9ff', glow: '#ff5fa2' }, seasonOnly: true }
];
const OUTFITS = {
  ash: [{ id: 'default', name: { fr: 'Veilleur', en: 'Warden' }, cost: 0 }, { id: 'ember', name: { fr: 'Braise', en: 'Ember' }, cost: 240, col: { armor: '#5a2a22', trim: '#ffb066', cape: '#ff7a3c' } }, { id: 'frost', name: { fr: 'Givre', en: 'Frost' }, cost: 320, col: { armor: '#2a4a5a', trim: '#bff4ff', cape: '#7fd9ff' } }],
  nova: [{ id: 'default', name: { fr: 'Studio', en: 'Studio' }, cost: 0 }, { id: 'acid', name: { fr: 'Acide', en: 'Acid' }, cost: 300, col: { trim: '#c8ff40', cape: '#7fff5f' } }],
  kaito: [{ id: 'default', name: { fr: 'Coursier', en: 'Courier' }, cost: 0 }],
  sable: [{ id: 'default', name: { fr: 'Nomade', en: 'Nomad' }, cost: 0 }],
  dogana: [{ id: 'default', name: { fr: 'Gondolier', en: 'Gondolier' }, cost: 0 }],
  root: [{ id: 'default', name: { fr: 'Écorce', en: 'Bark' }, cost: 0 }],
  vesper: [{ id: 'default', name: { fr: 'Croupière', en: 'Pit Boss' }, cost: 0 }],
  iron: [{ id: 'default', name: { fr: 'Blindé', en: 'Plated' }, cost: 0 }],
  lumen: [{ id: 'default', name: { fr: 'Étincelle', en: 'Spark' }, cost: 0 }],
  rim: [{ id: 'default', name: { fr: 'Chasseur', en: 'Hunter' }, cost: 0 }]
};
const charById = id => CHARACTERS.find(c => c.id === id) || CHARACTERS[0];

/* ---------------- planches ---------------- */
const BOARDS = [
  { id: 'plank', name: { fr: 'Planche de bois', en: 'Wooden plank' }, cost: 0, cur: 'coins', power: 'none', dur: 18, col: ['#8a5a34', '#e5c07b'], desc: { fr: 'La planche d’origine : protection et vitesse.', en: 'The classic: protection and speed.' } },
  { id: 'jet', name: { fr: 'Jet-Rift', en: 'Rift Jet' }, cost: 600, cur: 'coins', power: 'doubleJump', dur: 20, col: ['#2a4a5a', '#7fd9ff'], desc: { fr: 'Double saut pendant toute la glisse.', en: 'Double jump while riding.' } },
  { id: 'glider', name: { fr: 'Aile-Delta', en: 'Delta Wing' }, cost: 900, cur: 'coins', power: 'glide', dur: 22, col: ['#3a2a5a', '#c8a0ff'], desc: { fr: 'Plane plus longtemps au-dessus des trains.', en: 'Glide longer above trains.' } },
  { id: 'shifter', name: { fr: 'Glisse-Champ', en: 'Field Shift' }, cost: 1200, cur: 'coins', power: 'laneShift', dur: 22, col: ['#1f3a2a', '#a8f0a0'], desc: { fr: 'Changement de voie instantané.', en: 'Instant lane switching.' } },
  { id: 'lowrider', name: { fr: 'Rase-Motte', en: 'Low Rider' }, cost: 1500, cur: 'coins', power: 'lowRide', dur: 24, col: ['#402028', '#ff6b6b'], desc: { fr: 'Reste baissé : passe sous tous les portiques.', en: 'Stays low: passes under every gate.' } },
  { id: 'trail', name: { fr: 'Sillage d’Or', en: 'Gold Trail' }, cost: 1800, cur: 'coins', power: 'trail', dur: 24, col: ['#5a4520', '#ffd166'], desc: { fr: 'Laisse une traînée qui vaut des points.', en: 'Leaves a glowing point-scoring trail.' } },
  { id: 'lodestone', name: { fr: 'Magnéto', en: 'Lodestone' }, cost: 70, cur: 'keys', power: 'magnet', dur: 24, col: ['#20303a', '#9fe0ff'], desc: { fr: 'Aimant permanent pendant la glisse.', en: 'Permanent magnet while riding.' } },
  { id: 'mint', name: { fr: 'Frappe Dorée', en: 'Mint Strike' }, cost: 90, cur: 'hunt', power: 'coinBonus', dur: 22, col: ['#3a3a1a', '#c8ff40'], desc: { fr: 'Chaque fragment vaut le double.', en: 'Every coin counts double.' } }
];
const boardById = id => BOARDS.find(b => b.id === id) || BOARDS[0];

/* ---------------- améliorations ---------------- */
const GEAR = [
  { id: 'magnet', icon: 'magnet', max: 5, cost: 220, name: { fr: 'Aimant runique', en: 'Runic magnet' }, desc: { fr: '+1,4 s d’attraction par niveau.', en: '+1.4 s of attraction per level.' } },
  { id: 'x2', icon: 'x2', max: 5, cost: 260, name: { fr: 'Double score', en: 'Score multiplier' }, desc: { fr: '+1,5 s de score doublé par niveau.', en: '+1.5 s of double score per level.' } },
  { id: 'wing', icon: 'wings', max: 5, cost: 300, name: { fr: 'Ailes de rift', en: 'Rift wings' }, desc: { fr: '+1,2 s de vol par niveau.', en: '+1.2 s of flight per level.' } },
  { id: 'boardDur', icon: 'board', max: 5, cost: 280, name: { fr: 'Réacteur de planche', en: 'Board reactor' }, desc: { fr: '+2 s de glisse par niveau.', en: '+2 s of ride per level.' } },
  { id: 'headstart', icon: 'bolt', max: 5, cost: 240, name: { fr: 'Départ lancé', en: 'Headstart' }, desc: { fr: '+200 m au départ par niveau.', en: '+200 m at start per level.' } },
  { id: 'boost', icon: 'star', max: 5, cost: 320, name: { fr: 'Boost de score', en: 'Score booster' }, desc: { fr: 'Score ×5 pendant 500 m de plus par niveau.', en: '×5 score for 500 m more per level.' } },
  { id: 'coinVal', icon: 'shard', max: 5, cost: 200, name: { fr: 'Valeur des fragments', en: 'Coin value' }, desc: { fr: '+2 fragments par fragment ramassé.', en: '+2 coins per coin picked.' } },
  { id: 'saveDisc', icon: 'key', max: 3, cost: 400, name: { fr: 'Sceau de sauvetage', en: 'Rescue seal' }, desc: { fr: 'Réduit le coût des sauvetages.', en: 'Reduces rescue cost.' } }
];
const GEAR_BY = Object.fromEntries(GEAR.map(g => [g.id, g]));
const gearLevel = id => state.gear[id] || 0;

/* ---------------- boosters consommables ---------------- */
const BOOSTERS = [
  { id: 'headstart', icon: 'bolt', cur: 'coins', price: 120, name: { fr: 'Départ lancé', en: 'Headstart' }, desc: { fr: 'Commencez 600 m plus loin.', en: 'Start 600 m ahead.' } },
  { id: 'mega', icon: 'flame', cur: 'keys', price: 3, name: { fr: 'Méga départ', en: 'Mega headstart' }, desc: { fr: 'Commencez 1 800 m plus loin.', en: 'Start 1 800 m ahead.' } },
  { id: 'boost', icon: 'star', cur: 'coins', price: 200, name: { fr: 'Boost de score', en: 'Score booster' }, desc: { fr: 'Score ×5 pendant les 800 premiers mètres.', en: '×5 score for the first 800 m.' } },
  { id: 'megaBoost', icon: 'sparkle', cur: 'keys', price: 5, name: { fr: 'Méga boost', en: 'Mega booster' }, desc: { fr: 'Score ×10 pendant 1 000 m.', en: '×10 score for 1 000 m.' } }
];
const BOOST_BY = Object.fromEntries(BOOSTERS.map(b => [b.id, b]));

/* ---------------- missions ---------------- */
const MISSION_TYPES = [
  { id: 'dist_run', icon: 'map', stat: 'distance', unit: 'm', base: 400, name: { fr: 'Parcourir {n} m en une course', en: 'Run {n} m in one run' } },
  { id: 'dist_total', icon: 'globe', stat: 'distanceTotal', unit: 'm', base: 2000, name: { fr: 'Parcourir {n} m', en: 'Run {n} m' } },
  { id: 'coins_run', icon: 'shard', stat: 'coinsRun', base: 60, name: { fr: 'Récolter {n} fragments en une course', en: 'Collect {n} coins in one run' } },
  { id: 'coins_total', icon: 'shard', stat: 'coinsTotal', base: 250, name: { fr: 'Récolter {n} fragments', en: 'Collect {n} coins' } },
  { id: 'jumps', icon: 'wings', stat: 'jumps', base: 25, name: { fr: 'Effectuer {n} sauts', en: 'Jump {n} times' } },
  { id: 'rolls', icon: 'redo', stat: 'rolls', base: 20, name: { fr: 'Effectuer {n} glissades', en: 'Roll {n} times' } },
  { id: 'roofs', icon: 'ramp', stat: 'roofs', base: 10, name: { fr: 'Courir sur {n} toits de train', en: 'Run on {n} train roofs' } },
  { id: 'trains', icon: 'train', stat: 'trains', base: 12, name: { fr: 'Dépasser {n} trains', en: 'Overtake {n} trains' } },
  { id: 'boards', icon: 'board', stat: 'boards', base: 4, name: { fr: 'Utiliser {n} planches', en: 'Use {n} boards' } },
  { id: 'boxes', icon: 'box', stat: 'boxes', base: 5, name: { fr: 'Ouvrir {n} boîtes', en: 'Open {n} boxes' } },
  { id: 'runs', icon: 'play', stat: 'runs', base: 4, name: { fr: 'Terminer {n} courses', en: 'Finish {n} runs' } },
  { id: 'keys', icon: 'key', stat: 'keysFound', base: 3, name: { fr: 'Trouver {n} clés en course', en: 'Find {n} keys in runs' } }
];
const MISSION_SETS = 15;
function missionFor(set, slot) {
  const type = MISSION_TYPES[(set * 3 + slot) % MISSION_TYPES.length];
  const n = (type.id === 'dist_run') ? Math.round(type.base * (1 + set * .55) / 50) * 50
    : Math.round(type.base * (1 + set * .5));
  return {
    id: 'm' + set + '_' + slot, set, slot, type: type.id, icon: type.icon,
    stat: type.stat, perRun: (type.id === 'dist_run' || type.id === 'coins_run'),
    goal: n, unit: type.unit || '',
    label: nm(type.name).replace('{n}', n),
    reward: 50 + set * 30, keys: set % 3 === 2 ? 1 : 0
  };
}
function currentMissions() { return [0, 1, 2].map(i => missionFor(state.missionSet, i)); }

const DAILY_QUEST_POOL = [
  { id: 'dq_runs', icon: 'play', goal: 3, stat: 'runs', name: { fr: 'Terminer 3 courses', en: 'Finish 3 runs' }, reward: 60 },
  { id: 'dq_coins', icon: 'shard', goal: 120, stat: 'coins', name: { fr: 'Récolter 120 fragments', en: 'Collect 120 coins' }, reward: 70 },
  { id: 'dq_dist', icon: 'map', goal: 1500, stat: 'distance', name: { fr: 'Parcourir 1 500 m', en: 'Run 1 500 m' }, reward: 80 },
  { id: 'dq_jump', icon: 'wings', goal: 30, stat: 'jumps', name: { fr: '30 sauts', en: '30 jumps' }, reward: 60 },
  { id: 'dq_roll', icon: 'redo', goal: 15, stat: 'rolls', name: { fr: '15 glissades', en: '15 rolls' }, reward: 60 },
  { id: 'dq_roof', icon: 'ramp', goal: 8, stat: 'roofs', name: { fr: '8 toits parcourus', en: '8 rooftops' }, reward: 90 },
  { id: 'dq_board', icon: 'board', goal: 2, stat: 'boards', name: { fr: '2 planches utilisées', en: 'Ride 2 boards' }, reward: 80 },
  { id: 'dq_score', icon: 'target', goal: 12000, stat: 'score', name: { fr: '12 000 points en une course', en: '12 000 points in one run' }, reward: 100 },
  { id: 'dq_word', icon: 'sparkle', goal: 1, stat: 'words', name: { fr: 'Compléter le mot du jour', en: 'Complete the daily word' }, reward: 110 },
  { id: 'dq_key', icon: 'key', goal: 1, stat: 'keysFound', name: { fr: 'Trouver une clé', en: 'Find a key' }, reward: 70 }
];
function rollDailyQuests(day) {
  const seed = [...day].reduce((a, c) => a + c.charCodeAt(0), 0);
  const out = [];
  for (let i = 0; i < 3; i++) {
    const q = DAILY_QUEST_POOL[(seed + i * 3) % DAILY_QUEST_POOL.length];
    if (!out.find(o => o.id === q.id)) out.push(q);
  }
  while (out.length < 3) out.push(DAILY_QUEST_POOL[out.length + 4]);
  return out;
}

/* ---------------- succès à paliers ---------------- */
const ACHIEVEMENTS = [
  { id: 'dist', icon: 'map', stat: 'distance', tiers: [5000, 25000, 75000, 200000], name: { fr: 'Marcheur d’éclipse', en: 'Eclipse walker' }, unit: 'm' },
  { id: 'coins', icon: 'shard', stat: 'coins', tiers: [500, 2500, 10000, 30000], name: { fr: 'Collectionneur', en: 'Collector' } },
  { id: 'roofs', icon: 'ramp', stat: 'roofs', tiers: [25, 150, 500, 1500], name: { fr: 'Funambule', en: 'Rooftop runner' } },
  { id: 'trains', icon: 'train', stat: 'trains', tiers: [30, 200, 800, 2000], name: { fr: 'Dépasseur de trains', en: 'Train surfer' } },
  { id: 'jumps', icon: 'wings', stat: 'jumps', tiers: [100, 800, 3000, 8000], name: { fr: 'Saltimbanque', en: 'Acrobat' } },
  { id: 'boards', icon: 'board', stat: 'boards', tiers: [10, 60, 250, 700], name: { fr: 'Planchiste', en: 'Boarder' } },
  { id: 'saves', icon: 'key', stat: 'saves', tiers: [1, 10, 40, 100], name: { fr: 'Increvable', en: 'Unbreakable' } },
  { id: 'showdown', icon: 'skull', stat: 'showdownWins', tiers: [1, 10, 50, 150], name: { fr: 'Roi du showdown', en: 'Showdown king' } }
];

/* ---------------- collections ---------------- */
const COLLECTIONS = [
  { id: 'origins', name: { fr: 'Les origines', en: 'Origins' }, members: ['ash', 'iron'], boards: ['plank'], reward: 400, desc: { fr: 'Ceux qui ont vu la première éclipse.', en: 'Those who saw the first eclipse.' } },
  { id: 'neon', name: { fr: 'Nuit électrique', en: 'Electric night' }, members: ['nova', 'kaito'], boards: ['jet'], reward: 700, desc: { fr: 'Deux voix, une seule fréquence.', en: 'Two voices, one frequency.' } },
  { id: 'wander', name: { fr: 'Les nomades', en: 'The nomads' }, members: ['sable', 'dogana'], boards: ['glider'], reward: 900, desc: { fr: 'Du désert aux canaux.', en: 'From desert to canals.' } },
  { id: 'roots', name: { fr: 'Sève et silence', en: 'Sap and silence' }, members: ['root'], boards: ['lowrider'], reward: 800, desc: { fr: 'La forêt se souvient.', en: 'The forest remembers.' } },
  { id: 'house', name: { fr: 'La maison gagne toujours', en: 'The house always wins' }, members: ['vesper'], boards: ['trail'], reward: 1100, desc: { fr: 'Néon, cartes et gros lots.', en: 'Neon, cards and jackpots.' } },
  { id: 'light', name: { fr: 'Lumière pure', en: 'Pure light' }, members: ['lumen'], boards: ['mint'], reward: 1500, desc: { fr: 'Une étincelle suffit.', en: 'A spark is enough.' } }
];

/* ---------------- modes ---------------- */
const MODES = [
  { id: 'classic', icon: 'play', name: { fr: 'Course infinie', en: 'Endless run' }, desc: { fr: 'Le mode de base : tenez le plus longtemps possible.', en: 'The base mode: survive as long as you can.' }, rule: {} },
  { id: 'marathon', icon: 'map', name: { fr: 'Marathon', en: 'Marathon' }, desc: { fr: 'Atteignez 5 000 m sans être rattrapé.', en: 'Reach 5 000 m without being caught.' }, rule: { goalDist: 5000, noCatch: false } },
  { id: 'chrono', icon: 'clock', name: { fr: 'Contre-la-montre', en: 'Time attack' }, desc: { fr: '90 secondes, un maximum de distance.', en: '90 seconds, maximum distance.' }, rule: { time: 90 } },
  { id: 'tagteam', icon: 'friends', name: { fr: 'Tag Team', en: 'Tag Team' }, desc: { fr: 'Trois coureurs, on change à chaque choc encaissé.', en: 'Three runners, swap after every hit.' }, rule: { team: 3 } },
  { id: 'onrun', icon: 'target', name: { fr: 'Défi unique', en: 'One-run challenge' }, desc: { fr: 'Une seule course par jour, score maximal.', en: 'One run per day, best score.' }, rule: { daily: true } },
  { id: 'boardonly', icon: 'board', name: { fr: 'Planche obligatoire', en: 'Board only' }, desc: { fr: 'Le score ne compte que sur la planche.', en: 'Score only counts while riding.' }, rule: { boardOnly: true } },
  { id: 'mystery', icon: 'eye', name: { fr: 'Obstacles mystères', en: 'Mystery obstacles' }, desc: { fr: 'Les pièges se révèlent au dernier moment.', en: 'Hazards reveal at the last second.' }, rule: { mystery: true } },
  { id: 'lava', icon: 'flame', name: { fr: 'Le sol est lave', en: 'Floor is lava' }, desc: { fr: 'Touchez le sol et vous brûlez : restez sur les toits.', en: 'Touch the ground and burn: stay on roofs.' }, rule: { lava: true } },
  { id: 'plants', icon: 'sparkle', name: { fr: 'Invasion végétale', en: 'Plant invasion' }, desc: { fr: 'Des racines envahissent les voies.', en: 'Roots overrun the lanes.' }, rule: { plants: true } },
  { id: 'showdown', icon: 'skull', name: { fr: 'Showdown', en: 'Showdown' }, desc: { fr: 'Course en direct contre 2 rivaux et leurs boîtes à pouvoirs.', en: 'Live race against 2 rivals and their power boxes.' }, rule: { showdown: true } }
];
const modeById = id => MODES.find(m => m.id === id) || MODES[0];

/* ---------------- boutique ---------------- */
const OFFERS = [
  { id: 'starter', icon: 'gift', name: { fr: 'Pack du veilleur', en: 'Warden pack' }, desc: { fr: '2 000 fragments, 5 clés, 1 planche Jet-Rift.', en: '2 000 coins, 5 keys, 1 Rift Jet board.' }, price: '4,99 €', give: { coins: 2000, keys: 5, boards: ['jet'] }, once: true },
  { id: 'seasonal', icon: 'star', name: { fr: 'Lot de saison', en: 'Season bundle' }, desc: { fr: '1 500 fragments, 8 clés, 25 jetons de chasse.', en: '1 500 coins, 8 keys, 25 hunt tokens.' }, price: '9,99 €', give: { coins: 1500, keys: 8, hunt: 25 } },
  { id: 'return_vesper', icon: 'user', name: { fr: 'Retour : Vesper', en: 'Return: Vesper' }, desc: { fr: 'Personnage Vesper + planche Sillage d’Or.', en: 'Vesper + Gold Trail board.' }, price: '7,99 €', give: { chars: ['vesper'], boards: ['trail'] }, once: true },
  { id: 'doublecoins', icon: 'shard', name: { fr: 'Fragments doublés', en: 'Double coins' }, desc: { fr: 'Doublement permanent de tous les fragments.', en: 'Permanent double coins.' }, price: '6,99 €', give: { doubleCoins: true }, once: true },
  { id: 'tokens', icon: 'token', name: { fr: 'Bourse de jetons', en: 'Token purse' }, desc: { fr: '40 jetons d’événement et 2 boîtes à jetons.', en: '40 event tokens and 2 token boxes.' }, price: '3,99 €', give: { tokens: 40, boxes: { token: 2 } } }
];
const AD_REWARDS = [
  { id: 'ad_coins', icon: 'shard', label: { fr: 'Regarder une pub · +150 fragments', en: 'Watch an ad · +150 coins' }, gives: () => { state.coins += 150; } },
  { id: 'ad_keys', icon: 'key', label: { fr: 'Regarder une pub · +1 clé', en: 'Watch an ad · +1 key' }, gives: () => { state.keys += 1; } },
  { id: 'ad_revive', icon: 'shield', label: { fr: 'Regarder une pub · sauvetage gratuit', en: 'Watch an ad · free rescue' }, runOnly: true },
  { id: 'ad_boost', icon: 'bolt', label: { fr: 'Regarder une pub · départ lancé', en: 'Watch an ad · headstart' }, gives: () => { state.consumables.headstart++; } }
];

/* ---------------- saison ---------------- */
const SEASON = {
  id: 's1',
  name: { fr: 'Saison I · La Chasse de Minuit', en: 'Season I · Midnight Hunt' },
  start: '2026-11-24', end: '2026-12-21',
  tiers: [
    { n: 1, need: 40, reward: { coins: 200 }, icon: 'shard' },
    { n: 2, need: 90, reward: { keys: 1 }, icon: 'key' },
    { n: 3, need: 150, reward: { coins: 300 }, icon: 'shard' },
    { n: 4, need: 220, reward: { box: 'mystery' }, icon: 'box' },
    { n: 5, need: 300, reward: { hunt: 5 }, icon: 'hunt' },
    { n: 6, need: 390, reward: { coins: 500 }, icon: 'shard' },
    { n: 7, need: 490, reward: { keys: 2 }, icon: 'key' },
    { n: 8, need: 600, reward: { box: 'super' }, icon: 'gift' },
    { n: 9, need: 720, reward: { board: 'lowrider' }, icon: 'board' },
    { n: 10, need: 850, reward: { coins: 900 }, icon: 'shard' },
    { n: 11, need: 999, reward: { hunt: 12 }, icon: 'hunt' },
    { n: 12, need: 1160, reward: { keys: 3, box: 'token' }, icon: 'key' },
    { n: 13, need: 1340, reward: { coins: 1400 }, icon: 'shard' },
    { n: 14, need: 1530, reward: { box: 'super' }, icon: 'gift' },
    { n: 15, need: 1730, reward: { char: 'rim', outfit: 'default' }, icon: 'user' }
  ]
};
const SEASON_QUESTS = [
  { id: 'sq1', icon: 'hunt', goal: 150, stat: 'huntTokens', name: { fr: 'Récolter 150 jetons de chasse', en: 'Collect 150 hunt tokens' }, reward: { hunt: 20 } },
  { id: 'sq2', icon: 'train', goal: 60, stat: 'trains', name: { fr: 'Dépasser 60 trains', en: 'Overtake 60 trains' }, reward: { coins: 800 } },
  { id: 'sq3', icon: 'ramp', goal: 40, stat: 'roofs', name: { fr: 'Courir sur 40 toits', en: 'Run 40 rooftops' }, reward: { keys: 3 } }
];

/* ---------------- événements quotidiens ---------------- */
const DAILY_EVENTS = [
  { day: 1, id: 'mystery', icon: 'box', name: { fr: 'Lundi mystère', en: 'Mystery Monday' }, desc: { fr: 'Chaque boîte trouvée contient un pouvoir aléatoire.', en: 'Every box found grants a random power.' } },
  { day: 2, id: 'jackpot', icon: 'star', name: { fr: 'Mardi jackpot', en: 'Jackpot Tuesday' }, desc: { fr: 'Le jackpot des boîtes est cinq fois plus fréquent.', en: 'Box jackpots are five times more likely.' } },
  { day: 3, id: 'char', icon: 'user', name: { fr: 'Mercredi du héros', en: 'Hero Wednesday' }, desc: { fr: 'Le personnage du jour rapporte +50 % de score.', en: 'Today’s character gives +50% score.' } },
  { day: 4, id: 'word', icon: 'sparkle', name: { fr: 'Jeudi des lettres', en: 'Letter Thursday' }, desc: { fr: 'Les lettres du mot rapportent une clé chacune.', en: 'Each word letter gives a key.' } },
  { day: 5, id: 'superbox', icon: 'gift', name: { fr: 'Vendredi super-boîte', en: 'Super box Friday' }, desc: { fr: 'Une super-boîte offerte à la première course.', en: 'A free super box on your first run.' } },
  { day: 6, id: 'tokens', icon: 'token', name: { fr: 'Samedi des jetons', en: 'Token Saturday' }, desc: { fr: 'Les jetons d’événement apparaissent par deux.', en: 'Event tokens spawn in pairs.' } },
  { day: 0, id: 'wordname', icon: 'scroll', name: { fr: 'Dimanche des noms', en: 'Name Sunday' }, desc: { fr: 'Récoltez les lettres d’un nom pour un prix.', en: 'Collect a name’s letters for a prize.' } }
];
const todaysEvent = () => DAILY_EVENTS.find(e => e.day === new Date().getDay()) || DAILY_EVENTS[0];

/* ---------------- mots du jour ---------------- */
const WORDS_FR = ['ORAGE', 'RIVAGE', 'ECLIPSE', 'TEMPETE', 'SENTIER', 'LANTERNE', 'CENDRE', 'MIRAGE', 'TONNERRE', 'VAGUE', 'AURORE', 'BRUME', 'FALAISE', 'COMETE', 'ZENITH'];
const WORDS_EN = ['STORM', 'SHORE', 'ECLIPSE', 'TEMPEST', 'PATHWAY', 'LANTERN', 'ASHEN', 'MIRAGE', 'THUNDER', 'WAVE', 'DAWNING', 'MIST', 'CLIFF', 'COMET', 'ZENITH'];
function wordOfDay() {
  const words = S.lang === 'en' ? WORDS_EN : WORDS_FR;
  const seed = dayKey().split('-').reduce((a, b) => a + Number(b), 0);
  return words[seed % words.length].slice(0, 6);
}

/* ---------------- musique ---------------- */
const scaleMinor = [0, 2, 3, 5, 7, 8, 10];
const scaleDorian = [0, 2, 3, 5, 7, 9, 10];
const scalePenta = [0, 3, 5, 7, 10];
Audio2.TRACKS = {
  citadel: { bpm: 96, root: 110, scale: scaleMinor, chords: [[0, 2, 4], [3, 5, 0], [5, 0, 2], [4, 6, 1]], lead: 'triangle', bell: true },
  neon: { bpm: 118, root: 130.8, scale: scaleDorian, chords: [[0, 2, 4], [4, 6, 1], [2, 4, 6], [5, 0, 2]], lead: 'square', leadVol: .04, bell: false },
  dunes: { bpm: 88, root: 98, scale: scalePenta, chords: [[0, 2, 4], [2, 4, 0], [4, 0, 2], [3, 5, 0]], lead: 'sine', bell: true },
  venice: { bpm: 76, root: 116.5, scale: scaleMinor, chords: [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]], lead: 'triangle', bell: true, perc: false },
  jade: { bpm: 104, root: 87.3, scale: scalePenta, chords: [[0, 3, 4], [2, 5, 0], [4, 0, 2], [3, 5, 6]], lead: 'sine', bell: true },
  vegas: { bpm: 126, root: 123.5, scale: scaleDorian, chords: [[0, 2, 4], [5, 1, 3], [2, 4, 6], [4, 6, 1]], lead: 'sawtooth', leadVol: .03, bell: false },
  eclipse: { bpm: 92, root: 103.8, scale: scaleMinor, chords: [[0, 2, 4], [4, 6, 1], [3, 5, 0], [5, 0, 2]], lead: 'triangle', bell: true },
  showdown: { bpm: 140, root: 110, scale: scaleMinor, chords: [[0, 2, 4], [3, 5, 0], [4, 6, 1], [5, 0, 2]], lead: 'square', leadVol: .035 }
};
const BOOMBOX = [
  { id: 'auto', name: { fr: 'Auto (destination)', en: 'Auto (destination)' } },
  { id: 'citadel', name: { fr: 'Cendres · thème', en: 'Cinders · theme' } },
  { id: 'neon', name: { fr: 'Néon · synthwave', en: 'Neon · synthwave' } },
  { id: 'dunes', name: { fr: 'Dunes · oud', en: 'Dunes · oud' } },
  { id: 'venice', name: { fr: 'Venise · nocturne', en: 'Venice · nocturne' } },
  { id: 'jade', name: { fr: 'Jade · forêt', en: 'Jade · forest' } },
  { id: 'vegas', name: { fr: 'Minuit · jackpot', en: 'Midnight · jackpot' } },
  { id: 'eclipse', name: { fr: 'Éclipse · menu', en: 'Eclipse · menu' } },
  { id: 'none', name: { fr: 'Aucune musique', en: 'No music' } }
];

/* ---------------- voix / noms ---------------- */
const COUNTRIES = [
  { code: 'FR', name: 'France', flag: '🇫🇷' }, { code: 'JP', name: 'Japon', flag: '🇯🇵' }, { code: 'US', name: 'USA', flag: '🇺🇸' },
  { code: 'BR', name: 'Brésil', flag: '🇧🇷' }, { code: 'DE', name: 'Allemagne', flag: '🇩🇪' }, { code: 'KR', name: 'Corée', flag: '🇰🇷' },
  { code: 'IT', name: 'Italie', flag: '🇮🇹' }, { code: 'ES', name: 'Espagne', flag: '🇪🇸' }, { code: 'MX', name: 'Mexique', flag: '🇲🇽' }, { code: 'IN', name: 'Inde', flag: '🇮🇳' }
];
const PSEUDOS = ['Kaze', 'Nyx', 'Sable', 'Rift', 'Owari', 'Lumen', 'Vega', 'Kuro', 'Aria', 'Zephyr', 'Mono', 'Néon', 'Osse', 'Tempo', 'Iris', 'Rune', 'Fenrir', 'Yuki', 'Coda', 'Vortex'];
function makeRanking(seedStr, count = 9, scale = 1) {
  let s = [...seedStr].reduce((a, c) => a + c.charCodeAt(0), 7);
  const r = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
  const list = [];
  for (let i = 0; i < count; i++) {
    const c = COUNTRIES[Math.floor(r() * COUNTRIES.length)];
    list.push({ name: PSEUDOS[Math.floor(r() * PSEUDOS.length)] + (r() > .5 ? Math.floor(r() * 99) : ''), country: c, score: Math.floor((120000 - i * 9000 + r() * 9000) * scale) });
  }
  return list.sort((a, b) => b.score - a.score);
}

/* ---------------- fiches annexes ---------------- */
const NEWS = [
  { id: 'n1', icon: 'sparkle', date: '2026-11-28', title: { fr: 'Version 2.0 — le rift s’ouvre', en: 'Version 2.0 — the rift opens' }, body: { fr: 'Trains de face, rampes, toits, poursuivant, planches à pouvoirs, saisons et Showdown.', en: 'Oncoming trains, ramps, rooftops, chaser, powered boards, seasons and Showdown.' } },
  { id: 'n2', icon: 'gift', date: '2026-11-30', title: { fr: 'Cadeau de lancement', en: 'Launch gift' }, body: { fr: 'Réclamez 500 fragments et 3 clés dans la boîte aux lettres.', en: 'Claim 500 coins and 3 keys in the inbox.' } },
  { id: 'n3', icon: 'star', date: '2026-12-01', title: { fr: 'Saison I : la Chasse de Minuit', en: 'Season I: Midnight Hunt' }, body: { fr: 'Récoltez des jetons de chasse et débloquez Rim, exclusif.', en: 'Collect hunt tokens and unlock Rim, exclusive.' } }
];
const FAQ = [
  { q: { fr: 'Comment monter sur un train ?', en: 'How do I get on a train?' }, a: { fr: 'Repérez la rampe juste devant : elle vous porte sur le toit. Vous pouvez ensuite sauter de toit en toit.', en: 'Look for the ramp right in front: it carries you onto the roof. Then hop from roof to roof.' } },
  { q: { fr: 'Comment échapper au garde ?', en: 'How do I escape the guard?' }, a: { fr: 'Chaque choc léger le rapproche. Courez proprement : la distance remonte. À zéro, vous êtes rattrapé.', en: 'Each light hit brings him closer. Run clean: the gap recovers. At zero, you are caught.' } },
  { q: { fr: 'À quoi servent les clés ?', en: 'What are keys for?' }, a: { fr: 'À vous relever après une chute. Chaque sauvetage dans la même course coûte le double du précédent.', en: 'To get back up after a crash. Each rescue in the same run costs double the previous one.' } },
  { q: { fr: 'Comment gagner des jetons de chasse ?', en: 'How do I earn hunt tokens?' }, a: { fr: 'Ils apparaissent en course pendant la saison, et dans les boîtes et quêtes de saison.', en: 'They appear in runs during the season, and in boxes and season quests.' } },
  { q: { fr: 'Ma sauvegarde est-elle transférable ?', en: 'Can I transfer my save?' }, a: { fr: 'Oui : Réglages → Compte → Exporter, puis Importer sur l’autre appareil.', en: 'Yes: Settings → Account → Export, then Import on the other device.' } }
];

/* ---------------- événements de la semaine ---------------- */
function currentSeason() {
  const now = new Date();
  const s = state.season;
  const start = new Date(SEASON.start), end = new Date(SEASON.end);
  const active = now >= start && now <= end;
  return { ...SEASON, active, daysLeft: Math.max(0, daysBetween(dayKey(now), dayKey(end))) };
}
