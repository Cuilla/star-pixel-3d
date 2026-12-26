'use strict';

function render() {
  const sys = getCurrentSystem();
  const basis = getCameraBasis();

  ctx.fillStyle = sys.bgCol;
  ctx.fillRect(0, 0, W, H);

  const shakeX = player.shake > 0 ? (Math.random() - 0.5) * player.shake * 2 : 0;
  const shakeY = player.shake > 0 ? (Math.random() - 0.5) * player.shake * 2 : 0;

  ctx.save();
  ctx.translate(Math.round(shakeX), Math.round(shakeY));

  renderBackground(sys, basis);

  const box = 1600, half = box / 2;
  const isWarp = (gameState === 'HYPERJUMP');
  for (const s of stars) {
    const rx = ((s.x - player.x + half) % box + box) % box - half;
    const ry = ((s.y - player.y + half) % box + box) % box - half;
    const rz = ((s.z - player.z + half) % box + box) % box - half;
    const c = {
      x: rx * basis.right.x + ry * basis.right.y + rz * basis.right.z,
      y: rx * basis.up.x + ry * basis.up.y + rz * basis.up.z,
      z: rx * basis.forward.x + ry * basis.forward.y + rz * basis.forward.z
    };
    if (c.z <= 4) continue;
    const p = projectCam(c);
    if (!p || p.x < -12 || p.x > W + 12 || p.y < -12 || p.y > H + 12) continue;

    if (player.boosting || isWarp) {
      const streak = isWarp ? (80 + jumpAnim.timer * 140) : 36;
      const p2 = projectCam({ x: c.x, y: c.y, z: c.z + streak });
      if (p2) {
        ctx.strokeStyle = isWarp ? (Math.random() < 0.5 ? '#c85cff' : '#38f3ff') : '#9cf5ff';
        ctx.lineWidth = isWarp ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(p.x), Math.round(p.y));
        ctx.lineTo(Math.round(p2.x), Math.round(p2.y));
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), s.size, s.size);
    }
  }

  if (!isWarp) {
    const queue = [];

    for (const pl of planets) {
      const c = worldToCam(pl.x, pl.y, pl.z, basis);
      if (c.z > -pl.radius && c.z < 5000) pushMeshToQueue(queue, pl.mesh, pl, { x: 0.15, y: pl.ry, z: 0.1 }, basis);
    }
    for (const a of asteroids) {
      const c = worldToCam(a.x, a.y, a.z, basis);
      if (c.z > -a.radius && c.z < 820) pushMeshToQueue(queue, a.mesh, a, { x: a.rx, y: a.ry, z: a.rz }, basis);
    }
    for (const al of allies) {
      const c = worldToCam(al.x, al.y, al.z, basis);
      if (c.z > -al.radius && c.z < 950) pushMeshToQueue(queue, al.mesh, al, { x: -al.pitch, y: al.yaw, z: 0 }, basis);
    }
    for (const e of enemies) {
      const c = worldToCam(e.x, e.y, e.z, basis);
      if (c.z > -e.radius && c.z < 980) pushMeshToQueue(queue, e.mesh, e, { x: -e.pitch, y: e.yaw, z: e.roll }, basis);
    }
    for (const cn of coins) {
      const c = worldToCam(cn.x, cn.y, cn.z, basis);
      if (c.z > 3 && c.z < 750) pushMeshToQueue(queue, MESH_COIN, cn, { x: 0.25, y: cn.ry, z: 0 }, basis);
    }

    for (const pr of projectiles) {
      const c1 = worldToCam(pr.x, pr.y, pr.z, basis);
      if (c1.z <= NEAR_Z) continue;
      const p1 = projectCam(c1);
      if (!p1) continue;
      if (pr.kind === 'laser') {
        const c2 = worldToCam(pr.x - pr.vx * 0.045, pr.y - pr.vy * 0.045, pr.z - pr.vz * 0.045, basis);
        if (c2.z > NEAR_Z) {
          const p2 = projectCam(c2);
          if (p2) {
            queue.push({
              type: 'line',
              z: (c1.z + c2.z) * 0.5,
              x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
              color: pr.color,
              width: Math.max(1, Math.min(3, 120 / c1.z))
            });
          }
        }
      } else if (pr.kind === 'missile') {
        queue.push({
          type: 'missile',
          z: c1.z,
          x: p1.x,
          y: p1.y,
          r: Math.max(2, Math.min(7, 300 / c1.z)),
          color: pr.color,
          isEnemy: pr.owner === 'enemy'
        });
      } else {
        queue.push({ type: 'dot', z: c1.z, x: p1.x, y: p1.y, r: Math.max(1.5, Math.min(6, 250 / c1.z)), color: pr.color });
      }
    }

    for (const pt of particles) {
      const c = worldToCam(pt.x, pt.y, pt.z, basis);
      if (c.z <= NEAR_Z) continue;
      const p = projectCam(c);
      if (!p) continue;
      const r = Math.max(1, (pt.size * FOV) / c.z * (pt.life / pt.maxLife));
      queue.push({ type: 'dot', z: c.z, x: p.x, y: p.y, r, color: pt.color });
    }

    queue.sort((a, b) => b.z - a.z);

    for (const item of queue) {
      if (item.type === 'poly') {
        ctx.fillStyle = item.color;
        ctx.beginPath();
        ctx.moveTo(item.pts[0].x, item.pts[0].y);
        for (let k = 1; k < item.pts.length; k++) ctx.lineTo(item.pts[k].x, item.pts[k].y);
        ctx.closePath();
        ctx.fill();
      } else if (item.type === 'line') {
        ctx.strokeStyle = item.color;
        ctx.lineWidth = item.width;
        ctx.beginPath();
        ctx.moveTo(item.x1, item.y1);
        ctx.lineTo(item.x2, item.y2);
        ctx.stroke();
      } else if (item.type === 'missile') {
        const s = Math.max(2, Math.round(item.r));
        const mx = Math.round(item.x), my = Math.round(item.y);
        ctx.fillStyle = item.isEnemy ? '#ff3b5c' : '#ffbe3b';
        ctx.beginPath();
        ctx.moveTo(mx, my - s);
        ctx.lineTo(mx + s, my);
        ctx.lineTo(mx, my + s);
        ctx.lineTo(mx - s, my);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(mx - 1, my - 1, 2, 2);
      } else if (item.type === 'dot') {
        ctx.fillStyle = item.color;
        const s = Math.max(1, Math.round(item.r));
        ctx.fillRect(Math.round(item.x - s / 2), Math.round(item.y - s / 2), s, s);
      }
    }

    if (gameState === 'PLAYING') renderWorldMarkers(basis);
  }

  ctx.restore();

  if (isWarp) {
    const flash = Math.max(0, 1 - Math.abs(jumpAnim.timer - 1.85) * 2.2);
    if (flash > 0) {
      ctx.fillStyle = `rgba(220, 240, 255, ${flash})`;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#38f3ff';
    ctx.fillText(t('warpText'), CX, CY - 10);
    ctx.textAlign = 'left';
    return;
  }

  if (muzzleFlash > 0) {
    ctx.fillStyle = 'rgba(56, 243, 255, 0.08)';
    ctx.fillRect(0, 0, W, H);
  }
  if (damageFlash > 0) {
    ctx.fillStyle = `rgba(255, 30, 60, ${damageFlash * 0.55})`;
    ctx.fillRect(0, 0, W, H);
  }

  if (gameState === 'PLAYING' || gameState === 'PAUSED') {
    renderCockpitAndHUD(basis);
  }
}

