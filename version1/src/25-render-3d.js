/* ============================================================
   RENDU 3D · Three.js WebGL · Réaliste stylisé (dark fantasy éclipse)
   Remplace src/25-render.js pour le build 3D
   ============================================================ */

/* Globaux Three.js */
let R = {
  renderer: null, scene: null, camera: null,
  sunLight: null, hemiLight: null, playerLight: null,
  world: null, tracks: null, obstacles: null, pickups: null, fx: null,
  sky: null, embers: null,
  playerMesh: null, playerShadow: null,
  trainMeshes: {}, obstacleMeshes: {}, pickupMeshes: {},
  clock: new THREE.Clock(),
  size: { w: 800, h: 600, dpr: 1 }
};

/* Matériaux PBR (créés après initThree) */
let MAT = {};

function hex(h) { return new THREE.Color(h); }

function initThree() {
  const cv = document.getElementById('game-canvas');
  if (!cv) return;
  R.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  R.renderer.toneMapping = THREE.ACESFilmicToneMapping;
  R.renderer.toneMappingExposure = 1.15;
  R.renderer.shadowMap.enabled = true;
  R.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  R.size.w = cv.clientWidth; R.size.h = cv.clientHeight;
  R.renderer.setSize(R.size.w, R.size.h);

  R.scene = new THREE.Scene();
  R.scene.background = new THREE.Color(0x140c0a);
  R.scene.fog = new THREE.FogExp2(0x140c0a, 0.009);

  R.camera = new THREE.PerspectiveCamera(60, R.size.w / R.size.h, 0.2, 500);
  R.camera.position.set(0, 4.4, 8.6);
  R.camera.lookAt(0, 2, 40);

  // Lumière ambiante hémisphérique
  R.hemiLight = new THREE.HemisphereLight(0x4a3f38, 0x1a100c, 0.7);
  R.scene.add(R.hemiLight);

  // Lumière directionnelle soleil (éclipse, orangée)
  R.sunLight = new THREE.DirectionalLight(0xffa64d, 1.8);
  R.sunLight.castShadow = true;
  R.sunLight.shadow.mapSize.set(2048, 2048);
  R.sunLight.shadow.camera.near = 2;
  R.sunLight.shadow.camera.far = 200;
  R.sunLight.shadow.camera.left = -30;
  R.sunLight.shadow.camera.right = 30;
  R.sunLight.shadow.camera.top = 30;
  R.sunLight.shadow.camera.bottom = -10;
  R.sunLight.position.set(-10, 30, -20);
  R.scene.add(R.sunLight);

  // Lumière ponctuelle sur le joueur (rim/ambiance)
  R.playerLight = new THREE.PointLight(0xff9b4a, 1.0, 25);
  R.scene.add(R.playerLight);

  // Groupes de scènes
  R.world = new THREE.Group();
  R.tracks = new THREE.Group();
  R.obstacles = new THREE.Group();
  R.pickups = new THREE.Group();
  R.fx = new THREE.Group();
  R.scene.add(R.world, R.tracks, R.obstacles, R.pickups, R.fx);

  initMaterials();
  buildSkyAndEclipse();
  buildEmberParticles();
  buildTrackPool();

  window.addEventListener('resize', onResize);
  onResize();
}

function onResize() {
  if (!R.renderer || !R.camera) return;
  const cv = document.getElementById('game-canvas');
  R.size.w = cv.clientWidth; R.size.h = cv.clientHeight;
  R.camera.aspect = R.size.w / R.size.h;
  R.camera.updateProjectionMatrix();
  R.renderer.setSize(R.size.w, R.size.h);
}

