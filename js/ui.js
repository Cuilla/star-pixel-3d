'use strict';

function refreshSaveButtons() {
  const hasSave = hasSaveData();
  const btnContinue = document.getElementById('btn-continue');
  const saveInfo = document.getElementById('start-save-info');
  if (btnContinue) btnContinue.style.display = hasSave ? 'inline-block' : 'none';
  if (saveInfo) {
    saveInfo.textContent = hasSave ? getSaveSummary() : '';
    saveInfo.style.display = hasSave ? 'block' : 'none';
  }
  const btnPauseLoad = document.getElementById('btn-pause-load');
  if (btnPauseLoad) btnPauseLoad.disabled = !hasSave;
}

function renderHangarUI() {
  if (!dockedPlanet) return;
  const theme = getPlanetSceneTheme(dockedPlanet.id);
  const hangarCard = hangarScreen.querySelector('.hangar-card');
  if (hangarCard) {
    hangarCard.style.borderColor = theme.border;
    hangarCard.style.boxShadow = `0 0 35px ${theme.glow}`;
  }
  const sceneFrame = document.getElementById('planet-scene-frame');
  if (sceneFrame) sceneFrame.style.borderColor = theme.border;
  const sceneCaption = document.getElementById('planet-scene-caption');
  if (sceneCaption) {
    sceneCaption.textContent = theme.tag;
    sceneCaption.style.borderColor = theme.border;
  }
  renderPlanetScene(dockedPlanet, gameTime);

  document.getElementById('hangar-emblem').style.background = dockedPlanet.emblemBg;
  document.getElementById('hangar-planet-name').textContent = `${loc(dockedPlanet.name)} (${loc(getCurrentSystem().name)})`;
  document.getElementById('hangar-planet-bonus').textContent = loc(dockedPlanet.bonusText);
  document.getElementById('hangar-credits').textContent = `${credits} CR`;

  document.getElementById('h-stat-hull').textContent = `${Math.ceil(player.hull)}/${player.maxHull}`;
  document.getElementById('h-stat-shield').textContent = `${Math.ceil(player.shield)}/${player.maxShield}`;
  document.getElementById('h-stat-missiles').textContent = `${player.missiles}/${player.maxMissiles}`;
  document.getElementById('h-stat-fleet').textContent = `${allies.length}/6`;
  document.getElementById('h-stat-cells').textContent = `${hyperCells}${t('unitsShort')}`;

  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === activeHangarTab);
  });

  const btnContract = document.getElementById('btn-next-contract');
  if (mode === 'FREE_FLIGHT') {
    const nextW = wave + 1;
    btnContract.textContent = (nextW % 3 === 0)
      ? t('btnNextContractBoss', { n: nextW })
      : t('btnNextContract', { n: nextW });
    btnContract.style.display = 'inline-block';
  } else {
    btnContract.style.display = 'none';
  }

  const container = document.getElementById('hangar-tab-content');
  container.innerHTML = '';

  if (activeHangarTab === 'repair') renderTabRepair(container);
  else if (activeHangarTab === 'upgrades') renderTabUpgrades(container);
  else if (activeHangarTab === 'fleet') renderTabFleet(container);
  else if (activeHangarTab === 'hyper') renderTabHyper(container);
}