function getEdgePoint(c) {
  const ang = Math.atan2(-c.y, c.x);
  return {
    x: Math.round(Math.max(16, Math.min(W - 16, CX + Math.cos(ang) * (W * 0.44)))),
    y: Math.round(Math.max(24, Math.min(H - 54, CY + Math.sin(ang) * (H * 0.36)))),
    ang
  };
}

function renderWorldMarkers(basis) {
  for (const pl of planets) {
    const dist = Math.round(Math.hypot(pl.x - player.x, pl.y - player.y, pl.z - player.z));
    const c = worldToCam(pl.x, pl.y, pl.z, basis);
    let sx, sy, onScreen = false;
    if (c.z > 5) {
      const p = projectCam(c);
      if (p && p.x > 14 && p.x < W - 14 && p.y > 14 && p.y < H - 50) {
        sx = Math.round(p.x); sy = Math.round(p.y); onScreen = true;
      }
    }
    const pName = loc(pl.name);
    if (onScreen) {
      const rRing = Math.max(9, Math.min(44, (pl.radius * 1.15 * FOV) / c.z));
      ctx.strokeStyle = dist < pl.dockDist ? '#4dff88' : pl.hudColor;
      ctx.lineWidth = dist < pl.dockDist ? 2 : 1;
      ctx.beginPath(); ctx.arc(sx, sy, Math.round(rRing), 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = pl.hudColor;
      ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
      ctx.fillText(`${pName} (${dist}${t('distUnit')})`, sx, sy - Math.round(rRing) - 4);
    } else {
      const edge = getEdgePoint(c);
      ctx.fillStyle = pl.hudColor;
      ctx.fillRect(edge.x - 2, edge.y - 2, 4, 4);
      ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center';
      const shortName = pName.split(/[-\s]/)[0];
      ctx.fillText(`${shortName} ${dist}${t('distUnit')}`, edge.x, edge.y + 8);
    }
  }

  for (const al of allies) {
    const c = worldToCam(al.x, al.y, al.z, basis);
    if (c.z <= 8) continue;
    const p = projectCam(c);
    if (!p || p.x < 8 || p.x > W - 8 || p.y < 8 || p.y > H - 48) continue;
    const x = Math.round(p.x), y = Math.round(p.y);
    ctx.strokeStyle = '#4dff88';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y - 5); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 5); ctx.lineTo(x - 5, y);
    ctx.closePath(); ctx.stroke();
  }

  for (const e of enemies) {
    const c = worldToCam(e.x, e.y, e.z, basis);
    let onScreen = false;
    let p = null;
    if (c.z > 10) {
      p = projectCam(c);
      if (p && p.x >= 8 && p.x <= W - 8 && p.y >= 8 && p.y <= H - 48) onScreen = true;
    }

    if (!onScreen) {
      const edge = getEdgePoint(c);
      ctx.fillStyle = e.type === 'boss' ? '#ff4dff' : '#ff3b5c';
      ctx.beginPath();
      ctx.moveTo(edge.x + Math.cos(edge.ang) * 4, edge.y + Math.sin(edge.ang) * 4);
      ctx.lineTo(edge.x + Math.cos(edge.ang + 2.4) * 3, edge.y + Math.sin(edge.ang + 2.4) * 3);
      ctx.lineTo(edge.x + Math.cos(edge.ang - 2.4) * 3, edge.y + Math.sin(edge.ang - 2.4) * 3);
      ctx.closePath();
      ctx.fill();
      continue;
    }

    const isLocked = (e === lockedTarget);
    const r = Math.round(Math.max(6, Math.min(26, (e.radius * 1.55 * FOV) / c.z)));
    const x = Math.round(p.x), y = Math.round(p.y);

    ctx.strokeStyle = isLocked ? '#ffbe3b' : (e.type === 'boss' ? '#ff4dff' : 'rgba(255, 70, 90, 0.85)');
    ctx.lineWidth = 1;
    const len = Math.max(3, Math.round(r * 0.4));
    ctx.beginPath();
    ctx.moveTo(x - r, y - r + len); ctx.lineTo(x - r, y - r); ctx.lineTo(x - r + len, y - r);
    ctx.moveTo(x + r - len, y - r); ctx.lineTo(x + r, y - r); ctx.lineTo(x + r, y - r + len);
    ctx.moveTo(x - r, y + r - len); ctx.lineTo(x - r, y + r); ctx.lineTo(x - r + len, y + r);
    ctx.moveTo(x + r - len, y + r); ctx.lineTo(x + r, y + r); ctx.lineTo(x + r, y + r - len);
    ctx.stroke();

    const bw = Math.max(14, r * 1.6);
    ctx.fillStyle = '#200a10';
    ctx.fillRect(Math.round(x - bw / 2), y - r - 4, Math.round(bw), 2);
    ctx.fillStyle = e.type === 'boss' ? '#ff4dff' : '#ff3b5c';
    ctx.fillRect(Math.round(x - bw / 2), y - r - 4, Math.round(bw * Math.max(0, e.hp / e.maxHp)), 2);

    if (e.maxShield > 0 && e.shield > 0) {
      ctx.fillStyle = '#082230';
      ctx.fillRect(Math.round(x - bw / 2), y - r - 7, Math.round(bw), 2);
      ctx.fillStyle = '#38f3ff';
      ctx.fillRect(Math.round(x - bw / 2), y - r - 7, Math.round(bw * Math.max(0, e.shield / e.maxShield)), 2);
    }

    if (isLocked) {
      ctx.fillStyle = '#ffbe3b';
      ctx.font = 'bold 7px monospace'; ctx.textAlign = 'center';
      const shTxt = e.maxShield > 0 ? t('hudLockShield', { sh: Math.ceil(e.shield) }) : '';
      ctx.fillText(`${getEnemyLabel(e.type)} ${Math.ceil(e.hp)}/${e.maxHp}${shTxt}`, x, y + r + 8);
    }
  }

  for (const pr of projectiles) {
    if (pr.owner !== 'enemy' || pr.kind !== 'missile') continue;
    const c = worldToCam(pr.x, pr.y, pr.z, basis);
    let p = null, onScreen = false;
    if (c.z > 8) {
      p = projectCam(c);
      if (p && p.x >= 8 && p.x <= W - 8 && p.y >= 8 && p.y <= H - 48) onScreen = true;
    }
    if (onScreen && Math.floor(gameTime * 16) % 2 === 0) {
      ctx.strokeStyle = '#ff3b5c';
      ctx.strokeRect(Math.round(p.x) - 5, Math.round(p.y) - 5, 10, 10);
    } else if (!onScreen) {
      const edge = getEdgePoint(c);
      ctx.fillStyle = Math.floor(gameTime * 14) % 2 === 0 ? '#ff3b5c' : '#ffbe3b';
      ctx.fillRect(edge.x - 2, edge.y - 2, 4, 4);
    }
  }

  for (const cn of coins) {
    const dist = Math.hypot(cn.x - player.x, cn.y - player.y, cn.z - player.z);
    if (dist > 450) continue;
    const c = worldToCam(cn.x, cn.y, cn.z, basis);
    let onScreen = false;
    let p = null;
    if (c.z > 8 && c.z <= 400) {
      p = projectCam(c);
      if (p && p.x >= 8 && p.x <= W - 8 && p.y >= 8 && p.y <= H - 48) onScreen = true;
    }
    if (onScreen) {
      ctx.strokeStyle = 'rgba(255, 215, 64, 0.75)';
      ctx.strokeRect(Math.round(p.x) - 3, Math.round(p.y) - 3, 6, 6);
    } else if (dist < 260) {
      const edge = getEdgePoint(c);
      ctx.fillStyle = 'rgba(255, 215, 64, 0.8)';
      ctx.fillRect(edge.x - 1, edge.y - 1, 2, 2);
    }
  }
  ctx.textAlign = 'left';
}

