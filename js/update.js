'use strict';

function computeLeadDir(sx, sy, sz, tgt, projSpeed, leadFactor) {
  const dx = tgt.x - sx;
  const dy = tgt.y - sy;
  const dz = tgt.z - sz;
  const dist = Math.hypot(dx, dy, dz) || 1;
  const t = Math.min(1.6, dist / projSpeed) * leadFactor;
  const tx = tgt.x + (tgt.vx || 0) * t;
  const ty = tgt.y + (tgt.vy || 0) * t;
  const tz = tgt.z + (tgt.vz || 0) * t;
  return normalize3({ x: tx - sx, y: ty - sy, z: tz - sz });
}

function fireEnemyPlasma(e, aim, dmg, speed, color) {
  projectiles.push({
    owner: 'enemy',
    kind: 'plasma',
    x: e.x + aim.x * (e.radius * 0.8),
    y: e.y + aim.y * (e.radius * 0.8),
    z: e.z + aim.z * (e.radius * 0.8),
    vx: aim.x * speed,
    vy: aim.y * speed,
    vz: aim.z * speed,
    damage: Math.round(dmg),
    color,
    life: 3.1
  });
}

function fireEnemyMissile(e, target, dmg) {
  const dir = normalize3({ x: target.x - e.x, y: target.y - e.y, z: target.z - e.z });
  projectiles.push({
    owner: 'enemy',
    kind: 'missile',
    x: e.x + dir.x * (e.radius + 4),
    y: e.y + dir.y * (e.radius + 4),
    z: e.z + dir.z * (e.radius + 4),
    vx: dir.x * 195,
    vy: dir.y * 195,
    vz: dir.z * 195,
    speed: 245,
    target,
    damage: Math.round(dmg),
    color: '#ff3b5c',
    life: 4.5
  });
  if (target === player) {
    audio.playMissile(true);
    audio.playWarning();
    incomingMissileTimer = 2.0;
  }
}

