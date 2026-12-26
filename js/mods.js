'use strict';

const MODS_STORAGE_KEY = 'star_pixel_3d_mods_v1';

const DEFAULT_MOD_TEMPLATE = [
  'local bonus_on_kill = 25',
  'local kills_mod = 0',
  '',
  'function on_load()',
  '  print("Starter Bounty mod ready!")',
  'end',
  '',
  'function on_game_start()',
  '  kills_mod = 0',
  '  game.add_credits(150)',
  '  game.toast("+150 CR MOD BONUS", "#38f3ff")',
  'end',
  '',
  'function on_enemy_kill(etype, points, coins)',
  '  kills_mod = kills_mod + 1',
  '  game.add_credits(bonus_on_kill)',
  '  if etype == "boss" then',
  '    game.add_credits(250)',
  '    game.toast("BOSS BOUNTY +250 CR", "#ffd740")',
  '  end',
  'end',
  '',
  'function on_render()',
  '  game.draw_text("MOD KILLS: " .. tostring(kills_mod), 8, 118, "#ffbe3b", 6)',
  'end'
].join('\n');

const NEW_MOD_TEMPLATE = [
  'function on_load()',
  '  print("Custom Lua mod loaded")',
  'end',
  '',
  'function on_wave_start(wave, sys_id)',
  '  print("Wave " .. tostring(wave) .. " started in system " .. tostring(sys_id))',
  'end'
].join('\n');

let modsList = [];
let activeModInstances = [];
let modLogs = [];
let selectedModId = null;

function pushModLog(modName, msg, isError = false) {
  const d = new Date();
  const ts = d.toTimeString().slice(0, 8);
  modLogs.push({ ts, modName, msg: String(msg), isError });
  if (modLogs.length > 80) modLogs.shift();
  if (typeof renderModConsole === 'function') renderModConsole();
}

function clearModLogs() {
  modLogs = [];
  if (typeof renderModConsole === 'function') renderModConsole();
}

function loadModsFromStorage() {
  try {
    const raw = localStorage.getItem(MODS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        modsList = parsed.map(m => ({
          id: String(m.id || ('mod_' + Math.random().toString(36).slice(2, 8))),
          name: String(m.name || 'Unnamed Mod'),
          enabled: !!m.enabled,
          code: String(m.code || '')
        }));
        return;
      }
    }
  } catch (e) {}

  modsList = [
    {
      id: 'example_bounty',
      name: 'starter_bounty.lua',
      enabled: false,
      code: DEFAULT_MOD_TEMPLATE
    }
  ];
}

function saveModsToStorage() {
  try {
    localStorage.setItem(MODS_STORAGE_KEY, JSON.stringify(modsList));
  } catch (e) {}
}