function initMaterials() {
  const stone = 0x5a4d41, stoneDark = 0x3b322b;
  MAT = {
    ballast: new THREE.MeshStandardMaterial({ color: 0x6d5b46, roughness: 1, metalness: 0.05 }),
    sleeper: new THREE.MeshStandardMaterial({ color: 0x5d4037, roughness: 0.9, metalness: 0.1 }),
    rail: new THREE.MeshStandardMaterial({ color: 0x8a7355, roughness: 0.3, metalness: 0.85 }),
    railBright: new THREE.MeshStandardMaterial({ color: 0xc2a37a, roughness: 0.15, metalness: 0.95 }),
    stone: new THREE.MeshStandardMaterial({ color: stone, roughness: 0.9, metalness: 0.05 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: stoneDark, roughness: 0.95, metalness: 0.02 }),
    darkIron: new THREE.MeshStandardMaterial({ color: 0x2a2624, roughness: 0.5, metalness: 0.8 }),
    brass: new THREE.MeshStandardMaterial({ color: 0xb07a4f, roughness: 0.35, metalness: 0.82 }),
    trainDark: new THREE.MeshStandardMaterial({ color: 0x5b3a27, roughness: 0.45, metalness: 0.7 }),
    trainCrimson: new THREE.MeshStandardMaterial({ color: 0x8c5b3c, roughness: 0.5, metalness: 0.65 }),
    trainRoof: new THREE.MeshStandardMaterial({ color: 0x443a32, roughness: 0.55, metalness: 0.6 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x16222c, emissive: 0x2a1a10, emissiveIntensity: 0.5, roughness: 0.1, metalness: 0.9 }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xffd699 }),
    beam: new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0.12, depthWrite: false }),
    player: new THREE.MeshStandardMaterial({ color: 0xe5c07b, roughness: 0.6, metalness: 0.2 }),
    playerDark: new THREE.MeshStandardMaterial({ color: 0x8a7355, roughness: 0.7, metalness: 0.1 }),
    key: new THREE.MeshStandardMaterial({ color: 0x7fd9ff, emissive: 0x2ca8e8, emissiveIntensity: 1, roughness: 0.1, metalness: 0.8 }),
    coin: new THREE.MeshStandardMaterial({ color: 0xffbc55, emissive: 0xc89b4a, emissiveIntensity: 0.6, roughness: 0.1, metalness: 0.9 }),
    shadow: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45 }),
  };
}

/* ---------- Ciel, éclipse, embers ---------- */
function buildSkyAndEclipse() {
  R.sky = new THREE.Group();

  // Dôme céleste dégradé sombre
  const skyGeo = new THREE.SphereGeometry(260, 40, 25);
  const skyMat = new THREE.MeshBasicMaterial({ color: 0x0c0a09, fog: false, side: THREE.BackSide });
  R.sky.add(new THREE.Mesh(skyGeo, skyMat));

  // Éclipse solaire à l'horizon
  const ecZ = -200, ecY = 42;
  const blackSun = new THREE.Mesh(
    new THREE.CircleGeometry(20, 64),
    new THREE.MeshBasicMaterial({ color: 0x050406, fog: false })
  );
  blackSun.position.set(0, ecY, ecZ);
  R.sky.add(blackSun);

  const corona = new THREE.Mesh(
    new THREE.RingGeometry(19.5, 26, 80),
    new THREE.MeshBasicMaterial({ color: 0xffa640, transparent: true, opacity: 0.9, side: THREE.DoubleSide, fog: false })
  );
  corona.position.set(0, ecY, ecZ - 0.4);
  R.sky.add(corona);

  const outerGlow = new THREE.Mesh(
    new THREE.RingGeometry(24, 44, 80),
    new THREE.MeshBasicMaterial({ color: 0xd95b24, transparent: true, opacity: 0.25, side: THREE.DoubleSide, fog: false })
  );
  outerGlow.position.set(0, ecY, ecZ - 0.8);
  R.sky.add(outerGlow);

  // Silhouettes gothiques lointaines
  const silMat = new THREE.MeshBasicMaterial({ color: 0x120d0e, fog: false });
  for (let i = 0; i < 20; i++) {
    const ang = -Math.PI * 0.8 + (i / 19) * Math.PI * 0.65;
    const dist = 165 + (i % 4) * 12;
    const x = Math.sin(ang) * dist;
    const z = -Math.cos(ang) * dist;
    const h = 28 + (i * 13 % 38);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(6 + (i % 3) * 2.5, h, 4), silMat);
    spire.position.set(x, h * 0.4 - 5, z);
    R.sky.add(spire);
  }

  R.scene.add(R.sky);
}

function buildEmberParticles() {
  const count = 200;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 40;
    pos[i * 3 + 1] = 0.3 + Math.random() * 12;
    pos[i * 3 + 2] = -Math.random() * 140;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffa64d, size: 0.18, transparent: true, opacity: 0.7,
    blending: THREE.AdditiveBlending, depthWrite: false
  });
  R.embers = new THREE.Points(geo, mat);
  R.embers.userData = { pos, count };
  R.scene.add(R.embers);
}

/* ---------- Piste : rails, traverses, ballast ---------- */
const SEG_LEN = 24;
const SEG_COUNT = 12;
let trackSegments = [];

