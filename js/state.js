'use strict';

const SAVE_STORAGE_KEY = 'star_pixel_3d_save_v1';

const keys = {};
const mouse = { locked: false, x: CX, y: CY, dx: 0, dy: 0, left: false, right: false };

let player = {};
let upgrades = {};
let currentSystemIdx = 0;
let planets = [];
let stars = [];
let asteroids = [];
let enemies = [];
let allies = [];
let projectiles = [];
let particles = [];
let coins = [];
let floatingTexts = [];

let score = 0;
let bestScore = parseInt(localStorage.getItem('star_pixel_3d_best_v3') || '0', 10) || 0;
let credits = 0;
let totalCreditsEarned = 0;
let wave = 1;
let wavesCleared = 0;
let mode = 'WAVE';
let fleetTactic = 'ATTACK';
let kills = 0;

let hyperCoreLevel = 0;
let hyperCells = 0;
let jumpAnim = { active: false, timer: 0, targetSys: 0, swapped: false };

let waveBannerTimer = 0;
let waveBannerText = '';
let waveBannerSub = '';
let hitmarkerTimer = 0;
let muzzleFlash = 0;
let damageFlash = 0;
let lockedTarget = null;
let nearbyPlanet = null;
let dockedPlanet = null;
let incomingMissileTimer = 0;
let saveNoticeTimer = 0;
let saveNoticeText = '';
let gameTime = 0;

function clearInputs() {
  for (const k in keys) keys[k] = false;
  mouse.left = false;
  mouse.right = false;
  mouse.dx = 0;
  mouse.dy = 0;
}

function centerMouse() {
  mouse.x = CX;
  mouse.y = CY;
  mouse.dx = 0;
  mouse.dy = 0;
}

function getCurrentSystem() {
  return STAR_SYSTEMS[currentSystemIdx];
}

function getEnemyMesh(type) {
  return {
    scout: MESH_SCOUT,
    interceptor: MESH_INTERCEPTOR,
    assault: MESH_ASSAULT,
    boss: MESH_BOSS
  }[type] || MESH_SCOUT;
}

function getEnemyLabel(type) {
  const labels = I18N[currentLang].enemyLabels;
  return labels[type] || labels.scout;
}

function getAllyName(id) {
  const def = FLEET_DEFS.find(d => d.id === id);
  return def ? loc(def.short) : id;
}

function addScore(pts) {
  score += pts;
  if (score > bestScore) {
    bestScore = score;
    localStorage.setItem('star_pixel_3d_best_v3', String(bestScore));
  }
}

function showStatusNotice(text) {
  saveNoticeText = text;
  saveNoticeTimer = 2.0;
  const toast = document.getElementById('status-toast');
  if (toast) {
    toast.textContent = text;
    toast.classList.add('visible');
    if (toast._hideTimer) clearTimeout(toast._hideTimer);
    toast._hideTimer = setTimeout(() => toast.classList.remove('visible'), 1800);
  }
}

function pushOutOfPlanets(entity, margin) {
  for (const pl of planets) {
    const dx = entity.x - pl.x;
    const dy = entity.y - pl.y;
    const dz = entity.z - pl.z;
    const dist = Math.hypot(dx, dy, dz) || 1;
    const minDist = pl.radius + margin;
    if (dist < minDist) {
      const push = minDist / dist;
      entity.x = pl.x + dx * push;
      entity.y = pl.y + dy * push;
      entity.z = pl.z + dz * push;
    }
  }
}

function initStars() {
  stars = [];
  for (let i = 0; i < 230; i++) {
    stars.push({
      x: (Math.random() - 0.5) * 1600,
      y: (Math.random() - 0.5) * 1600,
      z: (Math.random() - 0.5) * 1600,
      color: Math.random() < 0.2 ? '#8ce8ff' : (Math.random() < 0.15 ? '#ffd48a' : '#ffffff'),
      size: Math.random() < 0.18 ? 2 : 1
    });
  }
}