function buildGameApiTable(instance) {
  const api = new LuaTable();

  api.set('get_lang', () => currentLang);
  api.set('get_state', () => gameState);
  api.set('get_mode', () => mode);
  api.set('get_wave', () => wave);
  api.set('get_system', () => currentSystemIdx);
  api.set('get_credits', () => credits);
  api.set('add_credits', (n) => {
    const v = Math.round(luaToNumber(n) || 0);
    credits = Math.max(0, credits + v);
    if (v > 0) totalCreditsEarned += v;
    return credits;
  });
  api.set('get_score', () => score);
  api.set('add_score', (n) => {
    const v = Math.round(luaToNumber(n) || 0);
    if (v > 0) addScore(v);
    return score;
  });
  api.set('get_time', () => gameTime);
  api.set('get_enemy_count', () => enemies.length);
  api.set('get_ally_count', () => allies.length);
  api.set('screen_w', () => W);
  api.set('screen_h', () => H);

  api.set('get_player', () => {
    const t0 = new LuaTable();
    t0.set('x', player.x || 0);
    t0.set('y', player.y || 0);
    t0.set('z', player.z || 0);
    t0.set('hull', player.hull || 0);
    t0.set('max_hull', player.maxHull || 120);
    t0.set('shield', player.shield || 0);
    t0.set('max_shield', player.maxShield || 110);
    t0.set('energy', player.energy || 0);
    t0.set('boost', player.boost || 0);
    t0.set('missiles', player.missiles || 0);
    t0.set('max_missiles', player.maxMissiles || 6);
    t0.set('speed', player.speed || 0);
    t0.set('laser_damage', player.laserDamage || 18);
    t0.set('missile_damage', player.missileDamage || 220);
    t0.set('missile_splash', player.missileSplashRadius || 55);
    return t0;
  });

  api.set('set_player', (tbl) => {
    if (!(tbl instanceof LuaTable)) return false;
    const setNum = (key, apply) => {
      const v = tbl.get(key);
      if (v !== null) {
        const n = luaToNumber(v);
        if (n !== null) apply(n);
      }
    };
    setNum('hull', (n) => { player.hull = Math.max(0, Math.min(player.maxHull, n)); });
    setNum('max_hull', (n) => { player.maxHull = Math.max(20, n); });
    setNum('shield', (n) => { player.shield = Math.max(0, Math.min(player.maxShield, n)); });
    setNum('max_shield', (n) => { player.maxShield = Math.max(0, n); });
    setNum('energy', (n) => { player.energy = Math.max(0, Math.min(player.maxEnergy, n)); });
    setNum('boost', (n) => { player.boost = Math.max(0, Math.min(player.maxBoost, n)); });
    setNum('missiles', (n) => { player.missiles = Math.max(0, Math.min(player.maxMissiles, Math.round(n))); });
    setNum('max_missiles', (n) => { player.maxMissiles = Math.max(0, Math.round(n)); });
    setNum('laser_damage', (n) => { player.laserDamage = Math.max(1, n); });
    setNum('missile_damage', (n) => { player.missileDamage = Math.max(1, n); });
    setNum('missile_splash', (n) => { player.missileSplashRadius = Math.max(0, n); });
    setNum('missile_cd', (n) => { player.missileCd = Math.max(0, n); });
    setNum('magnet_radius', (n) => { player.magnetRadius = Math.max(10, n); });
    setNum('cr_bonus_mult', (n) => { player.crBonusMult = Math.max(0.1, n); });
    setNum('speed', (n) => { player.speed = n; });
    return true;
  });

  api.set('spawn_enemy', (type) => {
    const allowed = ['scout', 'interceptor', 'assault', 'boss'];
    const et = String(type || 'scout');
    if (!allowed.includes(et)) return false;
    spawnEnemy(et);
    return true;
  });

  api.set('hire_ally', (id) => {
    const allowed = ['falcon', 'thunder', 'aegis'];
    const aid = String(id || 'falcon');
    if (!allowed.includes(aid) || allies.length >= 6) return false;
    hireAlly(aid);
    return true;
  });

  api.set('add_hypercells', (n) => {
    hyperCells = Math.max(0, hyperCells + Math.round(luaToNumber(n) || 0));
    return hyperCells;
  });

  api.set('set_hypercore', (lvl) => {
    hyperCoreLevel = Math.max(0, Math.min(3, Math.round(luaToNumber(lvl) || 0)));
    return hyperCoreLevel;
  });

  api.set('toast', (text, color) => {
    addFloatingText(luaToString(text), color ? luaToString(color) : '#38f3ff');
    return null;
  });

  api.set('set_banner', (title, sub, sec) => {
    waveBannerText = luaToString(title);
    waveBannerSub = sub ? luaToString(sub) : '';
    waveBannerTimer = Math.max(0.5, luaToNumber(sec) || 3.0);
    return null;
  });

  api.set('play_sound', (kind) => {
    const k = String(kind || '');
    if (k === 'laser') audio.playLaser(upgrades.laser || 1, false);
    else if (k === 'missile') audio.playMissile(false);
    else if (k === 'coin') audio.playCoin();
    else if (k === 'upgrade') audio.playUpgrade();
    else if (k === 'explosion') audio.playExplosion(false);
    else if (k === 'big_explosion') audio.playExplosion(true);
    else if (k === 'warning') audio.playWarning();
    else if (k === 'dock') audio.playDock();
    else if (k === 'wave_clear') audio.playWaveClear();
    return null;
  });

  api.set('draw_text', (text, x, y, color, size) => {
    if (gameState !== 'PLAYING' && gameState !== 'PAUSED') return null;
    const sz = Math.max(5, Math.min(18, Math.round(luaToNumber(size) || 6)));
    ctx.fillStyle = color ? luaToString(color) : '#ffffff';
    ctx.font = `bold ${sz}px monospace`;
    ctx.textAlign = 'left';
    ctx.fillText(luaToString(text), Math.round(luaToNumber(x) || 0), Math.round(luaToNumber(y) || 0));
    return null;
  });

  api.set('draw_rect', (x, y, w, h, color) => {
    if (gameState !== 'PLAYING' && gameState !== 'PAUSED') return null;
    ctx.fillStyle = color ? luaToString(color) : '#38f3ff';
    ctx.fillRect(
      Math.round(luaToNumber(x) || 0),
      Math.round(luaToNumber(y) || 0),
      Math.round(luaToNumber(w) || 0),
      Math.round(luaToNumber(h) || 0)
    );
    return null;
  });

  api.set('draw_line', (x1, y1, x2, y2, color) => {
    if (gameState !== 'PLAYING' && gameState !== 'PAUSED') return null;
    ctx.strokeStyle = color ? luaToString(color) : '#38f3ff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(Math.round(luaToNumber(x1) || 0), Math.round(luaToNumber(y1) || 0));
    ctx.lineTo(Math.round(luaToNumber(x2) || 0), Math.round(luaToNumber(y2) || 0));
    ctx.stroke();
    return null;
  });

  api.set('on', (hookName, fn) => {
    if (typeof fn !== 'function') return false;
    const name = String(hookName || '');
    if (!instance.listeners[name]) instance.listeners[name] = [];
    instance.listeners[name].push(fn);
    return true;
  });

  return api;
}

