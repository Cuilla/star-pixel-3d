'use strict';

function findBestMissileTarget(basis) {
  if (lockedTarget && enemies.includes(lockedTarget)) return lockedTarget;
  let best = null;
  let bestScore = Infinity;
  for (const e of enemies) {
    const c = worldToCam(e.x, e.y, e.z, basis);
    const dist = Math.hypot(e.x - player.x, e.y - player.y, e.z - player.z);
    if (dist > 1100) continue;
    const forwardBonus = c.z > 0 ? 0.55 : 1.35;
    const anglePenalty = c.z > 0 ? Math.hypot(c.x, c.y) / (c.z + 1) * 260 : 400;
    const score = (dist + anglePenalty) * forwardBonus;
    if (score < bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}

function firePlayerLaser(basis) {
  if (player.fireCd > 0 || player.overheated) return;
  const lvl = upgrades.laser;
  player.fireCd = Math.max(0.085, 0.145 - (lvl - 1) * 0.012);
  player.energy = Math.max(0, player.energy - player.laserEnergyCost);
  if (player.energy <= 1) player.overheated = true;

  player.recoil = 3.0;
  muzzleFlash = 0.06;
  audio.playLaser(lvl, false);

  const offsets = lvl >= 4 ? [-7, 0, 7] : [-6.5, 6.5];
  const laserColor = lvl >= 4 ? '#ff4dff' : (lvl >= 2 ? '#4dff88' : '#38f3ff');
  const laserSpeed = 550;
  const target = findBestMissileTarget(basis);

  offsets.forEach(off => {
    const sx = player.x + basis.right.x * off - basis.up.x * 3.5 + basis.forward.x * 12;
    const sy = player.y + basis.right.y * off - basis.up.y * 3.5 + basis.forward.y * 12;
    const sz = player.z + basis.right.z * off - basis.up.z * 3.5 + basis.forward.z * 12;
    const dir = target
      ? computeLeadDir(sx, sy, sz, target, laserSpeed, 0.75)
      : normalize3({
        x: player.x + basis.forward.x * 350 - sx,
        y: player.y + basis.forward.y * 350 - sy,
        z: player.z + basis.forward.z * 350 - sz
      });

    projectiles.push({
      owner: 'player', kind: 'laser',
      x: sx, y: sy, z: sz,
      vx: dir.x * laserSpeed, vy: dir.y * laserSpeed, vz: dir.z * laserSpeed,
      speed: laserSpeed,
      target,
      damage: player.laserDamage, color: laserColor, life: 1.8
    });
  });
  if (typeof callModHook === 'function') callModHook('on_laser_fire', player.laserDamage, offsets.length);
}

function firePlayerMissile(basis) {
  if (player.missileCd > 0 || player.missiles <= 0) return;
  const target = findBestMissileTarget(basis);
  player.missiles--;
  player.missileCd = player.missileMaxCd;
  player.recoil = 5.2;
  player.shake = Math.min(6, player.shake + 1.8);
  audio.playMissile(false);

  const sx = player.x - basis.up.x * 4 + basis.forward.x * 14;
  const sy = player.y - basis.up.y * 4 + basis.forward.y * 14;
  const sz = player.z - basis.up.z * 4 + basis.forward.z * 14;
  const initDir = target
    ? normalize3({ x: target.x - sx, y: target.y - sy, z: target.z - sz })
    : basis.forward;

  projectiles.push({
    owner: 'player', kind: 'missile',
    x: sx, y: sy, z: sz,
    vx: initDir.x * (player.missileSpeed * 0.72),
    vy: initDir.y * (player.missileSpeed * 0.72),
    vz: initDir.z * (player.missileSpeed * 0.72),
    speed: player.missileSpeed,
    splash: player.missileSplashRadius,
    target,
    damage: player.missileDamage,
    color: '#ffbe3b',
    life: 5.0
  });
  if (typeof callModHook === 'function') callModHook('on_missile_fire', player.missileDamage, player.missileSplashRadius);
}

function damageEnemy(enemy, amount, shieldBonusMult = 1.0) {
  enemy.shieldDelay = 3.5;
  if (enemy.type === 'scout' || enemy.type === 'interceptor') {
    if (enemy.evadeTimer <= 0 && Math.random() < 0.65) {
      enemy.evadeTimer = 0.55;
      enemy.strafeDir *= -1;
    }
  }

  let rem = amount;
  if (enemy.shield > 0) {
    const shieldDmg = rem * shieldBonusMult;
    const absorbed = Math.min(enemy.shield, shieldDmg);
    enemy.shield -= absorbed;
    rem = Math.max(0, rem - absorbed / shieldBonusMult);
  }
  if (rem > 0) enemy.hp -= rem;

  if (enemy.type === 'boss' && !enemy.spawnedEscorts && enemy.hp > 0 && enemy.hp <= enemy.maxHp * 0.5) {
    enemy.spawnedEscorts = true;
    spawnEnemy('scout', { x: enemy.x, y: enemy.y, z: enemy.z });
    spawnEnemy('scout', { x: enemy.x, y: enemy.y, z: enemy.z });
    addFloatingText(t('reinforcements'), '#ff4dff');
    audio.playWarning();
  }

  return enemy.hp <= 0;
}

function destroyEnemyAt(idx) {
  const e = enemies[idx];
  const isBoss = e.type === 'boss';
  spawnExplosion(e.x, e.y, e.z, isBoss ? 52 : 24, '#ffbe3b', '#ff3b5c');
  audio.playExplosion(isBoss);
  addScore(e.points);
  kills++;
  spawnCoins(e.x, e.y, e.z, e.coinCount, e.coinVal);

  if (isBoss && player.missiles < player.maxMissiles) {
    const gain = Math.min(2, player.maxMissiles - player.missiles);
    player.missiles += gain;
    addFloatingText(t('missileDropMany', { n: gain }), '#ffbe3b');
  } else if (e.type === 'assault' && Math.random() < 0.65 && player.missiles < player.maxMissiles) {
    player.missiles += 1;
    addFloatingText(t('missileDropOne'), '#ffbe3b');
  }

  enemies.splice(idx, 1);
  if (typeof callModHook === 'function') callModHook('on_enemy_kill', e.type, e.points, e.coinCount * e.coinVal);
}

function damagePlayer(amount) {
  player.shieldDelay = 3.0;
  player.shake = Math.min(8, player.shake + 4.2);
  damageFlash = 0.38;

  if (player.shield > 0) {
    const absorbed = Math.min(player.shield, amount);
    player.shield -= absorbed;
    const rem = amount - absorbed;
    if (rem > 0) {
      player.hull = Math.max(0, player.hull - rem);
      audio.playHit(false);
    } else {
      audio.playHit(true);
    }
  } else {
    player.hull = Math.max(0, player.hull - amount);
    audio.playHit(false);
  }
  if (player.hull <= 0) triggerGameOver();
}

function refreshGameOverStats() {
  const locale = I18N[currentLang].locale;
  document.getElementById('stat-score').textContent = score.toLocaleString(locale);
  document.getElementById('stat-best').textContent = bestScore.toLocaleString(locale);
  document.getElementById('stat-wave').textContent = `${wavesCleared} / ${loc(getCurrentSystem().name)}`;
  document.getElementById('stat-kills').textContent = `${kills} / ${totalCreditsEarned} CR`;
}

function triggerGameOver() {
  gameState = 'GAMEOVER';
  clearInputs();
  audio.cancelHyperjump();
  audio.setBoost(false);
  canvas.classList.remove('flying');
  audio.playExplosion(true);
  if (document.pointerLockElement) document.exitPointerLock();
  touchControls.classList.remove('active');
  btnDockPrompt.classList.add('hidden');
  needsStaticRender = true;

  refreshGameOverStats();
  gameoverScreen.classList.remove('hidden');
}

function initiateHyperjump(targetSysIdx) {
  const sys = STAR_SYSTEMS[targetSysIdx];
  if (!sys || targetSysIdx === currentSystemIdx) return;
  if (mode === 'WAVE') return;
  if (hyperCoreLevel < sys.reqCore || hyperCells < 1) return;

  hyperCells--;
  dockedPlanet = null;
  nearbyPlanet = null;
  lockedTarget = null;
  floatingTexts = [];
  player.speed = 48;
  player.roll = 0;
  player.swayX = 0;
  player.swayY = 0;

  clearInputs();
  centerMouse();
  hangarScreen.classList.add('hidden');
  starmapScreen.classList.add('hidden');
  btnDockPrompt.classList.add('hidden');
  touchControls.classList.remove('active');

  gameState = 'HYPERJUMP';
  canvas.classList.add('flying');
  jumpAnim = { active: true, timer: 0, targetSys: targetSysIdx, swapped: false };
  audio.setBoost(false);
  audio.playHyperjump();
}

function dockAtPlanet(planet, silent = false) {
  if (!planet || mode === 'WAVE') return;
  dockedPlanet = planet;
  gameState = 'HANGAR';
  clearInputs();
  audio.setBoost(false);
  if (!silent) audio.playDock();
  canvas.classList.remove('flying');
  if (document.pointerLockElement) document.exitPointerLock();
  btnDockPrompt.classList.add('hidden');
  touchControls.classList.remove('active');
  player.shield = player.maxShield;
  needsStaticRender = true;
  if (!silent) {
    saveGame(true);
    if (typeof callModHook === 'function') callModHook('on_dock', planet.id, currentSystemIdx);
  }
  renderHangarUI();
  hangarScreen.classList.remove('hidden');
}

function undockFromPlanet(launchNextWave = false) {
  if (dockedPlanet) {
    const dir = normalize3({
      x: player.x - dockedPlanet.x || 0,
      y: player.y - dockedPlanet.y || 0.2,
      z: player.z - dockedPlanet.z || 1
    });
    const safeDist = dockedPlanet.dockDist + 95;
    player.x = dockedPlanet.x + dir.x * safeDist;
    player.y = dockedPlanet.y + dir.y * safeDist;
    player.z = dockedPlanet.z + dir.z * safeDist;
    setPlayerEuler(Math.atan2(dir.x, dir.z), 0);
    player.roll = 0;
    player.swayX = 0;
    player.swayY = 0;
    player.speed = 65;
  }
  dockedPlanet = null;
  clearInputs();
  centerMouse();
  hangarScreen.classList.add('hidden');
  gameState = 'PLAYING';
  touchControls.classList.add('active');
  engagePointerLock();
  if (launchNextWave && mode === 'FREE_FLIGHT') startWave(wave + 1);
}

function getDiscountedPrice(basePrice, category) {
  if (dockedPlanet && dockedPlanet.discounts.includes(category)) {
    return Math.max(1, Math.round(basePrice * 0.85));
  }
  return basePrice;
}