function loadSystem(sysIdx, spawnInitialWave = false) {
  currentSystemIdx = Math.max(0, Math.min(STAR_SYSTEMS.length - 1, sysIdx));
  const sys = getCurrentSystem();

  planets = sys.planets.map((p, idx) => ({
    ...p,
    dockDist: 310,
    ry: idx * 1.1,
    mesh: createPlanetMesh(p.radius, p.cMain, p.cAcc, p.ring, p.ringCol)
  }));

  asteroids = [];
  enemies = [];
  projectiles = [];
  particles = [];
  coins = [];
  lockedTarget = null;
  nearbyPlanet = null;
  incomingMissileTimer = 0;
  spawnAsteroids(18);

  allies.forEach((al, i) => {
    const side = (i % 2 === 0 ? -1 : 1) * (Math.floor(i / 2) + 1);
    al.x = player.x + side * 42;
    al.y = player.y + (i % 3 - 1) * 18;
    al.z = player.z - 35 - Math.floor(i / 2) * 22;
  });

  if (spawnInitialWave) {
    startWave(1);
  } else {
    mode = 'FREE_FLIGHT';
    waveBannerTimer = 4.5;
    waveBannerText = t('bannerArrivalTitle', { name: loc(sys.name).toUpperCase() });
    waveBannerSub = t('bannerArrivalSub', { lvl: loc(sys.levelLabel), hp: sys.hpMult, cr: sys.crMult });
  }
}

function applyUpgradesToStats() {
  const oldMaxHull = player.maxHull || 120;
  player.maxHull = 120 + (upgrades.hull - 1) * 45;
  if (player.maxHull > oldMaxHull) {
    player.hull = Math.min(player.maxHull, player.hull + (player.maxHull - oldMaxHull));
  }
  player.maxShield = 110 + (upgrades.shield - 1) * 40;
  player.shieldRegen = 11 + (upgrades.shield - 1) * 4;
  player.maxBoost = 100 + (upgrades.engine - 1) * 25;
  player.boostSpeed = 215 + (upgrades.engine - 1) * 45;
  player.magnetRadius = 105 + (upgrades.magnet - 1) * 55;
  player.crBonusMult = 1 + (upgrades.magnet - 1) * 0.15;
  player.laserDamage = 18 + (upgrades.laser - 1) * 9;
  player.coolRate = 28 * (1 + (upgrades.cooling - 1) * 0.28);
  player.laserEnergyCost = Math.max(2.2, 5.4 * (1 - (upgrades.cooling - 1) * 0.12));

  const oldMaxMissiles = player.maxMissiles || 6;
  player.maxMissiles = 6 + (upgrades.missile - 1) * 2;
  if (player.maxMissiles > oldMaxMissiles) {
    player.missiles = Math.min(player.maxMissiles, player.missiles + (player.maxMissiles - oldMaxMissiles));
  }
  player.missileDamage = 220 + (upgrades.missile - 1) * 115;
  player.missileSplashRadius = 55 + (upgrades.missile - 1) * 18;
  player.missileMaxCd = Math.max(0.45, 1.0 - (upgrades.missile - 1) * 0.13);
  player.missileSpeed = 480 + (upgrades.missile - 1) * 35;
}

function resetGame() {
  audio.cancelHyperjump();
  audio.setBoost(false);
  clearInputs();
  centerMouse();

  upgrades = { laser: 1, missile: 1, hull: 1, shield: 1, engine: 1, cooling: 1, magnet: 1 };
  player = {
    x: 0, y: 0, z: 0,
    yaw: 0, pitch: 0, roll: 0,
    orient: quatIdentity(),
    speed: 48,
    vx: 0, vy: 0, vz: 0,
    hull: 120, maxHull: 120,
    shield: 110, maxShield: 110,
    shieldRegen: 11, shieldDelay: 0,
    energy: 100, maxEnergy: 100, overheated: false,
    boost: 100, maxBoost: 100, boostSpeed: 215, boosting: false,
    missiles: 6, maxMissiles: 6, missileDamage: 220,
    missileSplashRadius: 55, missileMaxCd: 1.0, missileSpeed: 480,
    laserDamage: 18, magnetRadius: 105, crBonusMult: 1,
    coolRate: 28, laserEnergyCost: 5.4,
    fireCd: 0, missileCd: 0, shake: 0, swayX: 0, swayY: 0, recoil: 0
  };
  applyUpgradesToStats();

  allies = [];
  floatingTexts = [];
  score = 0;
  credits = 0;
  totalCreditsEarned = 0;
  wave = 1;
  wavesCleared = 0;
  kills = 0;
  fleetTactic = 'ATTACK';
  hyperCoreLevel = 0;
  hyperCells = 0;
  jumpAnim = { active: false, timer: 0, targetSys: 0, swapped: false };

  hitmarkerTimer = 0;
  muzzleFlash = 0;
  damageFlash = 0;
  incomingMissileTimer = 0;
  lockedTarget = null;
  nearbyPlanet = null;
  dockedPlanet = null;
  needsStaticRender = true;

  loadSystem(0, true);
}