function buildTrackPool() {
  trackSegments = [];
  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = new THREE.Group();

    // Ballast
    const bed = new THREE.Mesh(new THREE.BoxGeometry(12, 0.5, SEG_LEN), MAT.ballast);
    bed.position.set(0, -0.25, 0);
    bed.receiveShadow = true;
    seg.add(bed);

    // Traverses + rails (3 voies)
    const sleepGeo = new THREE.BoxGeometry(2.4, 0.1, 0.4);
    const railGeo = new THREE.BoxGeometry(0.1, 0.14, SEG_LEN);
    for (const lx of LANES) {
      for (let z = -SEG_LEN / 2 + 1; z < SEG_LEN / 2; z += 1.7) {
        const sl = new THREE.Mesh(sleepGeo, MAT.sleeper);
        sl.position.set(lx, 0.05, z);
        sl.receiveShadow = true;
        seg.add(sl);
      }
      for (const off of [-0.95, 0.95]) {
        const rail = new THREE.Mesh(railGeo, MAT.rail);
        rail.position.set(lx + off, 0.17, 0);
        rail.receiveShadow = true;
        seg.add(rail);
        const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, SEG_LEN), MAT.railBright);
        railTop.position.set(lx + off, 0.24, 0);
        seg.add(railTop);
      }
    }

    // Parapets pierre côtés
    for (const side of [-1, 1]) {
      const px = side * 7.2;
      const plat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, SEG_LEN), MAT.stone);
      plat.position.set(px, 0.58, 0);
      plat.castShadow = true; plat.receiveShadow = true;
      seg.add(plat);
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, SEG_LEN), MAT.stoneDark);
      parapet.position.set(px + side * 1.05, 1.0, 0);
      parapet.castShadow = true; parapet.receiveShadow = true;
      seg.add(parapet);
    }

    seg.visible = false;
    R.tracks.add(seg);
    trackSegments.push({ group: seg, baseZ: 0 });
  }
}

function updateTracks() {
  const p = G.p;
  if (!p) return;
  const centerZ = p.z;
  const segZ = Math.floor(centerZ / SEG_LEN) * SEG_LEN;
  for (let i = 0; i < SEG_COUNT; i++) {
    const seg = trackSegments[i];
    const z = segZ + (i - Math.floor(SEG_COUNT / 2)) * SEG_LEN;
    seg.group.position.set(0, 0, z);
    seg.group.visible = true;
  }
  // Masquer les segments trop loin
  for (const seg of trackSegments) {
    const dz = seg.group.position.z - centerZ;
    if (dz < -SEG_LEN * 2 || dz > SEG_LEN * 8) seg.group.visible = false;
  }
}

/* ---------- Objets 3D (trains, obstacles, pickups) ---------- */

function createTrainMesh(o) {
  const g = new THREE.Group();
  const w = o.w, h = o.h, d = o.d;

  // Corps
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), MAT.trainDark);
  body.position.set(0, h / 2, 0);
  body.castShadow = true; body.receiveShadow = true;
  g.add(body);

  // Toit
  const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.98, 0.25, d * 0.98), MAT.trainRoof);
  roof.position.set(0, h + 0.12, 0);
  roof.castShadow = true; roof.receiveShadow = true;
  g.add(roof);

  // Bandes latérales
  const band = new THREE.Mesh(new THREE.BoxGeometry(w, 0.5, d), MAT.brass);
  band.position.set(0, h * 0.42, 0);
  g.add(band);

  // Vitres côté visible
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.85, h * 0.35), MAT.glass);
  glass.position.set(w / 2 + 0.01, h * 0.62, 0);
  glass.rotation.y = -Math.PI / 2;
  g.add(glass);
  const glass2 = glass.clone();
  glass2.position.set(-w / 2 - 0.01, h * 0.62, 0);
  glass2.rotation.y = Math.PI / 2;
  g.add(glass2);

  // Roues
  for (const wx of [-0.75, -0.2, 0.2, 0.75]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16), MAT.darkIron);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.2, d / 2 - 0.5);
    wheel.castShadow = true;
    g.add(wheel);
    const wheel2 = wheel.clone();
    wheel2.position.set(wx, 0.2, -d / 2 + 0.5);
    g.add(wheel2);
  }

  // Phares avant
  const ph1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), MAT.headlight);
  ph1.position.set(-w * 0.35, h * 0.2, d / 2 + 0.02);
  g.add(ph1);
  const ph2 = ph1.clone();
  ph2.position.set(w * 0.35, h * 0.2, d / 2 + 0.02);
  g.add(ph2);

  // Cône de phares (si allumés)
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.2, 14, 16), MAT.beam);
  beam.position.set(0, h * 0.15, d / 2 + 8);
  beam.rotation.x = Math.PI;
  beam.visible = false;
  beam.userData = { isBeam: true };
  g.add(beam);

  g.userData = { obj: o, beam };
  return g;
}