function renderTabRepair(container) {
  const missingHull = Math.max(0, Math.ceil(player.maxHull - player.hull));
  const fullCost = missingHull <= 0 ? 0 : getDiscountedPrice(Math.max(20, Math.round(missingHull * 0.7)), 'repair');
  const missingMissiles = Math.max(0, player.maxMissiles - player.missiles);
  const missilesCost = missingMissiles <= 0 ? 0 : getDiscountedPrice(missingMissiles * 18, 'repair');

  let fleetMissingHp = 0;
  allies.forEach(a => fleetMissingHp += Math.max(0, a.maxHp - a.hp));
  const fleetRepairCost = fleetMissingHp <= 0 ? 0 : getDiscountedPrice(Math.max(20, Math.round(fleetMissingHp * 0.25)), 'repair');
  const isDisc = dockedPlanet.discounts.includes('repair');

  const grid = document.createElement('div');
  grid.className = 'shop-grid';

  const items = [
    {
      title: t('repairHullTitle'),
      desc: missingHull > 0 ? t('repairHullNeeded', { hp: missingHull }) : t('repairHullFull'),
      cost: fullCost,
      isMax: missingHull <= 0,
      disabled: missingHull <= 0 || credits < fullCost,
      maxText: t('repairMaxHull'),
      action: () => { credits -= fullCost; player.hull = player.maxHull; audio.playUpgrade(); renderHangarUI(); }
    },
    {
      title: t('repairMissilesTitle'),
      desc: missingMissiles > 0 ? t('repairMissilesNeeded', { n: missingMissiles, dmg: player.missileDamage, r: player.missileSplashRadius }) : t('repairMissilesFull'),
      cost: missilesCost,
      isMax: missingMissiles <= 0,
      disabled: missingMissiles <= 0 || credits < missilesCost,
      maxText: t('repairMaxMissiles'),
      action: () => { credits -= missilesCost; player.missiles = player.maxMissiles; audio.playUpgrade(); renderHangarUI(); }
    },
    {
      title: t('repairFleetTitle'),
      desc: allies.length === 0 ? t('repairFleetNone') : (fleetMissingHp > 0 ? t('repairFleetNeeded', { hp: Math.ceil(fleetMissingHp) }) : t('repairFleetFull')),
      cost: fleetRepairCost,
      isMax: allies.length === 0 || fleetMissingHp <= 0,
      disabled: allies.length === 0 || fleetMissingHp <= 0 || credits < fleetRepairCost,
      maxText: allies.length === 0 ? t('repairMaxNoFleet') : t('repairMaxHull'),
      action: () => { credits -= fleetRepairCost; allies.forEach(a => a.hp = a.maxHp); audio.playUpgrade(); renderHangarUI(); }
    }
  ];

  items.forEach(it => {
    const card = document.createElement('div');
    card.className = 'shop-card' + (isDisc ? ' discounted' : '');
    const btnLabel = it.isMax ? it.maxText : t('btnBuy', { cost: it.cost });
    card.innerHTML = `
      <div class="shop-top"><span class="shop-title">${it.title}</span>${isDisc ? '<span class="tag green">-15%</span>' : ''}</div>
      <div class="shop-desc">${it.desc}</div>
      <button class="buy-btn" ${it.disabled ? 'disabled' : ''}>${btnLabel}</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (it.disabled) return;
      it.action();
    });
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

function renderTabUpgrades(container) {
  const grid = document.createElement('div');
  grid.className = 'shop-grid';
  UPGRADE_DEFS.forEach(def => {
    const lvl = upgrades[def.id];
    const isMax = lvl >= 5;
    const cost = getDiscountedPrice(def.baseCost + (lvl - 1) * def.stepCost, def.id);
    const isDisc = dockedPlanet.discounts.includes(def.id);
    let pips = '';
    for (let i = 1; i <= 5; i++) pips += `<div class="lvl-pip ${i <= lvl ? 'filled' : ''}"></div>`;

    const card = document.createElement('div');
    card.className = 'shop-card' + (isDisc ? ' discounted' : '');
    card.innerHTML = `
      <div class="shop-top"><span class="shop-title">${loc(def.name)} (${t('lvlLabel', { lvl })})</span>${isDisc ? '<span class="tag green">-15%</span>' : ''}</div>
      <div class="lvl-pips">${pips}</div>
      <div class="shop-desc">${def.desc(lvl)}</div>
      <button class="buy-btn" ${(isMax || credits < cost) ? 'disabled' : ''}>${isMax ? t('btnMaxLevel') : t('btnUpgrade', { cost })}</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (isMax || credits < cost) return;
      credits -= cost;
      upgrades[def.id]++;
      applyUpgradesToStats();
      if (def.id === 'shield') player.shield = player.maxShield;
      audio.playUpgrade();
      renderHangarUI();
    });
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

function renderTabFleet(container) {
  const topRow = document.createElement('div');
  topRow.style.cssText = 'display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;';
  topRow.innerHTML = `
    <div class="hangar-section-title" style="margin:0;">${t('fleetTitle', { n: allies.length })}</div>
    <button id="btn-hangar-tactic" class="mini-btn" style="color:var(--neon-green); border-color:var(--neon-green);">
      ${fleetTactic === 'ATTACK' ? t('tacticAttackBtn') : t('tacticDefendBtn')}
    </button>
  `;
  container.appendChild(topRow);
  topRow.querySelector('#btn-hangar-tactic').addEventListener('click', () => {
    fleetTactic = fleetTactic === 'ATTACK' ? 'DEFEND' : 'ATTACK';
    renderHangarUI();
  });

  if (allies.length > 0) {
    const roster = document.createElement('div');
    roster.className = 'fleet-roster-list';
    allies.forEach((a, idx) => {
      const pct = Math.max(0, Math.round((a.hp / a.maxHp) * 100));
      const el = document.createElement('div');
      el.className = 'fleet-unit-pill';
      el.innerHTML = `
        <div style="display:flex; justify-content:space-between;">
          <b style="color:#fff;">#${idx + 1} ${getAllyName(a.id)}</b>
          <span style="color:var(--neon-green);">${Math.ceil(a.hp)}/${a.maxHp}</span>
        </div>
        <div class="hp-mini-bar"><div class="hp-mini-fill" style="width:${pct}%"></div></div>
      `;
      roster.appendChild(el);
    });
    container.appendChild(roster);
  }

  const isDisc = dockedPlanet.discounts.includes('fleet');
  const grid = document.createElement('div');
  grid.className = 'shop-grid';
  FLEET_DEFS.forEach(def => {
    const cost = getDiscountedPrice(def.cost, 'fleet');
    const full = allies.length >= 6;
    const card = document.createElement('div');
    card.className = 'shop-card' + (isDisc ? ' discounted' : '');
    card.innerHTML = `
      <div class="shop-top"><span class="shop-title">${loc(def.name)}</span>${isDisc ? '<span class="tag green">-15%</span>' : ''}</div>
      <div class="shop-desc">${loc(def.desc)}</div>
      <button class="buy-btn" ${(full || credits < cost) ? 'disabled' : ''}>${full ? t('btnFleetFull') : t('btnHire', { cost })}</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (allies.length >= 6 || credits < cost) return;
      credits -= cost;
      hireAlly(def.id);
      audio.playUpgrade();
      renderHangarUI();
    });
    grid.appendChild(card);
  });
  container.appendChild(grid);
}

function renderTabHyper(container) {
  const equipTitle = document.createElement('div');
  equipTitle.className = 'hangar-section-title';
  equipTitle.textContent = t('hyperEquipTitle');
  container.appendChild(equipTitle);

  const eqGrid = document.createElement('div');
  eqGrid.className = 'shop-grid';

  const coreCard = document.createElement('div');
  coreCard.className = 'shop-card';
  if (hyperCoreLevel < 3) {
    const nextCore = CORE_DEFS[hyperCoreLevel];
    coreCard.innerHTML = `
      <div class="shop-top"><span class="shop-title">${loc(nextCore.title)}</span><span class="tag purple">${t('tagSpecial')}</span></div>
      <div class="shop-desc">${loc(nextCore.desc)}</div>
      <button class="buy-btn purple-btn" ${credits < nextCore.cost ? 'disabled' : ''}>${t('btnBuy', { cost: nextCore.cost })}</button>
    `;
    coreCard.querySelector('button').addEventListener('click', () => {
      if (credits < nextCore.cost) return;
      credits -= nextCore.cost;
      hyperCoreLevel++;
      hyperCells += (hyperCoreLevel === 1 ? 2 : 1);
      audio.playUpgrade();
      renderHangarUI();
    });
  } else {
    coreCard.innerHTML = `
      <div class="shop-top"><span class="shop-title">${t('hyperCoreMaxTitle')}</span><span class="tag green">${t('tagMax')}</span></div>
      <div class="shop-desc">${t('hyperCoreMaxDesc')}</div>
      <button class="buy-btn" disabled>${t('tagInstalled')}</button>
    `;
  }
  eqGrid.appendChild(coreCard);

  const cellCard = document.createElement('div');
  cellCard.className = 'shop-card';
  cellCard.innerHTML = `
    <div class="shop-top"><span class="shop-title">${t('hyperCellTitle')}</span><span class="tag cyan">${t('tagHave', { n: hyperCells })}</span></div>
    <div class="shop-desc">${t('hyperCellDesc')}</div>
    <button class="buy-btn" ${(hyperCoreLevel === 0 || credits < 60) ? 'disabled' : ''}>${hyperCoreLevel === 0 ? t('btnNeedCore') : t('btnBuyCell')}</button>
  `;
  cellCard.querySelector('button').addEventListener('click', () => {
    if (hyperCoreLevel === 0 || credits < 60) return;
    credits -= 60;
    hyperCells++;
    audio.playUpgrade();
    renderHangarUI();
  });
  eqGrid.appendChild(cellCard);
  container.appendChild(eqGrid);

  const mapTitle = document.createElement('div');
  mapTitle.className = 'hangar-section-title';
  mapTitle.textContent = t('hyperSystemsTitle');
  container.appendChild(mapTitle);

  const sysGrid = document.createElement('div');
  sysGrid.className = 'shop-grid';
  buildStarSystemCards(sysGrid);
  container.appendChild(sysGrid);
}

function buildStarSystemCards(targetGrid) {
  targetGrid.innerHTML = '';
  const inCombat = (mode === 'WAVE');
  STAR_SYSTEMS.forEach(sys => {
    const isCurrent = (sys.id === currentSystemIdx);
    const unlocked = (hyperCoreLevel >= sys.reqCore);
    const canJump = (!isCurrent && unlocked && hyperCells >= 1 && !inCombat);

    const card = document.createElement('div');
    card.className = 'shop-card' + (isCurrent ? ' current-sys' : (!unlocked ? ' locked-sys' : ''));
    const badge = isCurrent
      ? `<span class="tag cyan">${t('tagHere')}</span>`
      : (unlocked ? `<span class="tag green">${t('tagOpen')}</span>` : `<span class="tag red">${t('tagNeedMk', { n: sys.reqCore })}</span>`);
    const btnText = isCurrent
      ? t('btnCurrentSys')
      : (inCombat
        ? t('btnFinishWave')
        : (!unlocked
          ? t('btnNeedCoreMk', { n: sys.reqCore })
          : (hyperCells < 1 ? t('btnNoCells') : t('btnJump'))));

    card.innerHTML = `
      <div class="shop-top"><span class="shop-title">${loc(sys.name)}</span>${badge}</div>
      <div class="shop-desc">${t('sysStatsLine', { lvl: loc(sys.levelLabel), hp: sys.hpMult, cr: sys.crMult, desc: loc(sys.desc) })}</div>
      <button class="buy-btn purple-btn" ${canJump ? '' : 'disabled'}>${btnText}</button>
    `;
    card.querySelector('button').addEventListener('click', () => {
      if (canJump) initiateHyperjump(sys.id);
    });
    targetGrid.appendChild(card);
  });
}

function refreshStarMapUI() {
  const coreNames = I18N[currentLang].coreNames;
  document.getElementById('map-core-status').textContent = t('mapCoreLabel', { name: coreNames[hyperCoreLevel] });
  document.getElementById('map-cells-val').textContent = `${hyperCells}${t('unitsShort')}`;
  buildStarSystemCards(document.getElementById('starmap-grid'));
}

function openStarMap() {
  if (gameState !== 'PLAYING' && gameState !== 'STARMAP') return;
  if (gameState === 'STARMAP') {
    starmapScreen.classList.add('hidden');
    clearInputs();
    centerMouse();
    gameState = 'PLAYING';
    engagePointerLock();
    return;
  }
  gameState = 'STARMAP';
  clearInputs();
  audio.setBoost(false);
  btnDockPrompt.classList.add('hidden');
  releasePointerLock();
  needsStaticRender = true;
  refreshStarMapUI();
  starmapScreen.classList.remove('hidden');
}

function renderModConsole() {
  const el = document.getElementById('mods-console');
  if (!el) return;
  el.innerHTML = '';
  for (const entry of modLogs) {
    const line = document.createElement('div');
    line.className = 'mod-log-line' + (entry.isError ? ' err' : '');
    line.textContent = `[${entry.ts}] [${entry.modName}] ${entry.msg}`;
    el.appendChild(line);
  }
  el.scrollTop = el.scrollHeight;
}

function renderModsListUI() {
  const listEl = document.getElementById('mods-list');
  const countEl = document.getElementById('mods-active-count');
  const nameInput = document.getElementById('mod-name-input');
  const editor = document.getElementById('mod-code-editor');
  const btnApply = document.getElementById('btn-mod-apply');
  const btnDelete = document.getElementById('btn-mod-delete');
  if (!listEl) return;

  const activeCount = modsList.filter(m => m.enabled).length;
  if (countEl) countEl.textContent = t('modsActiveCount', { n: activeCount });

  listEl.innerHTML = '';
  if (modsList.length === 0) {
    const empty = document.createElement('div');
    empty.style.cssText = 'font-size:11px; color:#88a9d4; padding:6px;';
    empty.textContent = t('modsEmptyList');
    listEl.appendChild(empty);
  } else {
    modsList.forEach(mod => {
      const inst = activeModInstances.find(a => a.id === mod.id);
      const row = document.createElement('div');
      row.className = 'mod-item' + (mod.id === selectedModId ? ' selected' : '');
      const statusTag = !mod.enabled
        ? `<span class="tag amber">${t('modStatusOff')}</span>`
        : (inst && inst.error
          ? `<span class="tag red">${t('modStatusErr')}</span>`
          : `<span class="tag green">${t('modStatusOn')}</span>`);
      row.innerHTML = `
        <input type="checkbox" ${mod.enabled ? 'checked' : ''} />
        <span class="mod-item-name"></span>
        ${statusTag}
      `;
      row.querySelector('.mod-item-name').textContent = mod.name;
      row.querySelector('input').addEventListener('click', (e) => {
        e.stopPropagation();
        toggleModById(mod.id);
      });
      row.addEventListener('click', () => {
        selectedModId = mod.id;
        renderModsListUI();
      });
      listEl.appendChild(row);
    });
  }

  const sel = modsList.find(m => m.id === selectedModId);
  if (sel) {
    if (nameInput) { nameInput.value = sel.name; nameInput.disabled = false; }
    if (editor) { editor.value = sel.code; editor.disabled = false; }
    if (btnApply) btnApply.disabled = false;
    if (btnDelete) btnDelete.disabled = false;
  } else {
    if (nameInput) { nameInput.value = ''; nameInput.disabled = true; }
    if (editor) { editor.value = ''; editor.disabled = true; editor.placeholder = t('modsSelectHint'); }
    if (btnApply) btnApply.disabled = true;
    if (btnDelete) btnDelete.disabled = true;
  }
  renderModConsole();
}

function renderModsModalUI() {
  renderModsListUI();
}

let prevStateBeforeMods = 'START';

function openModsScreen() {
  if (gameState === 'HYPERJUMP') return;
  if (gameState === 'MODS') {
    modsScreen.classList.add('hidden');
    clearInputs();
    centerMouse();
    gameState = prevStateBeforeMods;
    if (gameState === 'PLAYING') engagePointerLock();
    return;
  }
  prevStateBeforeMods = gameState;
  gameState = 'MODS';
  clearInputs();
  audio.setBoost(false);
  btnDockPrompt.classList.add('hidden');
  releasePointerLock();
  needsStaticRender = true;
  renderModsModalUI();
  modsScreen.classList.remove('hidden');
}

function togglePause() {
  if (gameState === 'PLAYING') {
    gameState = 'PAUSED';
    clearInputs();
    audio.setBoost(false);
    btnDockPrompt.classList.add('hidden');
    releasePointerLock();
    refreshSaveButtons();
    needsStaticRender = true;
    pauseScreen.classList.remove('hidden');
  } else if (gameState === 'PAUSED') {
    clearInputs();
    centerMouse();
    gameState = 'PLAYING';
    pauseScreen.classList.add('hidden');
    engagePointerLock();
  }
}

function toggleCRT() {
  crtEnabled = !crtEnabled;
  crtOverlay.classList.toggle('off', !crtEnabled);
  btnCrt.textContent = crtEnabled ? t('btnCrtOn') : t('btnCrtOff');
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  if (!soundEnabled) audio.setBoost(false);
  btnSound.textContent = soundEnabled ? t('btnSoundOn') : t('btnSoundOff');
}

function engagePointerLock() {
  canvas.classList.add('flying');
  if (document.pointerLockElement === canvas || !canvas.requestPointerLock) return;
  try {
    const res = canvas.requestPointerLock();
    if (res && typeof res.catch === 'function') res.catch(() => {});
  } catch (e) {}
}

function releasePointerLock() {
  canvas.classList.remove('flying');
  if (document.pointerLockElement) document.exitPointerLock();
}

function togglePointerLock() {
  if (gameState !== 'PLAYING') return;
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  } else {
    engagePointerLock();
  }
}

window.addEventListener('keydown', (e) => {
  const tag = e.target && e.target.tagName;
  if (tag === 'TEXTAREA' || tag === 'INPUT') {
    if (e.code === 'Escape' && gameState === 'MODS') openModsScreen();
    return;
  }
  if (
    gameState === 'PLAYING' &&
    (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight')
  ) {
    e.preventDefault();
  }

  keys[e.code] = true;
  if (e.repeat) return;

  if (e.code === 'KeyC') toggleCRT();
  if (e.code === 'KeyM') toggleSound();
  if (e.code === 'KeyK') saveGame(false);
  if (e.code === 'KeyP' || e.code === 'Escape') {
    if (gameState === 'PLAYING' || gameState === 'PAUSED') togglePause();
    else if (gameState === 'STARMAP') openStarMap();
    else if (gameState === 'MODS') openModsScreen();
  }
  if (e.code === 'KeyL' && gameState === 'PLAYING') togglePointerLock();
  if (e.code === 'KeyE' && gameState === 'PLAYING' && nearbyPlanet && mode === 'FREE_FLIGHT') dockAtPlanet(nearbyPlanet);
  if (e.code === 'KeyN' && gameState === 'PLAYING' && mode === 'FREE_FLIGHT') startWave(wave + 1);
  if (e.code === 'KeyJ' && (gameState === 'PLAYING' || gameState === 'STARMAP')) openStarMap();
  if (e.code === 'KeyG' && gameState === 'PLAYING') {
    fleetTactic = fleetTactic === 'ATTACK' ? 'DEFEND' : 'ATTACK';
    const modeTxt = fleetTactic === 'ATTACK' ? t('tacticAttackShort') : t('tacticDefendShort');
    addFloatingText(t('fleetTacticToast', { mode: modeTxt }), '#4dff88');
  }
});

window.addEventListener('keyup', (e) => { keys[e.code] = false; });

window.addEventListener('blur', () => {
  clearInputs();
  audio.setBoost(false);
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInputs();
    audio.setBoost(false);
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (gameState !== 'PLAYING') return;
  audio.init();
  if (!mouse.locked) engagePointerLock();
  if (e.button === 0) mouse.left = true;
  if (e.button === 2) mouse.right = true;
});

canvas.addEventListener('dblclick', () => {
  if (gameState === 'PLAYING' && !mouse.locked) engagePointerLock();
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) mouse.left = false;
  if (e.button === 2) mouse.right = false;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('pointerlockchange', () => {
  mouse.locked = (document.pointerLockElement === canvas);
  if (!mouse.locked) centerMouse();
});

window.addEventListener('mousemove', (e) => {
  if (mouse.locked) {
    mouse.dx += e.movementX; mouse.dy += e.movementY;
  } else {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      mouse.x = ((e.clientX - rect.left) / rect.width) * W;
      mouse.y = ((e.clientY - rect.top) / rect.height) * H;
    }
  }
});

let lastTouch = null;
canvas.addEventListener('touchstart', (e) => {
  if (gameState !== 'PLAYING') return;
  audio.init();
  const t0 = e.touches[0];
  lastTouch = { x: t0.clientX, y: t0.clientY };
}, { passive: true });
canvas.addEventListener('touchmove', (e) => {
  if (gameState !== 'PLAYING' || !lastTouch) return;
  const t0 = e.touches[0];
  rotatePlayerOrientation((t0.clientX - lastTouch.x) * 0.0085, -(t0.clientY - lastTouch.y) * 0.0085, 0);
  lastTouch = { x: t0.clientX, y: t0.clientY };
}, { passive: true });
canvas.addEventListener('touchend', () => { lastTouch = null; });

const bindTouchBtn = (id, keyName) => {
  const el = document.getElementById(id);
  el.addEventListener('touchstart', (e) => { e.preventDefault(); keys[keyName] = true; });
  el.addEventListener('touchend', (e) => { e.preventDefault(); keys[keyName] = false; });
};
bindTouchBtn('t-fire', 'TouchFire');
bindTouchBtn('t-boost', 'TouchBoost');
bindTouchBtn('t-missile', 'TouchMissile');

btnCrt.addEventListener('click', toggleCRT);
btnSound.addEventListener('click', toggleSound);
btnPause.addEventListener('click', togglePause);
btnStarmap.addEventListener('click', openStarMap);
btnSave.addEventListener('click', () => saveGame(false));
btnLang.addEventListener('click', toggleLanguage);
btnMods.addEventListener('click', openModsScreen);
document.getElementById('btn-close-mods').addEventListener('click', openModsScreen);
document.getElementById('btn-mod-reload').addEventListener('click', reloadAllMods);
document.getElementById('btn-mod-clear-log').addEventListener('click', clearModLogs);
document.getElementById('btn-mod-new').addEventListener('click', () => {
  addNewMod(`mod_${modsList.length + 1}.lua`, NEW_MOD_TEMPLATE, true);
});
document.getElementById('btn-mod-apply').addEventListener('click', () => {
  if (!selectedModId) return;
  const name = document.getElementById('mod-name-input').value;
  const code = document.getElementById('mod-code-editor').value;
  updateModContent(selectedModId, name, code);
});
document.getElementById('btn-mod-delete').addEventListener('click', () => {
  if (!selectedModId) return;
  deleteModById(selectedModId);
});
document.getElementById('btn-mod-import').addEventListener('click', () => {
  const input = document.getElementById('mod-file-input');
  if (input) { input.value = ''; input.click(); }
});
document.getElementById('mod-file-input').addEventListener('change', (e) => {
  const file = e.target.files && e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    addNewMod(file.name, String(reader.result || ''), true);
  };
  reader.readAsText(file);
});
document.getElementById('btn-close-map').addEventListener('click', openStarMap);

btnDockPrompt.addEventListener('click', () => {
  if (gameState === 'PLAYING' && nearbyPlanet && mode === 'FREE_FLIGHT') dockAtPlanet(nearbyPlanet);
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    activeHangarTab = btn.dataset.tab;
    renderHangarUI();
  });
});

document.getElementById('btn-start').addEventListener('click', () => {
  audio.init();
  resetGame();
  clearInputs();
  centerMouse();
  gameState = 'PLAYING';
  startScreen.classList.add('hidden');
  touchControls.classList.add('active');
  if (typeof callModHook === 'function') callModHook('on_game_start');
  engagePointerLock();
});

document.getElementById('btn-continue').addEventListener('click', () => {
  audio.init();
  loadGame();
});

document.getElementById('btn-resume').addEventListener('click', togglePause);
document.getElementById('btn-pause-save').addEventListener('click', () => saveGame(false));
document.getElementById('btn-pause-load').addEventListener('click', () => {
  audio.init();
  loadGame();
});
document.getElementById('btn-hangar-save').addEventListener('click', () => saveGame(false));

document.getElementById('btn-menu').addEventListener('click', () => {
  audio.cancelHyperjump();
  audio.setBoost(false);
  clearInputs();
  centerMouse();
  releasePointerLock();
  gameState = 'START';
  pauseScreen.classList.add('hidden');
  startScreen.classList.remove('hidden');
  touchControls.classList.remove('active');
  btnDockPrompt.classList.add('hidden');
  refreshSaveButtons();
});

document.getElementById('btn-undock').addEventListener('click', () => undockFromPlanet(false));
document.getElementById('btn-next-contract').addEventListener('click', () => undockFromPlanet(true));

document.getElementById('btn-restart').addEventListener('click', () => {
  audio.init();
  resetGame();
  clearInputs();
  centerMouse();
  gameState = 'PLAYING';
  gameoverScreen.classList.add('hidden');
  touchControls.classList.add('active');
  if (typeof callModHook === 'function') callModHook('on_game_start');
  engagePointerLock();
});