function readSaveData() {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || typeof data.currentSystemIdx !== 'number') return null;
    return data;
  } catch (e) {
    return null;
  }
}

function hasSaveData() {
  return !!readSaveData();
}

function getSaveSummary() {
  const data = readSaveData();
  if (!data) return '';
  const sys = STAR_SYSTEMS[data.currentSystemIdx] || STAR_SYSTEMS[0];
  const d = new Date(data.savedAt || Date.now());
  const time = d.toLocaleTimeString(I18N[currentLang].locale, { hour: '2-digit', minute: '2-digit' });
  return t('saveInfoFmt', {
    sys: loc(sys.name),
    wave: data.wave || 1,
    cr: data.credits || 0,
    time
  });
}

function saveGame(silent = false) {
  if (gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'HYPERJUMP') return false;
  try {
    const snapshot = {
      version: 1,
      savedAt: Date.now(),
      currentSystemIdx,
      credits,
      totalCreditsEarned,
      score,
      wave,
      wavesCleared,
      kills,
      mode,
      fleetTactic,
      hyperCoreLevel,
      hyperCells,
      upgrades: { ...upgrades },
      dockedPlanetId: dockedPlanet ? dockedPlanet.id : null,
      player: {
        x: player.x, y: player.y, z: player.z,
        yaw: player.yaw, pitch: player.pitch, roll: player.roll,
        orient: player.orient ? { ...player.orient } : quatIdentity(),
        speed: player.speed,
        hull: player.hull,
        shield: player.shield,
        energy: player.energy,
        boost: player.boost,
        missiles: player.missiles
      },
      allies: allies.map(a => ({
        id: a.id, hp: a.hp, x: a.x, y: a.y, z: a.z,
        yaw: a.yaw, pitch: a.pitch, fireCd: a.fireCd, missileCd: a.missileCd, healCd: a.healCd
      })),
      enemies: enemies.map(e => ({
        type: e.type, x: e.x, y: e.y, z: e.z,
        yaw: e.yaw, pitch: e.pitch, roll: e.roll,
        hp: e.hp, maxHp: e.maxHp, shield: e.shield, maxShield: e.maxShield,
        shieldDelay: e.shieldDelay, radius: e.radius, speed: e.speed,
        leadFactor: e.leadFactor, projSpeed: e.projSpeed,
        fireTimer: e.fireTimer, missileCd: e.missileCd, burstLeft: e.burstLeft,
        burstCd: e.burstCd, patternIdx: e.patternIdx, strafeDir: e.strafeDir,
        strafeTimer: e.strafeTimer, evadeTimer: e.evadeTimer, phase: e.phase,
        spawnedEscorts: e.spawnedEscorts, points: e.points,
        coinCount: e.coinCount, coinVal: e.coinVal
      })),
      coins: coins.map(c => ({
        x: c.x, y: c.y, z: c.z, vx: c.vx, vy: c.vy, vz: c.vz,
        value: c.value, ry: c.ry, life: c.life
      }))
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(snapshot));
    if (typeof refreshSaveButtons === 'function') refreshSaveButtons();
    if (!silent) {
      audio.playUpgrade();
      showStatusNotice(t('savedToast'));
      if (gameState === 'PLAYING') addFloatingText(t('savedToast'), '#4dff88');
    }
    return true;
  } catch (e) {
    return false;
  }
}