function update(dt) {
  gameTime += dt;

  if (gameState === 'HYPERJUMP') {
    for (const pl of planets) pl.ry += dt * 0.08;
    jumpAnim.timer += dt;
    player.z += dt * (200 + jumpAnim.timer * 1400);
    if (jumpAnim.timer >= 1.85 && !jumpAnim.swapped) {
      jumpAnim.swapped = true;
      player.x = 0; player.y = 0; player.z = 0;
      setPlayerEuler(0, 0);
      player.roll = 0;
      loadSystem(jumpAnim.targetSys, false);
    }
    if (jumpAnim.timer >= 2.55) {
      jumpAnim.active = false;
      clearInputs();
      centerMouse();
      gameState = 'PLAYING';
      touchControls.classList.add('active');
    }
    return;
  }

  if (gameState !== 'PLAYING') {
    if (gameState === 'START') {
      for (const pl of planets) pl.ry += dt * 0.08;
      setPlayerEuler(player.yaw + dt * 0.12, Math.sin(gameTime * 0.25) * 0.1);
      player.z += dt * 25;
    }
    return;
  }

  for (const pl of planets) pl.ry += dt * 0.08;
  if (typeof callModHook === 'function') callModHook('on_update', dt);

  let turnYaw = 0, turnPitch = 0;
  if (mouse.locked) {
    turnYaw = mouse.dx * 0.0042;
    turnPitch = -mouse.dy * 0.0042;
    mouse.dx = 0; mouse.dy = 0;
  }

  if (keys['ArrowLeft']) turnYaw -= 2.6 * dt;
  if (keys['ArrowRight']) turnYaw += 2.6 * dt;
  if (keys['ArrowUp']) turnPitch += 2.2 * dt;
  if (keys['ArrowDown']) turnPitch -= 2.2 * dt;

  let rollInput = 0;
  if (keys['KeyA']) rollInput += 1;
  if (keys['KeyD']) rollInput -= 1;
  const turnRoll = rollInput * 2.5 * dt;

  if (turnYaw !== 0 || turnPitch !== 0 || turnRoll !== 0) {
    rotatePlayerOrientation(turnYaw, turnPitch, turnRoll);
  }
  player.swayX += (Math.max(-6, Math.min(6, -turnYaw * 140)) - player.swayX) * Math.min(1, dt * 8);
  player.swayY += (Math.max(-4, Math.min(4, turnPitch * 120)) - player.swayY) * Math.min(1, dt * 8);

  const wantBoost = (keys['ShiftLeft'] || keys['ShiftRight'] || keys['TouchBoost']) && player.boost > 5;
  player.boosting = wantBoost;
  audio.setBoost(wantBoost);

  const cruiseMult = (mode === 'FREE_FLIGHT') ? 1.55 : 1.0;
  let targetSpeed = 54;
  if (keys['KeyW'] || keys['KeyQ']) targetSpeed = 105 * (mode === 'FREE_FLIGHT' ? 1.25 : 1);
  if (keys['KeyS']) targetSpeed = -28;
  if (wantBoost) {
    targetSpeed = player.boostSpeed * cruiseMult;
    player.boost = Math.max(0, player.boost - (mode === 'FREE_FLIGHT' ? 18 : 30) * dt);
    player.shake = Math.max(player.shake, 1.0);
  } else {
    player.boost = Math.min(player.maxBoost, player.boost + 16 * dt);
  }

  player.speed += (targetSpeed - player.speed) * Math.min(1, dt * 5);

  const targetRoll = -Math.max(-0.18, Math.min(0.18, turnYaw * 6));
  player.roll += (targetRoll - player.roll) * Math.min(1, dt * 7);

  const basis = getCameraBasis();
  player.vx = basis.forward.x * player.speed;
  player.vy = basis.forward.y * player.speed;
  player.vz = basis.forward.z * player.speed;

  player.x += player.vx * dt;
  player.y += player.vy * dt;
  player.z += player.vz * dt;

  nearbyPlanet = null;
  pushOutOfPlanets(player, 22);
  for (const pl of planets) {
    const dist = Math.hypot(player.x - pl.x, player.y - pl.y, player.z - pl.z);
    if (dist < pl.dockDist) nearbyPlanet = pl;
  }

  if (nearbyPlanet) {
    const pName = loc(nearbyPlanet.name);
    if (mode === 'WAVE') {
      btnDockPrompt.textContent = t('dockLocked', { name: pName });
      btnDockPrompt.classList.add('combat-locked');
    } else {
      btnDockPrompt.textContent = t('dockReady', { name: pName });
      btnDockPrompt.classList.remove('combat-locked');
    }
    btnDockPrompt.classList.remove('hidden');
  } else {
    btnDockPrompt.classList.add('hidden');
    btnDockPrompt.classList.remove('combat-locked');
  }

  player.fireCd = Math.max(0, player.fireCd - dt);
  player.missileCd = Math.max(0, player.missileCd - dt);
  player.shake = Math.max(0, player.shake - 12 * dt);
  player.recoil = Math.max(0, player.recoil - 18 * dt);
  hitmarkerTimer = Math.max(0, hitmarkerTimer - dt);
  muzzleFlash = Math.max(0, muzzleFlash - dt);
  damageFlash = Math.max(0, damageFlash - dt);
  waveBannerTimer = Math.max(0, waveBannerTimer - dt);
  incomingMissileTimer = Math.max(0, incomingMissileTimer - dt);

  player.energy = Math.min(player.maxEnergy, player.energy + (player.overheated ? player.coolRate * 0.8 : player.coolRate) * dt);
  if (player.overheated && player.energy >= 35) player.overheated = false;

  if (player.shieldDelay > 0) player.shieldDelay -= dt;
  else if (player.shield < player.maxShield) player.shield = Math.min(player.maxShield, player.shield + player.shieldRegen * dt);

  lockedTarget = null;
  let bestLockDist = 72;
  for (const e of enemies) {
    const c = worldToCam(e.x, e.y, e.z, basis);
    if (c.z > 15 && c.z < 1050) {
      const p = projectCam(c);
      if (p) {
        const d = Math.hypot(p.x - CX, p.y - CY);
        if (d < bestLockDist) { bestLockDist = d; lockedTarget = e; }
      }
    }
  }

  if (mouse.left || keys['Space'] || keys['TouchFire']) firePlayerLaser(basis);
  if (mouse.right || keys['KeyF'] || keys['TouchMissile']) {
    firePlayerMissile(basis);
    keys['TouchMissile'] = false;
  }

  for (let i = asteroids.length - 1; i >= 0; i--) {
    const a = asteroids[i];
    a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt;
    a.rx += a.drx * dt; a.ry += a.dry * dt; a.rz += a.drz * dt;
    pushOutOfPlanets(a, a.radius + 10);

    const dist = Math.hypot(a.x - player.x, a.y - player.y, a.z - player.z);
    if (dist > 820) {
      const ang = Math.random() * Math.PI * 2, el = (Math.random() - 0.5) * 1.0, nd = 540 + Math.random() * 200;
      a.x = player.x + Math.sin(ang) * Math.cos(el) * nd;
      a.y = player.y + Math.sin(el) * nd;
      a.z = player.z + Math.cos(ang) * Math.cos(el) * nd;
    } else if (dist < a.radius + 10) {
      damagePlayer(18);
      spawnExplosion(a.x, a.y, a.z, 14, '#ffb86c', '#999999');
      audio.playExplosion(false);
      asteroids.splice(i, 1);
      spawnAsteroids(1);
    }
  }

  for (let i = allies.length - 1; i >= 0; i--) {
    const al = allies[i];
    al.fireCd = Math.max(0, al.fireCd - dt);
    al.missileCd = Math.max(0, al.missileCd - dt);

    if (al.healer) {
      al.healCd -= dt;
      if (al.healCd <= 0) {
        al.healCd = 4.0;
        const dPl = Math.hypot(player.x - al.x, player.y - al.y, player.z - al.z);
        if (dPl < 380 && (player.shield < player.maxShield || player.hull < player.maxHull)) {
          player.shield = Math.min(player.maxShield, player.shield + 22);
          player.hull = Math.min(player.maxHull, player.hull + 8);
          addFloatingText(t('aegisHeal'), '#4dff88');
        }
        allies.forEach(other => {
          if (other.hp < other.maxHp) other.hp = Math.min(other.maxHp, other.hp + 25);
        });
      }
    }

    let target = null;
    if (enemies.length > 0) {
      if (fleetTactic === 'DEFEND' && lockedTarget && enemies.includes(lockedTarget)) {
        target = lockedTarget;
      } else {
        let bestD = Infinity;
        for (const e of enemies) {
          const d = Math.hypot(e.x - al.x, e.y - al.y, e.z - al.z);
          if (d < bestD) { bestD = d; target = e; }
        }
      }
    }

    if (target && (fleetTactic === 'ATTACK' || Math.hypot(player.x - al.x, player.y - al.y, player.z - al.z) < 420)) {
      const dx = target.x - al.x, dy = target.y - al.y, dz = target.z - al.z;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const nx = dx / dist, ny = dy / dist, nz = dz / dist;
      al.yaw = Math.atan2(nx, nz);
      al.pitch = Math.asin(Math.max(-0.99, Math.min(0.99, ny)));

      const moveF = dist > 130 ? 1 : (dist < 80 ? -0.4 : 0.25);
      const rx = Math.cos(al.yaw), rz = -Math.sin(al.yaw);
      const side = (i % 2 === 0 ? 1 : -1) * 0.55;

      al.vx = (nx * moveF + rx * side) * al.speed;
      al.vy = (ny * moveF + Math.sin(gameTime * 2 + i) * 0.25) * al.speed;
      al.vz = (nz * moveF + rz * side) * al.speed;
      al.x += al.vx * dt;
      al.y += al.vy * dt;
      al.z += al.vz * dt;

      if (al.fireCd <= 0 && dist < 440) {
        al.fireCd = al.fireRate;
        if (Math.hypot(player.x - al.x, player.y - al.y, player.z - al.z) < 280) {
          audio.playLaser(1, true);
        }
        projectiles.push({
          owner: 'ally', kind: 'laser',
          x: al.x, y: al.y, z: al.z,
          vx: nx * 460, vy: ny * 460, vz: nz * 460,
          damage: al.damage, color: '#4dffb8', life: 1.3
        });
      }

      if (al.hasMissiles && al.missileCd <= 0 && dist < 480) {
        al.missileCd = 5.0;
        projectiles.push({
          owner: 'ally', kind: 'missile',
          x: al.x, y: al.y, z: al.z,
          vx: nx * 310, vy: ny * 310, vz: nz * 310,
          speed: 380, splash: 38,
          target, damage: 115, color: '#38f3ff', life: 3.8
        });
      }
    } else {
      const side = (i % 2 === 0 ? -1 : 1) * (Math.floor(i / 2) + 1);
      const back = -38 - Math.floor(i / 2) * 26;
      const elev = (i % 3 - 1) * 14;
      const tx = player.x + basis.right.x * (side * 38) + basis.forward.x * back + basis.up.x * elev;
      const ty = player.y + basis.right.y * (side * 38) + basis.forward.y * back + basis.up.y * elev;
      const tz = player.z + basis.right.z * (side * 38) + basis.forward.z * back + basis.up.z * elev;

      const dx = tx - al.x, dy = ty - al.y, dz = tz - al.z;
      const dist = Math.hypot(dx, dy, dz) || 1;
      const spd = Math.min(dist * 3.2, Math.max(al.speed * 1.5, Math.abs(player.speed) * 1.25));
      al.vx = (dx / dist) * spd;
      al.vy = (dy / dist) * spd;
      al.vz = (dz / dist) * spd;
      al.x += al.vx * dt;
      al.y += al.vy * dt;
      al.z += al.vz * dt;
      al.yaw = player.yaw;
      al.pitch = player.pitch;
    }

    pushOutOfPlanets(al, al.radius + 14);
  }

  const sysDmgMult = 0.72 + getCurrentSystem().hpMult * 0.45;
  const waveDmgMult = 1 + (wave - 1) * 0.08;
  const enemyDmgScale = sysDmgMult * waveDmgMult;

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];

    if (e.maxShield > 0) {
      if (e.shieldDelay > 0) e.shieldDelay -= dt;
      else if (e.shield < e.maxShield) {
        e.shield = Math.min(e.maxShield, e.shield + (e.type === 'boss' ? 28 : 11) * dt);
      }
    }

    let tgt = player;
    let minDist = Math.hypot(player.x - e.x, player.y - e.y, player.z - e.z);
    for (const al of allies) {
      const d = Math.hypot(al.x - e.x, al.y - e.y, al.z - e.z) * (al.id === 'thunder' ? 0.65 : 1.05);
      if (d < minDist) { minDist = d; tgt = al; }
    }

    const dx = tgt.x - e.x, dy = tgt.y - e.y, dz = tgt.z - e.z;
    const dist = Math.hypot(dx, dy, dz) || 1;
    const nx = dx / dist, ny = dy / dist, nz = dz / dist;

    e.yaw = Math.atan2(nx, nz);
    e.pitch = Math.asin(Math.max(-0.99, Math.min(0.99, ny)));

    e.strafeTimer -= dt;
    if (e.strafeTimer <= 0) {
      e.strafeTimer = e.type === 'scout' ? (1.4 + Math.random() * 1.4) : (2.2 + Math.random() * 2.4);
      e.strafeDir = Math.random() < 0.5 ? -e.strafeDir : e.strafeDir;
    }

    if (e.evadeTimer > 0) e.evadeTimer -= dt;
    const targetedBoost = (e === lockedTarget && (e.type === 'scout' || e.type === 'interceptor')) ? 1.38 : 1.0;
    const evadeBoost = e.evadeTimer > 0 ? 1.65 : 1.0;

    const desiredDist = e.type === 'boss' ? 255 : (e.type === 'assault' ? 195 : 135);
    const moveForward = dist > desiredDist ? 1.05 : (dist < desiredDist - 55 ? -0.55 : 0.18);
    const rightX = Math.cos(e.yaw), rightZ = -Math.sin(e.yaw);
    const strafePower = (e.type === 'scout' ? 0.95 : (e.type === 'interceptor' ? 0.85 : 0.65)) * targetedBoost * evadeBoost;

    e.vx = (nx * moveForward + rightX * e.strafeDir * strafePower) * e.speed;
    e.vy = (ny * moveForward + Math.sin(gameTime * (e.type === 'scout' ? 2.6 : 1.7) + e.phase) * 0.45 * evadeBoost) * e.speed;
    e.vz = (nz * moveForward + rightZ * e.strafeDir * strafePower) * e.speed;
    e.x += e.vx * dt;
    e.y += e.vy * dt;
    e.z += e.vz * dt;

    const targetBank = -e.strafeDir * (e.evadeTimer > 0 ? 0.72 : 0.36);
    e.roll += (targetBank - e.roll) * Math.min(1, dt * 6);
    pushOutOfPlanets(e, e.radius + 16);

    e.missileCd = Math.max(0, e.missileCd - dt);
    if (e.burstLeft > 0) {
      e.burstCd -= dt;
      if (e.burstCd <= 0 && dist < 680) {
        e.burstLeft--;
        e.burstCd = 0.14;
        const aim = computeLeadDir(e.x, e.y, e.z, tgt, e.projSpeed, e.leadFactor);
        const jitter = 0.03;
        const dir = normalize3({
          x: aim.x + (Math.random() - 0.5) * jitter,
          y: aim.y + (Math.random() - 0.5) * jitter,
          z: aim.z + (Math.random() - 0.5) * jitter
        });
        const dmg = (e.type === 'boss' ? 18 : 11) * enemyDmgScale;
        fireEnemyPlasma(e, dir, dmg, e.projSpeed, e.type === 'boss' ? '#ff3bff' : '#ff6b3b');
      }
    }

    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && dist < 660) {
      const aim = computeLeadDir(e.x, e.y, e.z, tgt, e.projSpeed, e.leadFactor);
      if (e.type === 'scout') {
        e.fireTimer = 1.45 + Math.random() * 0.4;
        fireEnemyPlasma(e, aim, 11 * enemyDmgScale, e.projSpeed, '#ff4757');
        e.burstLeft = 1;
        e.burstCd = 0.15;
      } else if (e.type === 'interceptor') {
        e.fireTimer = 1.25 + Math.random() * 0.3;
        [-0.04, 0.04].forEach(spread => {
          const dir = normalize3({ x: aim.x + rightX * spread, y: aim.y, z: aim.z + rightZ * spread });
          fireEnemyPlasma(e, dir, 12 * enemyDmgScale, e.projSpeed, '#ff8f3b');
        });
      } else if (e.type === 'assault') {
        e.fireTimer = 1.3;
        [-0.07, 0.07].forEach(spread => {
          const dir = normalize3({ x: aim.x + rightX * spread, y: aim.y, z: aim.z + rightZ * spread });
          fireEnemyPlasma(e, dir, 16 * enemyDmgScale, e.projSpeed, '#ff3b7a');
        });
        if (e.missileCd <= 0 && dist < 560) {
          e.missileCd = 6.5;
          fireEnemyMissile(e, tgt, 26 * enemyDmgScale);
        }
      } else if (e.type === 'boss') {
        e.patternIdx = (e.patternIdx + 1) % 3;
        if (e.patternIdx === 0) {
          e.fireTimer = 1.15;
          for (let s = 0; s < 5; s++) {
            const spread = (s - 2) * 0.075;
            const dir = normalize3({ x: aim.x + rightX * spread, y: aim.y, z: aim.z + rightZ * spread });
            fireEnemyPlasma(e, dir, 18 * enemyDmgScale, e.projSpeed, '#ff3bff');
          }
        } else if (e.patternIdx === 1) {
          e.fireTimer = 1.35;
          e.burstLeft = 3;
          e.burstCd = 0.16;
          fireEnemyPlasma(e, aim, 20 * enemyDmgScale, e.projSpeed + 30, '#ff85ff');
        } else {
          e.fireTimer = 1.5;
          if (e.missileCd <= 0) {
            e.missileCd = 5.5;
            fireEnemyMissile(e, tgt, 30 * enemyDmgScale);
            if (allies.length > 0 && Math.random() < 0.5) {
              fireEnemyMissile(e, allies[0], 30 * enemyDmgScale);
            } else {
              fireEnemyMissile(e, tgt, 26 * enemyDmgScale);
            }
          } else {
            for (let s = 0; s < 3; s++) {
              const spread = (s - 1) * 0.09;
              const dir = normalize3({ x: aim.x + rightX * spread, y: aim.y, z: aim.z + rightZ * spread });
              fireEnemyPlasma(e, dir, 19 * enemyDmgScale, e.projSpeed, '#ff3bff');
            }
          }
        }
      }
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    if (p.life <= 0) { projectiles.splice(i, 1); continue; }

    if (p.owner === 'player' && p.kind === 'laser') {
      if (!p.target || !enemies.includes(p.target)) {
        let best = null, bestD = 900;
        for (const e of enemies) {
          const d = Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z);
          if (d < bestD) { bestD = d; best = e; }
        }
        p.target = best;
      }
      if (p.target && enemies.includes(p.target)) {
        const speed = p.speed || 550;
        const td = normalize3({ x: p.target.x - p.x, y: p.target.y - p.y, z: p.target.z - p.z });
        p.vx += (td.x * speed - p.vx) * Math.min(1, dt * 12);
        p.vy += (td.y * speed - p.vy) * Math.min(1, dt * 12);
        p.vz += (td.z * speed - p.vz) * Math.min(1, dt * 12);
        const curSpd = Math.hypot(p.vx, p.vy, p.vz) || 1;
        if (curSpd > 1) {
          p.vx = (p.vx / curSpd) * speed;
          p.vy = (p.vy / curSpd) * speed;
          p.vz = (p.vz / curSpd) * speed;
        }
      }
    }

    if (p.kind === 'missile') {
      if (p.owner === 'player' || p.owner === 'ally') {
        if (!p.target || !enemies.includes(p.target)) {
          let best = null, bestD = 900;
          for (const e of enemies) {
            const d = Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z);
            if (d < bestD) { bestD = d; best = e; }
          }
          p.target = best;
        }
      }
      if (p.target && (p.target === player || enemies.includes(p.target) || allies.includes(p.target))) {
        const speed = p.speed || 480;
        const turnRate = p.owner === 'enemy' ? 3.8 : 9.5;
        const td = normalize3({ x: p.target.x - p.x, y: p.target.y - p.y, z: p.target.z - p.z });
        p.vx += (td.x * speed - p.vx) * Math.min(1, dt * turnRate);
        p.vy += (td.y * speed - p.vy) * Math.min(1, dt * turnRate);
        p.vz += (td.z * speed - p.vz) * Math.min(1, dt * turnRate);
        const curSpd = Math.hypot(p.vx, p.vy, p.vz) || 1;
        if (curSpd > 1) {
          p.vx = (p.vx / curSpd) * speed;
          p.vy = (p.vy / curSpd) * speed;
          p.vz = (p.vz / curSpd) * speed;
        }
      }
      if (Math.random() < 0.85) {
        particles.push({
          x: p.x, y: p.y, z: p.z,
          vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 14, vz: (Math.random() - 0.5) * 14,
          life: 0.28, maxLife: 0.28, size: p.owner === 'enemy' ? 2.8 : 3.2, color: p.color
        });
      }
    }

    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    let hit = false;

    for (const pl of planets) {
      if (Math.hypot(p.x - pl.x, p.y - pl.y, p.z - pl.z) < pl.radius + 3) {
        spawnExplosion(p.x, p.y, p.z, p.kind === 'missile' ? 16 : 4, p.color, '#ffffff');
        if (p.kind === 'missile') audio.playExplosion(false);
        hit = true;
        break;
      }
    }

    if (!hit && (p.owner === 'player' || p.owner === 'ally')) {
      if (p.owner === 'player') {
        for (let m = projectiles.length - 1; m >= 0; m--) {
          const ep = projectiles[m];
          if (ep.owner === 'enemy' && ep.kind === 'missile') {
            if (Math.hypot(p.x - ep.x, p.y - ep.y, p.z - ep.z) < (p.kind === 'missile' ? 22 : 12)) {
              spawnExplosion(ep.x, ep.y, ep.z, 12, '#ffbe3b', '#ff3b5c');
              audio.playExplosion(false);
              addScore(40);
              addFloatingText(t('missileIntercepted'), '#38f3ff');
              projectiles.splice(m, 1);
              if (m < i) i--;
              hit = true;
              break;
            }
          }
        }
      }

      if (!hit) {
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          const d = Math.hypot(p.x - e.x, p.y - e.y, p.z - e.z);
          if (d < e.radius + (p.kind === 'missile' ? 18 : 6)) {
            hit = true;
            if (p.owner === 'player') hitmarkerTimer = 0.16;

            if (p.kind === 'missile') {
              const splash = p.splash || 55;
              spawnExplosion(p.x, p.y, p.z, 26, '#ffbe3b', '#ff5522');
              audio.playExplosion(false);
              if (damageEnemy(e, p.damage, 1.5)) destroyEnemyAt(j);
              for (let k = enemies.length - 1; k >= 0; k--) {
                const other = enemies[k];
                if (other === e) continue;
                const od = Math.hypot(other.x - p.x, other.y - p.y, other.z - p.z);
                if (od < splash + other.radius) {
                  const falloff = 0.65 * (1 - od / (splash + other.radius + 10));
                  if (damageEnemy(other, Math.round(p.damage * Math.max(0.28, falloff)), 1.35)) {
                    destroyEnemyAt(k);
                  }
                }
              }
            } else {
              spawnExplosion(p.x, p.y, p.z, 5, p.color, '#ffffff');
              if (damageEnemy(e, p.damage, 1.0)) destroyEnemyAt(j);
            }
            break;
          }
        }
      }

      if (!hit && p.owner === 'player') {
        for (let j = asteroids.length - 1; j >= 0; j--) {
          const a = asteroids[j];
          if (Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z) < a.radius + (p.kind === 'missile' ? 12 : 5)) {
            a.hp -= p.damage;
            hit = true;
            hitmarkerTimer = 0.12;
            spawnExplosion(p.x, p.y, p.z, p.kind === 'missile' ? 14 : 5, '#cccccc', '#ffbe3b');
            if (a.hp <= 0) {
              spawnExplosion(a.x, a.y, a.z, 15, '#aaaaaa', '#ff9944');
              audio.playExplosion(false);
              addScore(50);
              if (Math.random() < 0.45) spawnCoins(a.x, a.y, a.z, 1, Math.round(18 * getCurrentSystem().crMult));
              asteroids.splice(j, 1);
              spawnAsteroids(1);
            }
            break;
          }
        }
      }
    } else if (!hit) {
      if (Math.hypot(p.x - player.x, p.y - player.y, p.z - player.z) < (p.kind === 'missile' ? 18 : 14)) {
        damagePlayer(p.damage);
        if (p.kind === 'missile') spawnExplosion(p.x, p.y, p.z, 16, '#ff3b5c', '#ffbe3b');
        hit = true;
      } else {
        for (let j = allies.length - 1; j >= 0; j--) {
          const al = allies[j];
          if (Math.hypot(p.x - al.x, p.y - al.y, p.z - al.z) < al.radius + (p.kind === 'missile' ? 10 : 5)) {
            al.hp -= p.damage;
            hit = true;
            spawnExplosion(p.x, p.y, p.z, p.kind === 'missile' ? 12 : 4, '#4dff88', '#ff3b5c');
            if (al.hp <= 0) {
              spawnExplosion(al.x, al.y, al.z, 20, '#38f3ff', '#ffbe3b');
              audio.playExplosion(false);
              addFloatingText(t('allyDestroyed', { name: getAllyName(al.id).toUpperCase() }), '#ff3b5c');
              allies.splice(j, 1);
            }
            break;
          }
        }
      }
    }
    if (hit) projectiles.splice(i, 1);
  }

  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i];
    c.ry += dt * 3.5;
    c.life -= dt;
    c.vx *= Math.pow(0.25, dt); c.vy *= Math.pow(0.25, dt); c.vz *= Math.pow(0.25, dt);

    const dx = player.x - c.x, dy = player.y - c.y, dz = player.z - c.z;
    const dist = Math.hypot(dx, dy, dz) || 1;
    if (dist < player.magnetRadius) {
      const pull = Math.max(290 + upgrades.magnet * 55, Math.abs(player.speed) * 1.35 + 120);
      c.x += (dx / dist) * pull * dt;
      c.y += (dy / dist) * pull * dt;
      c.z += (dz / dist) * pull * dt;
    } else {
      c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
    }

    if (dist < 24) {
      const val = Math.round(c.value * player.crBonusMult);
      credits += val;
      totalCreditsEarned += val;
      audio.playCoin();
      addFloatingText(`+${val} CR`, '#ffd740');
      coins.splice(i, 1);
    } else if (c.life <= 0) {
      coins.splice(i, 1);
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.life -= dt;
    if (pt.life <= 0) { particles.splice(i, 1); continue; }
    pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.z += pt.vz * dt;
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const ft = floatingTexts[i];
    ft.life -= dt;
    ft.y -= 16 * dt;
    if (ft.life <= 0) floatingTexts.splice(i, 1);
  }

  if (mode === 'WAVE' && enemies.length === 0) {
    mode = 'FREE_FLIGHT';
    wavesCleared++;
    audio.playWaveClear();
    saveGame(true);
    waveBannerTimer = 5.5;
    waveBannerText = t('bannerClearTitle', { n: wave });
    waveBannerSub = t('bannerClearSub');
    if (typeof callModHook === 'function') callModHook('on_wave_clear', wave, currentSystemIdx);
  }
}