function compileAndLoadMod(mod) {
  const instance = {
    id: mod.id,
    name: mod.name,
    vm: null,
    listeners: {},
    error: null
  };
  const vm = new LuaVM((msg) => pushModLog(mod.name, msg, false), 45000);
  instance.vm = vm;
  vm.setGlobal('game', buildGameApiTable(instance));

  try {
    vm.run(mod.code);
    const onLoad = vm.getGlobal('on_load');
    if (typeof onLoad === 'function') vm.callFn(onLoad);
    if (instance.listeners['on_load']) {
      for (const fn of instance.listeners['on_load']) vm.callFn(fn);
    }
    pushModLog(mod.name, t('modLoadedLog'), false);
  } catch (e) {
    instance.error = e.message;
    pushModLog(mod.name, e.message, true);
  }
  return instance;
}

function reloadAllMods() {
  activeModInstances = [];
  for (const mod of modsList) {
    if (!mod.enabled) continue;
    activeModInstances.push(compileAndLoadMod(mod));
  }
  if (typeof renderModsListUI === 'function') renderModsListUI();
}

function initMods() {
  loadModsFromStorage();
  if (modsList.length > 0 && !selectedModId) selectedModId = modsList[0].id;
  reloadAllMods();
}

function invokeHookOnInstance(inst, hookName, args) {
  if (inst.error) return;
  try {
    const fn = inst.vm.getGlobal(hookName);
    if (typeof fn === 'function') inst.vm.callFn(fn, ...args);
    const list = inst.listeners[hookName];
    if (list) {
      for (const lfn of list) inst.vm.callFn(lfn, ...args);
    }
  } catch (e) {
    inst.error = e.message;
    pushModLog(inst.name, `[${hookName}] ${e.message}`, true);
  }
}

function callModHook(hookName, ...args) {
  if (activeModInstances.length === 0) return;
  for (const inst of activeModInstances) {
    invokeHookOnInstance(inst, hookName, args);
  }
}

function callModHookWithEnemy(hookName, enemy) {
  if (activeModInstances.length === 0 || !enemy) return;
  for (const inst of activeModInstances) {
    if (inst.error) continue;
    const tbl = new LuaTable();
    tbl.set('type', enemy.type);
    tbl.set('hp', enemy.hp);
    tbl.set('max_hp', enemy.maxHp);
    tbl.set('shield', enemy.shield);
    tbl.set('max_shield', enemy.maxShield);
    tbl.set('speed', enemy.speed);
    tbl.set('coin_val', enemy.coinVal);
    tbl.set('coin_count', enemy.coinCount);
    tbl.set('points', enemy.points);
    invokeHookOnInstance(inst, hookName, [tbl]);
    const hp = luaToNumber(tbl.get('hp'));
    const maxHp = luaToNumber(tbl.get('max_hp'));
    const shield = luaToNumber(tbl.get('shield'));
    const maxShield = luaToNumber(tbl.get('max_shield'));
    const speed = luaToNumber(tbl.get('speed'));
    const coinVal = luaToNumber(tbl.get('coin_val'));
    const coinCount = luaToNumber(tbl.get('coin_count'));
    const points = luaToNumber(tbl.get('points'));
    if (maxHp !== null && maxHp >= 1) enemy.maxHp = Math.round(maxHp);
    if (hp !== null && hp >= 1) enemy.hp = Math.round(Math.min(enemy.maxHp, hp));
    if (maxShield !== null && maxShield >= 0) enemy.maxShield = Math.round(maxShield);
    if (shield !== null && shield >= 0) enemy.shield = Math.round(Math.min(enemy.maxShield, shield));
    if (speed !== null && speed >= 5) enemy.speed = speed;
    if (coinVal !== null && coinVal >= 0) enemy.coinVal = Math.round(coinVal);
    if (coinCount !== null && coinCount >= 0) enemy.coinCount = Math.round(coinCount);
    if (points !== null && points >= 0) enemy.points = Math.round(points);
  }
}

function addNewMod(name, code, enabled = true) {
  const id = 'mod_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
  const cleanName = String(name || 'custom.lua').trim() || 'custom.lua';
  const mod = { id, name: cleanName, enabled, code: String(code || NEW_MOD_TEMPLATE) };
  modsList.push(mod);
  selectedModId = id;
  saveModsToStorage();
  reloadAllMods();
  return mod;
}

function deleteModById(id) {
  modsList = modsList.filter(m => m.id !== id);
  if (selectedModId === id) selectedModId = modsList.length > 0 ? modsList[0].id : null;
  saveModsToStorage();
  reloadAllMods();
}

function toggleModById(id) {
  const mod = modsList.find(m => m.id === id);
  if (!mod) return;
  mod.enabled = !mod.enabled;
  saveModsToStorage();
  reloadAllMods();
}

function updateModContent(id, name, code) {
  const mod = modsList.find(m => m.id === id);
  if (!mod) return;
  mod.name = String(name || mod.name).trim() || mod.name;
  mod.code = String(code || '');
  saveModsToStorage();
  reloadAllMods();
}