function loadGame() {
  const data = readSaveData();
  if (!data) {
    showStatusNotice(t('noSaveToast'));
    return false;
  }

  audio.cancelHyperjump();
  audio.setBoost(false);
  clearInputs();
  centerMouse();

  upgrades = {
    laser: 1, missile: 1, hull: 1, shield: 1, engine: 1, cooling: 1, magnet: 1,
    ...(data.upgrades || {})
  };
  const sp = data.player || {};
  player = {
    x: sp.x || 0, y: sp.y || 0, z: sp.z || 0,
    yaw: sp.yaw || 0, pitch: sp.pitch || 0, roll: sp.roll || 0,
    orient: sp.orient ? quatNormalize(sp.orient) : quatIdentity(),
    speed: sp.speed || 48,
    vx: 0, vy: 0, vz: 0,
    hull: 120, maxHull: 120,
    shield: 110, maxShield: 110,
    shieldRegen: 11, shieldDelay: 0,
    energy: sp.energy !== undefined ? sp.energy : 100, maxEnergy: 100, overheated: false,
    boost: sp.boost !== undefined ? sp.boost : 100, maxBoost: 100, boostSpeed: 215, boosting: false,
    missiles: sp.missiles !== undefined ? sp.missiles : 6, maxMissiles: 6, missileDamage: 220,
    missileSplashRadius: 55, missileMaxCd: 1.0, missileSpeed: 480,
    laserDamage: 18, magnetRadius: 105, crBonusMult: 1,
    coolRate: 28, laserEnergyCost: 5.4,
    fireCd: 0, missileCd: 0, shake: 0, swayX: 0, swayY: 0, recoil: 0
  };
  applyUpgradesToStats();
  if (sp.hull !== undefined) player.hull = Math.max(1, Math.min(player.maxHull, sp.hull));
  if (sp.shield !== undefined) player.shield = Math.max(0, Math.min(player.maxShield, sp.shield));
  if (sp.missiles !== undefined) player.missiles = Math.max(0, Math.min(player.maxMissiles, sp.missiles));

  score = data.score || 0;
  credits = data.credits || 0;
  totalCreditsEarned = data.totalCreditsEarned || credits;
  wave = data.wave || 1;
  wavesCleared = data.wavesCleared || 0;
  kills = data.kills || 0;
  fleetTactic = data.fleetTactic === 'DEFEND' ? 'DEFEND' : 'ATTACK';
  hyperCoreLevel = data.hyperCoreLevel || 0;
  hyperCells = data.hyperCells || 0;
  jumpAnim = { active: false, timer: 0, targetSys: 0, swapped: false };
  floatingTexts = [];
  hitmarkerTimer = 0;
  muzzleFlash = 0;
  damageFlash = 0;
  incomingMissileTimer = 0;
  lockedTarget = null;
  nearbyPlanet = null;
  dockedPlanet = null;

  loadSystem(data.currentSystemIdx || 0, false);
  mode = data.mode === 'WAVE' ? 'WAVE' : 'FREE_FLIGHT';

  allies = (data.allies || []).slice(0, 6).map(a => {
    const def = FLEET_DEFS.find(d => d.id === a.id) || FLEET_DEFS[0];
    return {
      id: def.id,
      hp: Math.max(1, Math.min(def.hp, a.hp || def.hp)),
      maxHp: def.hp,
      speed: def.speed,
      damage: def.damage,
      fireRate: def.fireRate,
      hasMissiles: !!def.hasMissiles,
      healer: !!def.healer,
      radius: def.radius,
      mesh: def.mesh,
      x: a.x || player.x, y: a.y || player.y, z: a.z || player.z - 40,
      vx: 0, vy: 0, vz: 0,
      yaw: a.yaw || player.yaw, pitch: a.pitch || 0,
      fireCd: a.fireCd || 0.4,
      missileCd: a.missileCd || 3.5,
      healCd: a.healCd || 4.0
    };
  });

  enemies = (data.enemies || []).map(e => ({
    ...e,
    vx: 0, vy: 0, vz: 0,
    mesh: getEnemyMesh(e.type)
  }));

  coins = (data.coins || []).map(c => ({ ...c }));

  startScreen.classList.add('hidden');
  pauseScreen.classList.add('hidden');
  hangarScreen.classList.add('hidden');
  starmapScreen.classList.add('hidden');
  gameoverScreen.classList.add('hidden');
  btnDockPrompt.classList.add('hidden');

  if (mode === 'FREE_FLIGHT' && data.dockedPlanetId) {
    const pl = planets.find(p => p.id === data.dockedPlanetId);
    if (pl) {
      dockAtPlanet(pl, true);
      showStatusNotice(t('loadedToast'));
      return true;
    }
  }

  gameState = 'PLAYING';
  touchControls.classList.add('active');
  needsStaticRender = true;
  if (typeof engagePointerLock === 'function') engagePointerLock();
  showStatusNotice(t('loadedToast'));
  addFloatingText(t('loadedToast'), '#38f3ff');
  return true;
}