function updateTrainMesh(mesh, o) {
  mesh.position.set(o.x, 0, o.z);
  mesh.visible = true;
  const beam = mesh.userData.beam;
  if (o.headlights || o.oncoming) {
    beam.visible = true;
    beam.material.opacity = 0.15 + Math.sin(R.clock.getElapsedTime() * 6) * 0.05;
  } else {
    beam.visible = false;
  }
  // Tangage latéral si train mobile
  if (o.isMoving && o.swayPhase !== undefined) {
    mesh.position.x = o.x;
  }
}

function createPickupMesh(o) {
  let mesh;
  if (o.type === 'coin') {
    const geo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 16);
    mesh = new THREE.Mesh(geo, MAT.coin);
    mesh.rotation.x = Math.PI / 2;
  } else if (o.type === 'key') {
    mesh = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), MAT.key);
  } else {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), MAT.brass);
  }
  mesh.castShadow = true;
  mesh.userData = { obj: o };
  return mesh;
}

function updatePickupMesh(mesh, o) {
  mesh.position.set(o.x, o.y, o.z);
  mesh.visible = !o.taken;
  const t = R.clock.getElapsedTime();
  mesh.position.y = o.y + Math.sin(t * 4 + o.seed) * 0.12;
  mesh.rotation.y = t * 3;
}

/* ---------- Joueur 3D ---------- */
function buildPlayerMesh() {
  const g = new THREE.Group();

  // Torse
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.35), MAT.player);
  torso.position.set(0, 1.1, 0);
  torso.castShadow = true;
  g.add(torso);

  // Tête
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), MAT.playerDark);
  head.position.set(0, 1.55, 0);
  head.castShadow = true;
  g.add(head);

  // Jambes
  for (const sx of [-0.18, 0.18]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.75, 0.2), MAT.playerDark);
    leg.position.set(sx, 0.5, 0);
    leg.castShadow = true;
    g.add(leg);
  }

  // Bras
  for (const sx of [-0.34, 0.34]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.14), MAT.player);
    arm.position.set(sx, 1.05, 0.1);
    arm.castShadow = true;
    g.add(arm);
  }

  // Casque / couvre-chef
  const helm = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 12), MAT.playerDark);
  helm.position.set(0, 1.62, 0);
  helm.rotation.x = Math.PI / 2;
  g.add(helm);

  g.userData = { bobOffset: 0 };
  R.playerMesh = g;
  R.scene.add(g);

  // Ombre de contact sous le joueur
  const shadowGeo = new THREE.CircleGeometry(0.55, 32);
  R.playerShadow = new THREE.Mesh(shadowGeo, MAT.shadow);
  R.playerShadow.rotation.x = -Math.PI / 2;
  R.playerShadow.position.y = 0.02;
  R.scene.add(R.playerShadow);
}

function updatePlayerMesh() {
  const p = G.p;
  if (!p || !R.playerMesh) return;

  R.playerMesh.position.set(p.x, p.y, p.z);
  R.playerLight.position.set(p.x, p.y + 1, p.z);

  // Bobbing de course
  if (p.grounded && p.state === 'run') {
    const t = R.clock.getElapsedTime();
    const bob = Math.abs(Math.sin(t * 10)) * 0.06;
    R.playerMesh.position.y = p.y + bob;
    R.playerMesh.rotation.z = (p.tilt || 0) * 0.4;
  } else {
    R.playerMesh.rotation.z = 0;
  }

  // Inclinaison en saut
  if (!p.grounded) {
    R.playerMesh.rotation.x = Math.min(p.vy * 0.05, 0.6);
  } else {
    R.playerMesh.rotation.x = 0;
  }

  // Ombre de contact projetée sur currentGroundY
  const gy = G.currentGroundY != null ? G.currentGroundY : 0;
  R.playerShadow.position.set(p.x, gy + 0.02, p.z);
  const hgt = Math.max(0.2, 1 - gy / 8);
  R.playerShadow.scale.set(hgt, hgt, 1);
  R.playerShadow.material.opacity = 0.45 * hgt * (1 - Math.min(gy / 10, 0.7));
  R.playerShadow.visible = true;
}