function drawRadarGrid(rx, ry, rw, rh) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#04101a';
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(56, 210, 235, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(rx, ry, rw * 0.33, rh * 0.33, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 210, 235, 0.2)';
  ctx.beginPath();
  ctx.ellipse(rx, ry, rw * 0.66, rh * 0.66, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 210, 235, 0.22)';
  ctx.beginPath();
  ctx.moveTo(rx - rw, ry); ctx.lineTo(rx + rw, ry);
  ctx.moveTo(rx, ry - rh); ctx.lineTo(rx, ry + rh);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 210, 235, 0.11)';
  ctx.beginPath();
  ctx.moveTo(rx - rw * 0.71, ry - rh * 0.71);
  ctx.lineTo(rx + rw * 0.71, ry + rh * 0.71);
  ctx.moveTo(rx + rw * 0.71, ry - rh * 0.71);
  ctx.lineTo(rx - rw * 0.71, ry + rh * 0.71);
  ctx.stroke();

  ctx.fillStyle = 'rgba(56, 243, 255, 0.08)';
  ctx.beginPath();
  ctx.moveTo(rx, ry);
  ctx.lineTo(rx - 15, ry - rh);
  ctx.lineTo(rx + 15, ry - rh);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#38f3ff';
  ctx.beginPath();
  ctx.moveTo(rx, ry - 2);
  ctx.lineTo(rx + 2, ry + 2);
  ctx.lineTo(rx - 2, ry + 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  ctx.strokeStyle = '#2c7e90';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function renderCockpitAndHUD(basis) {
  const sx = Math.round(player.swayX);
  const sy = Math.round(player.swayY + player.recoil * 0.65);

  const cx = Math.round(CX), cy = Math.round(CY);
  ctx.strokeStyle = upgrades.laser >= 4 ? '#ff4dff' : '#38f3ff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy); ctx.lineTo(cx - 3, cy);
  ctx.moveTo(cx + 3, cy); ctx.lineTo(cx + 8, cy);
  ctx.moveTo(cx, cy - 8); ctx.lineTo(cx, cy - 3);
  ctx.moveTo(cx, cy + 3); ctx.lineTo(cx, cy + 8);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx, cy, 1, 1);

  if (hitmarkerTimer > 0) {
    ctx.strokeStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 5); ctx.lineTo(cx - 2, cy - 2);
    ctx.moveTo(cx + 5, cy - 5); ctx.lineTo(cx + 2, cy - 2);
    ctx.moveTo(cx - 5, cy + 5); ctx.lineTo(cx - 2, cy + 2);
    ctx.moveTo(cx + 5, cy + 5); ctx.lineTo(cx + 2, cy + 2);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.font = 'bold 7px monospace';
  for (const ft of floatingTexts) {
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
  }

  ctx.save();
  ctx.translate(sx, sy);

  ctx.fillStyle = '#141d2e';
  ctx.beginPath(); ctx.moveTo(-10, -10); ctx.lineTo(20, -10); ctx.lineTo(4, H - 36); ctx.lineTo(-10, H - 36); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(W + 10, -10); ctx.lineTo(W - 20, -10); ctx.lineTo(W - 4, H - 36); ctx.lineTo(W + 10, H - 36); ctx.closePath(); ctx.fill();

  ctx.fillStyle = '#101826';
  ctx.beginPath();
  ctx.moveTo(-10, H + 10); ctx.lineTo(-10, H - 36);
  ctx.lineTo(78, H - 43); ctx.lineTo(132, H - 47);
  ctx.lineTo(W - 132, H - 47); ctx.lineTo(W - 78, H - 43);
  ctx.lineTo(W + 10, H - 36); ctx.lineTo(W + 10, H + 10);
  ctx.closePath(); ctx.fill();

  ctx.strokeStyle = '#2c5488'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-10, H - 36); ctx.lineTo(78, H - 43); ctx.lineTo(132, H - 47);
  ctx.lineTo(W - 132, H - 47); ctx.lineTo(W - 78, H - 43); ctx.lineTo(W + 10, H - 36);
  ctx.stroke();

  drawHudBar(14, H - 31, 92, 6, player.hull / player.maxHull, player.hull <= player.maxHull * 0.3 ? '#ff3b5c' : '#4dff88', t('hudHull', { n: Math.ceil(player.hull) }));
  drawHudBar(14, H - 15, 92, 6, player.shield / player.maxShield, '#38f3ff', t('hudShield', { n: Math.ceil(player.shield) }));
  drawHudBar(W - 106, H - 31, 92, 6, player.energy / player.maxEnergy, player.overheated ? '#ff3b5c' : '#ffbe3b', player.overheated ? t('hudOverheat') : t('hudLaser'));
  drawHudBar(W - 106, H - 15, 92, 6, player.boost / player.maxBoost, '#c85cff', t('hudBoost'));

  const rx = Math.round(W / 2), ry = H - 23, rw = 40, rh = 15;
  drawRadarGrid(rx, ry, rw, rh);

  const plotRadar = (obj, color, size, range) => {
    const c = worldToCam(obj.x, obj.y, obj.z, basis);
    const nx = Math.max(-1, Math.min(1, c.x / range));
    const nz = Math.max(-1, Math.min(1, c.z / range));
    const ny = Math.max(-1, Math.min(1, c.y / range));
    const px = Math.round(rx + nx * (rw - 4));
    const pz = Math.round(ry - nz * (rh - 3));
    const py = Math.round(pz - ny * 6);
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(px, pz); ctx.lineTo(px, py); ctx.stroke();
    ctx.fillStyle = color;
    ctx.fillRect(px - Math.floor(size / 2), py - Math.floor(size / 2), size, size);
  };

  for (const pl of planets) plotRadar(pl, pl.hudColor, 3, 2400);
  for (const cn of coins) plotRadar(cn, '#ffd740', 2, 700);
  for (const al of allies) plotRadar(al, '#4dff88', 2, 800);
  for (const e of enemies) plotRadar(e, e.type === 'boss' ? '#ff4dff' : '#ff3b5c', e.type === 'boss' ? 3 : 2, 850);
  for (const pr of projectiles) {
    if (pr.owner === 'enemy' && pr.kind === 'missile') {
      plotRadar(pr, Math.floor(gameTime * 14) % 2 === 0 ? '#ffffff' : '#ff3b5c', 2, 850);
    }
  }

  ctx.fillStyle = player.missiles > 0 ? '#ffbe3b' : '#5b6c85';
  ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center';
  const cdTxt = player.missileCd > 0 ? ` (${player.missileCd.toFixed(1)}${t('secUnit')})` : '';
  ctx.fillText(t('hudMissiles', { cur: player.missiles, max: player.maxMissiles, cd: cdTxt }), rx, H - 2);

  if (player.missileCd > 0) {
    const ratio = 1 - Math.min(1, player.missileCd / player.missileMaxCd);
    ctx.fillStyle = '#1b1406';
    ctx.fillRect(rx - 28, H - 9, 56, 2);
    ctx.fillStyle = '#ffbe3b';
    ctx.fillRect(rx - 28, H - 9, Math.round(56 * ratio), 2);
  }

  ctx.restore();

  ctx.textAlign = 'left';
  ctx.font = 'bold 8px monospace';
  ctx.fillStyle = '#ffd740';
  ctx.fillText(t('hudCredits', { n: credits }), 8, 12);
  ctx.fillStyle = '#38f3ff';
  ctx.fillText(t('hudSystem', { name: loc(getCurrentSystem().name).toUpperCase() }), 8, 22);
  if (mode === 'WAVE') {
    ctx.fillStyle = '#ff3b5c';
    ctx.fillText(t('hudWave', { n: wave, c: enemies.length }), 8, 32);
  } else {
    ctx.fillStyle = '#4dff88';
    ctx.fillText(t('hudFreeFlight', { n: wave + 1 }), 8, 32);
  }

  if (gameState === 'PLAYING' && !mouse.locked) {
    ctx.fillStyle = 'rgba(255, 190, 59, 0.85)';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(t('hudClickLock'), W - 8, H - 42);
    ctx.textAlign = 'left';
  }

  if (allies.length > 0) {
    ctx.fillStyle = '#4dff88';
    ctx.font = 'bold 6px monospace';
    const modeTxt = fleetTactic === 'ATTACK' ? t('tacticAttackShort') : t('tacticDefendShort');
    ctx.fillText(t('hudFleet', { n: allies.length, mode: modeTxt }), 8, 44);
    allies.forEach((al, idx) => {
      const y = 50 + idx * 8;
      ctx.fillStyle = '#cfe8ff';
      ctx.fillText(getAllyName(al.id), 8, y + 4);
      ctx.fillStyle = '#0a1e26';
      ctx.fillRect(38, y, 28, 4);
      ctx.fillStyle = '#4dff88';
      ctx.fillRect(38, y, Math.round(28 * Math.max(0, al.hp / al.maxHp)), 4);
    });
  }

  const boss = enemies.find(e => e.type === 'boss');
  if (boss) {
    const bw = 124, bx = Math.round(CX - bw / 2);
    ctx.fillStyle = '#1a0826'; ctx.fillRect(bx, 8, bw, 6);
    ctx.fillStyle = '#ff4dff'; ctx.fillRect(bx + 1, 9, Math.round((bw - 2) * Math.max(0, boss.hp / boss.maxHp)), 4);
    ctx.strokeStyle = '#ff85ff'; ctx.strokeRect(bx, 8, bw, 6);
    if (boss.maxShield > 0 && boss.shield > 0) {
      ctx.fillStyle = '#072230'; ctx.fillRect(bx, 16, bw, 3);
      ctx.fillStyle = '#38f3ff'; ctx.fillRect(bx + 1, 17, Math.round((bw - 2) * Math.max(0, boss.shield / boss.maxShield)), 1);
    }
    ctx.fillStyle = '#ffffff'; ctx.font = 'bold 6px monospace'; ctx.textAlign = 'center';
    const bsh = boss.shield > 0 ? t('hudBossShield', { sh: Math.ceil(boss.shield) }) : '';
    ctx.fillText(t('hudBossBar', { hp: Math.ceil(boss.hp), max: boss.maxHp, sh: bsh }), CX, 26);
  }

  if (incomingMissileTimer > 0 && Math.floor(gameTime * 10) % 2 === 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 8px monospace';
    ctx.fillStyle = '#ff3b5c';
    ctx.fillText(t('hudIncomingMissile'), CX, 38);
  }

  if (waveBannerTimer > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#ffbe3b';
    ctx.fillText(waveBannerText, CX, 52);
    if (waveBannerSub) {
      ctx.font = 'bold 6px monospace';
      ctx.fillStyle = '#38f3ff';
      ctx.fillText(waveBannerSub, CX, 62);
    }
  }
  ctx.textAlign = 'left';
  if (gameState === 'PLAYING' && typeof callModHook === 'function') callModHook('on_render');
}

function drawHudBar(x, y, w, h, ratio, color, label) {
  const clamped = Math.max(0, Math.min(1, ratio));
  ctx.fillStyle = '#8aa8cc'; ctx.font = 'bold 6px monospace'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 2);
  ctx.fillStyle = '#070e1c'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * clamped), h - 2);
  ctx.strokeStyle = '#2b4c7e'; ctx.strokeRect(x, y, w, h);
}