function spawnAsteroids(count) {
  const sys = getCurrentSystem();
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const elev = (Math.random() - 0.5) * 1.0;
    const dist = 240 + Math.random() * 520;
    const radius = 12 + Math.random() * 16;
    asteroids.push({
      x: player.x + Math.sin(angle) * Math.cos(elev) * dist,
      y: player.y + Math.sin(elev) * dist,
      z: player.z + Math.cos(angle) * Math.cos(elev) * dist,
      vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 16, vz: (Math.random() - 0.5) * 16,
      rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
      drx: (Math.random() - 0.5) * 0.9, dry: (Math.random() - 0.5) * 0.9, drz: (Math.random() - 0.5) * 0.6,
      radius, hp: Math.round(radius * 2.2),
      mesh: createAsteroidMesh(radius, sys.astColor)
    });
  }
}

function startWave(num) {
  wave = num;
  mode = 'WAVE';
  enemies = [];

  const totalCount = Math.pow(2, num);
  const isBossWave = (num % 3 === 0);
  let remaining = totalCount;

  if (num === 1) {
    for (let i = 0; i < totalCount; i++) spawnEnemy('scout');
  } else if (num === 2) {
    const inters = Math.floor(totalCount / 2);
    const scouts = totalCount - inters;
    for (let i = 0; i < scouts; i++) spawnEnemy('scout');
    for (let i = 0; i < inters; i++) spawnEnemy('interceptor');
  } else {
    if (isBossWave) {
      spawnEnemy('boss');
      remaining--;
    }
    const assaults = Math.floor(remaining * 0.2);
    const inters = Math.floor(remaining * 0.35);
    const scouts = remaining - assaults - inters;
    for (let i = 0; i < scouts; i++) spawnEnemy('scout');
    for (let i = 0; i < inters; i++) spawnEnemy('interceptor');
    for (let i = 0; i < assaults; i++) spawnEnemy('assault');
  }

  waveBannerTimer = 3.4;
  waveBannerText = isBossWave ? t('bannerWaveBoss', { n: num }) : t('bannerWaveTitle', { n: num });
  waveBannerSub = t('bannerWaveSub', { sys: loc(getCurrentSystem().name).toUpperCase() });
  if (typeof callModHook === 'function') callModHook('on_wave_start', wave, currentSystemIdx);
}