/* ---------- Boucle de rendu ---------- */
let lastObjsCount = 0;

function syncObstacles() {
  // Supprimer les anciens
  for (const child of [...R.obstacles.children]) {
    if (child.userData && child.userData.obj) {
      const o = child.userData.obj;
      // L'objet n'existe plus dans G.objs
      if (!G.objs.includes(o)) {
        R.obstacles.remove(child);
        if (child.geometry) child.geometry.dispose();
        child.traverse(c => { if (c.material) c.material.dispose(); });
      }
    }
  }

  // Ajouter / mettre à jour
  for (const o of G.objs) {
    if (o.pick) continue;
    let mesh = null;
    for (const m of R.obstacles.children) {
      if (m.userData.obj === o) { mesh = m; break; }
    }
    if (!mesh) {
      if (o.style === 'train') mesh = createTrainMesh(o);
      else mesh = createSimpleObstacle(o);
      R.obstacles.add(mesh);
    }
    if (o.style === 'train') updateTrainMesh(mesh, o);
    else updateSimpleObstacle(mesh, o);
  }
}

function createSimpleObstacle(o) {
  const mat = o.style === 'gate' ? MAT.stoneDark : MAT.stone;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, o.d), mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.userData = { obj: o };
  return mesh;
}

function updateSimpleObstacle(mesh, o) {
  mesh.position.set(o.x, o.h / 2, o.z);
  mesh.scale.set(1, 1, 1);
  mesh.visible = true;
}

function syncPickups() {
  for (const child of [...R.pickups.children]) {
    if (child.userData && child.userData.obj && child.userData.obj.taken) {
      R.pickups.remove(child);
      if (child.geometry) child.geometry.dispose();
      child.traverse(c => { if (c.material) c.material.dispose(); });
    }
  }
  for (const o of G.objs) {
    if (!o.pick) continue;
    let mesh = null;
    for (const m of R.pickups.children) {
      if (m.userData.obj === o) { mesh = m; break; }
    }
    if (!mesh) {
      mesh = createPickupMesh(o);
      R.pickups.add(mesh);
    }
    updatePickupMesh(mesh, o);
  }
}

function updateEmbers() {
  if (!R.embers) return;
  const p = G.p;
  if (!p) return;
  const pos = R.embers.userData.pos;
  const count = R.embers.userData.count;
  const t = R.clock.getElapsedTime();
  for (let i = 0; i < count; i++) {
    pos[i * 3 + 2] += G.speed * 0.015;
    if (pos[i * 3 + 2] > p.z + 30) pos[i * 3 + 2] = p.z - 100;
    pos[i * 3 + 1] = 1 + Math.sin(t * 2 + i) * 0.6;
  }
  R.embers.geometry.attributes.position.needsUpdate = true;
  R.embers.position.z = p.z;
}

/* ---------- Rendu principal (appelé par la boucle de jeu) ---------- */
function render() {
  if (!R.renderer || !R.scene || !R.camera || !G.p) return;

  const dt = R.clock.getDelta();

  // Mise à jour caméra : suit le joueur en hauteur lissée
  const p = G.p;
  const targetCamY = 4.4 + Math.min(p.y, 16) * 0.55;
  R.camera.position.y += (targetCamY - R.camera.position.y) * 0.15;
  R.camera.position.z = p.z + 8.6;
  R.camera.position.x = p.x * 0.35;
  R.camera.lookAt(p.x * 0.4, p.y * 0.5 + 1.2, p.z + 22);

  // Roll de caméra au changement de voie
  if (p.tilt) R.camera.rotation.z = (p.tilt || 0) * 0.1;
  else R.camera.rotation.z = 0;

  updateTracks();
  syncObstacles();
  syncPickups();
  updatePlayerMesh();
  updateEmbers();

  // Lumière du joueur
  R.playerLight.position.set(p.x, p.y + 1.2, p.z);

  // Ombre directionnelle vers le joueur
  R.sunLight.target.position.set(p.x, 0, p.z + 10);
  R.sunLight.target.updateMatrixWorld();

  R.renderer.render(R.scene, R.camera);
}

function initRender3D() {
  initThree();
  buildPlayerMesh();
}

/* Nettoyage mémoire */
function dispose3D() {
  if (!R.renderer) return;
  R.renderer.renderLists.dispose();
  R.renderer.dispose();
}