function spawnEnemy(type, originPos = null) {
  const sys = getCurrentSystem();
  const spreadAngle = player.yaw + (Math.random() - 0.5) * 2.1;
  const dist = type === 'boss' ? 460 : (280 + Math.random() * 220);
  const yOff = (Math.random() - 0.5) * 140;

  const waveMult = 1 + (wave - 1) * 0.18;
  const totalMult = sys.hpMult * waveMult;

  const cfg = {
    scout:       { baseHp: 115, baseShield: 0,   radius: 12, speed: 92, lead: 0.28, projSpeed: 295, mesh: MESH_SCOUT,       pts: 220,  coins: 3,  coinVal: 22 },
    interceptor: { baseHp: 195, baseShield: 30,  radius: 15, speed: 84, lead: 0.52, projSpeed: 325, mesh: MESH_INTERCEPTOR, pts: 420,  coins: 4,  coinVal: 28 },
    assault:     { baseHp: 330, baseShield: 110, radius: 19, speed: 66, lead: 0.65, projSpeed: 305, mesh: MESH_ASSAULT,     pts: 720,  coins: 6,  coinVal: 35 },
    boss:        { baseHp: 980, baseShield: 380, radius: 36, speed: 44, lead: 0.78, projSpeed: 340, mesh: MESH_BOSS,        pts: 2600, coins: 16, coinVal: 45 }
  }[type];

  const hp = Math.round(cfg.baseHp * totalMult);
  const shield = Math.round(cfg.baseShield * totalMult);

  const sx = originPos ? originPos.x + (Math.random() - 0.5) * 90 : player.x + Math.sin(spreadAngle) * dist;
  const sy = originPos ? originPos.y + (Math.random() - 0.5) * 60 : player.y + yOff;
  const sz = originPos ? originPos.z + (Math.random() - 0.5) * 90 : player.z + Math.cos(spreadAngle) * dist;

  const enemy = {
    type,
    x: sx, y: sy, z: sz,
    vx: 0, vy: 0, vz: 0,
    yaw: 0, pitch: 0, roll: 0,
    hp, maxHp: hp,
    shield, maxShield: shield,
    shieldDelay: 0,
    radius: cfg.radius,
    speed: cfg.speed,
    leadFactor: cfg.lead,
    projSpeed: cfg.projSpeed,
    fireTimer: 0.8 + Math.random() * 1.1,
    missileCd: type === 'boss' ? 4.2 : 6.0,
    burstLeft: 0,
    burstCd: 0,
    patternIdx: 0,
    strafeDir: Math.random() < 0.5 ? -1 : 1,
    strafeTimer: 1.8 + Math.random() * 2.2,
    evadeTimer: 0,
    phase: Math.random() * Math.PI * 2,
    spawnedEscorts: false,
    mesh: cfg.mesh,
    points: cfg.pts,
    coinCount: cfg.coins,
    coinVal: Math.round(cfg.coinVal * sys.crMult)
  };
  pushOutOfPlanets(enemy, enemy.radius + 20);
  if (typeof callModHookWithEnemy === 'function') callModHookWithEnemy('on_enemy_spawn', enemy);
  enemies.push(enemy);
}

function hireAlly(defId) {
  if (allies.length >= 6) return;
  const def = FLEET_DEFS.find(d => d.id === defId);
  if (!def) return;
  const ally = {
    id: def.id,
    hp: def.hp, maxHp: def.hp,
    speed: def.speed,
    damage: def.damage,
    fireRate: def.fireRate,
    hasMissiles: !!def.hasMissiles,
    healer: !!def.healer,
    radius: def.radius,
    mesh: def.mesh,
    x: player.x + (Math.random() - 0.5) * 80,
    y: player.y + (Math.random() - 0.5) * 40,
    z: player.z - 45,
    vx: 0, vy: 0, vz: 0,
    yaw: player.yaw, pitch: 0,
    fireCd: 0.4,
    missileCd: 3.5,
    healCd: 4.0
  };
  pushOutOfPlanets(ally, ally.radius + 16);
  allies.push(ally);
}

function spawnCoins(x, y, z, count, valuePerCoin) {
  for (let i = 0; i < count; i++) {
    const sp = 24 + Math.random() * 52;
    const th = Math.random() * Math.PI * 2;
    const ph = (Math.random() - 0.5) * Math.PI;
    coins.push({
      x, y, z,
      vx: Math.cos(th) * Math.cos(ph) * sp,
      vy: Math.sin(ph) * sp,
      vz: Math.sin(th) * Math.cos(ph) * sp,
      value: valuePerCoin,
      ry: Math.random() * 6,
      life: 95
    });
  }
}

function spawnExplosion(x, y, z, count, colorA, colorB) {
  for (let i = 0; i < count; i++) {
    const sp = 32 + Math.random() * 125;
    const th = Math.random() * Math.PI * 2;
    const ph = (Math.random() - 0.5) * Math.PI;
    particles.push({
      x, y, z,
      vx: Math.cos(th) * Math.cos(ph) * sp,
      vy: Math.sin(ph) * sp,
      vz: Math.sin(th) * Math.cos(ph) * sp,
      life: 0.38 + Math.random() * 0.48,
      maxLife: 0.86,
      size: 2 + Math.random() * 3.8,
      color: Math.random() < 0.5 ? colorA : colorB
    });
  }
}

function addFloatingText(text, color = '#ffd740') {
  floatingTexts.push({
    text, color,
    x: CX + (Math.random() - 0.5) * 42,
    y: CY - 16,
    life: 1.25
  });
}
