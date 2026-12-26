'use strict';

const LANG_STORAGE_KEY = 'star_pixel_3d_lang_v1';
let currentLang = localStorage.getItem(LANG_STORAGE_KEY) === 'ru' ? 'ru' : 'en';

const I18N = {
  en: {
    pageTitle: 'STAR PIXEL 3D',
    btnMap: 'MAP [J]',
    btnMapTitle: 'Star Map (J)',
    btnCrtOn: 'CRT: ON',
    btnCrtOff: 'CRT: OFF',
    btnCrtTitle: 'Toggle CRT filter (C)',
    btnSoundOn: 'SFX: ON',
    btnSoundOff: 'SFX: OFF',
    btnSoundTitle: 'Toggle sound (M)',
    btnPause: 'PAUSE',
    btnPauseTitle: 'Pause (P / Esc)',
    btnSaveTop: 'SAVE [K]',
    btnSaveTitle: 'Save game (K)',
    btnLang: 'LANG: EN',
    btnLangTitle: 'Switch language (EN / RU)',
    btnMods: 'MODS',
    btnModsTitle: 'Lua Mods Manager',
    modsTitle: 'LUA MOD MANAGER',
    modsSubtitle: 'Sandboxed Lua 5.x-compatible interpreter • Offline & local .lua files',
    btnModImport: 'IMPORT .LUA',
    btnModNew: 'NEW MOD',
    btnModReload: 'RELOAD ALL',
    btnModClose: 'CLOSE',
    btnModApply: 'SAVE & APPLY',
    btnModDelete: 'DELETE',
    btnModClearLog: 'CLEAR LOG',
    modsListTitle: 'INSTALLED MODS',
    modsEditorTitle: 'LUA CODE EDITOR',
    modsConsoleTitle: 'MOD CONSOLE',
    modsEmptyList: 'No mods installed.',
    modsSelectHint: 'Select or create a mod to edit Lua code.',
    modsNamePlaceholder: 'mod_name.lua',
    modsActiveCount: 'ACTIVE: {n}',
    modLoadedLog: 'loaded OK',
    modStatusOn: 'ON',
    modStatusOff: 'OFF',
    modStatusErr: 'ERROR',
    modsApiHint: 'Hooks: on_load, on_game_start, on_update(dt), on_wave_start(w,sys), on_wave_clear(w,sys), on_enemy_spawn(e), on_enemy_kill(type,pts,cr), on_laser_fire(dmg,n), on_missile_fire(dmg,r), on_dock(pid,sys), on_render() • API: game.add_credits, game.get_player, game.set_player, game.spawn_enemy, game.hire_ally, game.toast, game.draw_text, game.on',

    startTitle: 'STAR PIXEL 3D',
    startSubtitle: '3D Space Action • Allied Fleet • 4 Star Systems',
    startIntro: 'Beat <b>Wave 1</b> (smart armored enemies!), collect <b>CR</b> coins and enter <b>free flight</b>. Fly to 3D planets, upgrade your ship and missiles, hire an <b>allied combat fleet</b>, and buy a <b>Quantum Hypercore</b> to jump across star systems!',
    ctrlMouse: '<span class="key-badge">MOUSE / ARROWS</span> Aim & turn',
    ctrlThrottle: '<span class="key-badge">W / S</span> (<span class="key-badge">Q</span> thrust) Throttle / brake',
    ctrlRoll: '<span class="key-badge">A / D</span> Roll / tilt ship',
    ctrlBoost: '<span class="key-badge">SHIFT</span> Hyper-boost',
    ctrlLaser: '<span class="key-badge">LMB / SPACE</span> Plasma lasers',
    ctrlMissile: '<span class="key-badge">RMB / F</span> Smart missile (splash)',
    ctrlDock: '<span class="key-badge">E</span> Dock at planet (after wave)',
    ctrlWave: '<span class="key-badge">N</span> Next wave',
    ctrlFleet: '<span class="key-badge">G</span> Fleet tactic (ATTACK/DEFEND)',
    ctrlMap: '<span class="key-badge">J</span> Galactic star map',
    ctrlSave: '<span class="key-badge">K</span> Quick save',
    ctrlPause: '<span class="key-badge">P / ESC</span> Pause (<span class="key-badge">L</span> lock mouse)',
    btnStart: 'START MISSION',
    btnContinue: 'CONTINUE SAVE',
    startFoot: 'During flight the cursor is hidden and locked, and the camera rotates freely 360° in every direction.',
    saveInfoFmt: 'Saved: {sys} • Wave {wave} • {cr} CR • {time}',

    pauseTitle: 'PAUSED',
    pauseSubtitle: 'Ship systems on standby',
    btnResume: 'RESUME',
    btnSaveGame: 'SAVE GAME',
    btnLoadGame: 'LOAD SAVE',
    btnMenu: 'MAIN MENU',

    pillHull: 'HULL:',
    pillShield: 'SHIELD:',
    pillMissiles: 'MISSILES:',
    pillFleet: 'FLEET:',
    pillCells: 'CELLS:',
    unitsShort: 'x',
    balanceLabel: 'CREDIT BALANCE',
    tabRepair: 'REPAIR',
    tabUpgrades: 'UPGRADES',
    tabFleet: 'FLEET',
    tabHyper: 'HYPERJUMP / SYSTEMS',
    btnUndock: 'LAUNCH TO SPACE',
    btnNextContract: 'CONTRACT: WAVE {n}',
    btnNextContractBoss: 'CONTRACT: WAVE {n} (BOSS!)',

    mapTitle: 'GALACTIC STAR MAP',
    mapCellsLabel: 'HYPERCELLS',
    mapFoot: 'Buy a Hypercore and cells in any planet hangar ("HYPERJUMP" tab).',
    btnCloseMap: 'CLOSE MAP [J]',
    mapCoreLabel: 'Hypercore: {name}',
    coreNames: [
      'NOT INSTALLED (buy in hangar)',
      'Quantum Hypercore Mk.I',
      'Core Stabilizer Mk.II',
      'Singularity Core Mk.III'
    ],

    goTitle: 'SHIP DESTROYED',
    goSubtitle: 'Mission aborted • Telemetry report',
    statScore: 'Final score',
    statBest: 'Sector record',
    statWave: 'Waves cleared / System',
    statKills: 'Destroyed / CR earned',
    btnRestart: 'PLAY AGAIN',

    touchBoost: 'BOOST',
    touchMissile: 'MISSILE',
    touchFire: 'FIRE',

    repairHullTitle: 'Full Hull Repair',
    repairHullNeeded: 'Restore +{hp} HP to maximum.',
    repairHullFull: 'Hull is at 100% integrity.',
    repairMaxHull: 'FULL',
    repairMissilesTitle: 'Refill Missile Bay',
    repairMissilesNeeded: 'Buy {n} missiles (dmg {dmg}, blast {r}m).',
    repairMissilesFull: 'Missile bay is full.',
    repairMaxMissiles: 'FULL',
    repairFleetTitle: 'Repair Entire Fleet',
    repairFleetNone: 'You have no ships in your fleet yet.',
    repairFleetNeeded: 'Repair all fleet ships (+{hp} HP).',
    repairFleetFull: 'All fleet ships are intact.',
    repairMaxNoFleet: 'NO FLEET',
    btnBuy: 'BUY — {cost} CR',
    btnUpgrade: 'UPGRADE — {cost} CR',
    btnMaxLevel: 'MAX LEVEL',
    lvlLabel: 'Lv. {lvl}/5',
    fleetTitle: 'FLEET ROSTER ({n}/6)',
    tacticAttackBtn: 'TACTIC [G]: ATTACK (Free hunt)',
    tacticDefendBtn: 'TACTIC [G]: DEFEND (Escort & focus target)',
    btnFleetFull: 'FLEET FULL (6/6)',
    btnHire: 'HIRE — {cost} CR',
    hyperEquipTitle: 'HYPER-EQUIPMENT & FUEL',
    hyperSystemsTitle: 'STAR SYSTEMS (JUMP)',
    tagSpecial: 'SPECIAL',
    tagMax: 'MAX',
    tagInstalled: 'INSTALLED',
    tagHave: 'HAVE: {n}',
    hyperCoreMaxTitle: 'Singularity Core Mk.III',
    hyperCoreMaxDesc: 'All 4 star systems in the galaxy are unlocked!',
    hyperCellTitle: 'Hypercell (Fuel)',
    hyperCellDesc: 'Consumes 1 cell per hyperjump. Your entire fleet jumps with you.',
    btnNeedCore: 'HYPERCORE REQUIRED',
    btnBuyCell: 'BUY +1 — 60 CR',
    tagHere: 'YOU ARE HERE',
    tagOpen: 'AVAILABLE',
    tagNeedMk: 'NEED Mk.{n}',
    btnCurrentSys: 'CURRENT SYSTEM',
    btnFinishWave: 'CLEAR WAVE TO JUMP',
    btnNeedCoreMk: 'REQUIRES HYPERCORE Mk.{n}',
    btnNoCells: 'NO HYPERCELLS',
    btnJump: 'HYPERJUMP (1 CELL)',
    sysStatsLine: '<b>{lvl}</b> • Enemies: x{hp} HP • Coins: x{cr} CR<br>{desc}',

    dockLocked: 'COMBAT: DOCK AT {name} AFTER WAVE',
    dockReady: '[E] DOCK: {name}',
    bannerArrivalTitle: 'SYSTEM: {name}',
    bannerArrivalSub: '{lvl} • ENEMIES x{hp} HP • REWARDS x{cr} CR • [N] NEXT WAVE',
    bannerWaveTitle: 'WAVE {n}',
    bannerWaveBoss: 'WAVE {n} — HEAVY CRUISER!',
    bannerWaveSub: '{sys} • DESTROY ALL TARGETS',
    bannerClearTitle: 'WAVE {n} CLEARED!',
    bannerClearSub: 'FREE FLIGHT: FLY TO PLANETS OR [N] FOR NEXT WAVE',
    reinforcements: 'CRUISER CALLED REINFORCEMENTS!',
    missileDropMany: '+{n} MISSILES',
    missileDropOne: '+1 MISSILE',
    aegisHeal: 'AEGIS: +SHIELD/HP',
    missileIntercepted: 'MISSILE INTERCEPTED!',
    allyDestroyed: '{name} DESTROYED!',
    fleetTacticToast: 'FLEET: {mode}',
    tacticAttackShort: 'ATTACK',
    tacticDefendShort: 'DEFEND',
    savedToast: 'GAME SAVED',
    loadedToast: 'SAVE LOADED',
    noSaveToast: 'NO SAVE FOUND',
    warpText: 'HYPERJUMP...',
    hudCredits: 'CREDITS: {n} CR',
    hudSystem: 'SYSTEM: {name}',
    hudWave: 'WAVE {n} • ENEMIES: {c}',
    hudFreeFlight: 'FREE FLIGHT • [N] WAVE {n}',
    hudClickLock: 'CLICK TO LOCK MOUSE',
    hudFleet: 'FLEET ({n}/6) [G:{mode}]',
    hudBossBar: 'CRUISER {hp}/{max} HP{sh}',
    hudBossShield: ' • SHLD {sh}',
    hudLockShield: ' +{sh}S',
    hudIncomingMissile: '▲ MISSILE INCOMING! ▲',
    hudHull: 'HULL {n}',
    hudShield: 'SHIELD {n}',
    hudLaser: 'LASER',
    hudOverheat: 'OVERHEAT!',
    hudBoost: 'BOOST',
    hudMissiles: 'MISSILES [F]: {cur}/{max}{cd}',
    distUnit: 'm',
    secUnit: 's',
    enemyLabels: {
      scout: 'SCOUT',
      interceptor: 'INTERCEPTOR',
      assault: 'ASSAULT',
      boss: 'CRUISER (BOSS)'
    },
    locale: 'en-US'
  },
  ru: {
    pageTitle: 'ЗВЁЗДНЫЙ ПИКСЕЛЬ 3D',
    btnMap: 'КАРТА [J]',
    btnMapTitle: 'Звёздная карта (J)',
    btnCrtOn: 'CRT: ВКЛ',
    btnCrtOff: 'CRT: ВЫКЛ',
    btnCrtTitle: 'Переключить CRT-фильтр (C)',
    btnSoundOn: 'ЗВУК: ВКЛ',
    btnSoundOff: 'ЗВУК: ВЫКЛ',
    btnSoundTitle: 'Вкл/выкл звук (M)',
    btnPause: 'ПАУЗА',
    btnPauseTitle: 'Пауза (P / Esc)',
    btnSaveTop: 'СОХР. [K]',
    btnSaveTitle: 'Сохранить игру (K)',
    btnLang: 'ЯЗЫК: RU',
    btnLangTitle: 'Сменить язык (EN / RU)',
    btnMods: 'МОДЫ',
    btnModsTitle: 'Менеджер Lua-модов',
    modsTitle: 'МЕНЕДЖЕР LUA-МОДОВ',
    modsSubtitle: 'Встроенная песочница Lua (совместимо с 5.x) • Работает офлайн и с файлами .lua',
    btnModImport: 'ЗАГРУЗИТЬ .LUA',
    btnModNew: 'НОВЫЙ МОД',
    btnModReload: 'ПЕРЕЗАГРУЗИТЬ',
    btnModClose: 'ЗАКРЫТЬ',
    btnModApply: 'СОХРАНИТЬ И ПРИМЕНИТЬ',
    btnModDelete: 'УДАЛИТЬ',
    btnModClearLog: 'ОЧИСТИТЬ ЛОГ',
    modsListTitle: 'УСТАНОВЛЕННЫЕ МОДЫ',
    modsEditorTitle: 'РЕДАКТОР LUA-КОДА',
    modsConsoleTitle: 'КОНСОЛЬ МОДОВ',
    modsEmptyList: 'Моды не установлены.',
    modsSelectHint: 'Выберите или создайте мод для редактирования.',
    modsNamePlaceholder: 'my_mod.lua',
    modsActiveCount: 'АКТИВНО: {n}',
    modLoadedLog: 'загружен успешно',
    modStatusOn: 'ВКЛ',
    modStatusOff: 'ВЫКЛ',
    modStatusErr: 'ОШИБКА',
    modsApiHint: 'Хуки: on_load, on_game_start, on_update(dt), on_wave_start(w,sys), on_wave_clear(w,sys), on_enemy_spawn(e), on_enemy_kill(type,pts,cr), on_laser_fire(dmg,n), on_missile_fire(dmg,r), on_dock(pid,sys), on_render() • API: game.add_credits, game.get_player, game.set_player, game.spawn_enemy, game.hire_ally, game.toast, game.draw_text, game.on',

    startTitle: 'ЗВЁЗДНЫЙ ПИКСЕЛЬ 3D',
    startSubtitle: 'Космический 3D-экшен • Флот союзников • 4 Звёздные системы',
    startIntro: 'Отбейте <b>Волну 1</b> (враги стали умнее и опаснее!), соберите монеты <b>CR</b> и переходите в <b>свободный полёт</b>. Летайте к 3D-планетам, качайте корабль и ракеты, нанимайте <b>боевой флот союзников</b> и купите <b>Квантовое Гипер-ядро</b> для прыжков в другие звёздные системы!',
    ctrlMouse: '<span class="key-badge">МЫШЬ / СТРЕЛКИ</span> Прицел и поворот',
    ctrlThrottle: '<span class="key-badge">W / S</span> (<span class="key-badge">Q</span> газ) Газ / тормоз',
    ctrlRoll: '<span class="key-badge">A / D</span> Наклон / крен корабля',
    ctrlBoost: '<span class="key-badge">SHIFT</span> Гипер-форсаж',
    ctrlLaser: '<span class="key-badge">ЛКМ / ПРОБЕЛ</span> Плазменные лазеры',
    ctrlMissile: '<span class="key-badge">ПКМ / F</span> Умная ракета (сплэш-урон)',
    ctrlDock: '<span class="key-badge">E</span> Стыковка с планетой (после волны)',
    ctrlWave: '<span class="key-badge">N</span> Следующая волна',
    ctrlFleet: '<span class="key-badge">G</span> Тактика флота (АТАКА/ЗАЩИТА)',
    ctrlMap: '<span class="key-badge">J</span> Звёздная карта систем',
    ctrlSave: '<span class="key-badge">K</span> Быстрое сохранение',
    ctrlPause: '<span class="key-badge">P / ESC</span> Пауза (<span class="key-badge">L</span> захват мыши)',
    btnStart: 'ЗАПУСК МИССИИ',
    btnContinue: 'ПРОДОЛЖИТЬ',
    startFoot: 'Во время полёта курсор скрыт и зафиксирован, а камера свободно вращается на 360° в любую сторону.',
    saveInfoFmt: 'Сохранение: {sys} • Волна {wave} • {cr} CR • {time}',

    pauseTitle: 'ПАУЗА',
    pauseSubtitle: 'Системы корабля в режиме ожидания',
    btnResume: 'ПРОДОЛЖИТЬ',
    btnSaveGame: 'СОХРАНИТЬ',
    btnLoadGame: 'ЗАГРУЗИТЬ',
    btnMenu: 'В МЕНЮ',

    pillHull: 'БРОНЯ:',
    pillShield: 'ЩИТ:',
    pillMissiles: 'РАКЕТЫ:',
    pillFleet: 'ФЛОТ:',
    pillCells: 'ЯЧЕЙКИ:',
    unitsShort: ' шт',
    balanceLabel: 'БАЛАНС МОНЕТ',
    tabRepair: 'РЕМОНТ',
    tabUpgrades: 'АПГРЕЙДЫ',
    tabFleet: 'ФЛОТ',
    tabHyper: 'ГИПЕРПРЫЖОК / СИСТЕМЫ',
    btnUndock: 'ВЗЛЕТЕТЬ В КОСМОС',
    btnNextContract: 'КОНТРАКТ: ВОЛНА {n}',
    btnNextContractBoss: 'КОНТРАКТ: ВОЛНА {n} (БОСС!)',

    mapTitle: 'ЗВЁЗДНАЯ КАРТА ГАЛАКТИКИ',
    mapCellsLabel: 'ГИПЕР-ЯЧЕЙКИ',
    mapFoot: 'Купить Гипер-ядро и ячейки можно в ангаре любой планеты (вкладка «ГИПЕРПРЫЖОК»).',
    btnCloseMap: 'ЗАКРЫТЬ КАРТУ [J]',
    mapCoreLabel: 'Гипер-ядро: {name}',
    coreNames: [
      'НЕ УСТАНОВЛЕНО (купите в ангаре)',
      'Квантовое Гипер-ядро Mk.I',
      'Стабилизатор Ядра Mk.II',
      'Сингуляр-ядро Mk.III'
    ],

    goTitle: 'КОРАБЛЬ УНИЧТОЖЕН',
    goSubtitle: 'Миссия прервана • Отчёт телеметрии',
    statScore: 'Итоговый счёт',
    statBest: 'Рекорд сектора',
    statWave: 'Пройдено волн / Система',
    statKills: 'Сбито / Собрано CR',
    btnRestart: 'ИГРАТЬ СНОВА',

    touchBoost: 'ФОРС',
    touchMissile: 'РАКЕТА',
    touchFire: 'ОГОНЬ',

    repairHullTitle: 'Полный ремонт корпуса',
    repairHullNeeded: 'Восстановить +{hp} HP до максимума.',
    repairHullFull: 'Корпус полностью цел.',
    repairMaxHull: 'ЦЕЛ',
    repairMissilesTitle: 'Пополнить боезапас ракет',
    repairMissilesNeeded: 'Докупить {n} ракет (урон {dmg}, взрыв {r}м).',
    repairMissilesFull: 'Боекомплект полон.',
    repairMaxMissiles: 'ПОЛОН',
    repairFleetTitle: 'Ремонт всего флота',
    repairFleetNone: 'У вас пока нет кораблей во флоте.',
    repairFleetNeeded: 'Починить все корабли флота (+{hp} HP).',
    repairFleetFull: 'Все корабли флота целы.',
    repairMaxNoFleet: 'НЕТ ФЛОТА',
    btnBuy: 'КУПИТЬ — {cost} CR',
    btnUpgrade: 'УЛУЧШИТЬ — {cost} CR',
    btnMaxLevel: 'МАКС. УРОВЕНЬ',
    lvlLabel: 'Ур. {lvl}/5',
    fleetTitle: 'СОСТАВ ФЛОТА ({n}/6)',
    tacticAttackBtn: 'ТАКТИКА [G]: АТАКА (Свободная охота)',
    tacticDefendBtn: 'ТАКТИКА [G]: ЗАЩИТА (Эскорт и фокус цели)',
    btnFleetFull: 'ФЛОТ ПОЛОН (6/6)',
    btnHire: 'НАНЯТЬ — {cost} CR',
    hyperEquipTitle: 'ГИПЕР-ОБОРУДОВАНИЕ И ТОПЛИВО',
    hyperSystemsTitle: 'ЗВЁЗДНЫЕ СИСТЕМЫ (ПРЫЖОК)',
    tagSpecial: 'ОСОБЫЙ ЭЛЕМЕНТ',
    tagMax: 'МАКСИМУМ',
    tagInstalled: 'УСТАНОВЛЕНО',
    tagHave: 'ЕСТЬ: {n} шт',
    hyperCoreMaxTitle: 'Сингуляр-ядро Mk.III',
    hyperCoreMaxDesc: 'Открыты все 4 звёздные системы галактики!',
    hyperCellTitle: 'Гипер-ячейка (Топливо)',
    hyperCellDesc: 'Расходует 1 ячейку на гиперпрыжок. Весь ваш флот прыгает вместе с вами.',
    btnNeedCore: 'НУЖНО ГИПЕР-ЯДРО',
    btnBuyCell: 'КУПИТЬ +1 ШТ — 60 CR',
    tagHere: 'ВЫ ЗДЕСЬ',
    tagOpen: 'ДОСТУПНА',
    tagNeedMk: 'НУЖНО Mk.{n}',
    btnCurrentSys: 'ТЕКУЩАЯ СИСТЕМА',
    btnFinishWave: 'ЗАКОНЧИТЕ ВОЛНУ ДЛЯ ПРЫЖКА',
    btnNeedCoreMk: 'ТРЕБУЕТСЯ ГИПЕР-ЯДРО Mk.{n}',
    btnNoCells: 'НЕТ ГИПЕР-ЯЧЕЕК',
    btnJump: 'ГИПЕРПРЫЖОК (1 ЯЧЕЙКА)',
    sysStatsLine: '<b>{lvl}</b> • Враги: x{hp} HP • Монеты: x{cr} CR<br>{desc}',

    dockLocked: 'БОЙ: СТЫКОВКА С {name} ПОСЛЕ ВОЛНЫ',
    dockReady: '[E] СТЫКОВКА: {name}',
    bannerArrivalTitle: 'СИСТЕМА: {name}',
    bannerArrivalSub: '{lvl} • ВРАГИ x{hp} HP • НАГРАДЫ x{cr} CR • [N] НОВАЯ ВОЛНА',
    bannerWaveTitle: 'ВОЛНА {n}',
    bannerWaveBoss: 'ВОЛНА {n} — ТЯЖЁЛЫЙ КРЕЙСЕР!',
    bannerWaveSub: '{sys} • УНИЧТОЖЬТЕ ВСЕ ЦЕЛИ',
    bannerClearTitle: 'ВОЛНА {n} ЗАЧИЩЕНА!',
    bannerClearSub: 'СВОБОДНЫЙ ПОЛЁТ: ЛЕТИТЕ К ПЛАНЕТАМ ИЛИ [N] ДЛЯ НОВОЙ ВОЛНЫ',
    reinforcements: 'КРЕЙСЕР ВЫЗВАЛ ПОДКРЕПЛЕНИЕ!',
    missileDropMany: '+{n} РАКЕТЫ',
    missileDropOne: '+1 РАКЕТА',
    aegisHeal: 'ЭГИДА: +ЩИТ/HP',
    missileIntercepted: 'РАКЕТА СБИТА!',
    allyDestroyed: '{name} УНИЧТОЖЕН!',
    fleetTacticToast: 'ФЛОТ: {mode}',
    tacticAttackShort: 'АТАКА',
    tacticDefendShort: 'ЗАЩИТА',
    savedToast: 'ИГРА СОХРАНЕНА',
    loadedToast: 'СОХРАНЕНИЕ ЗАГРУЖЕНО',
    noSaveToast: 'НЕТ СОХРАНЕНИЯ',
    warpText: 'ГИПЕРПРЫЖОК...',
    hudCredits: 'МОНЕТЫ: {n} CR',
    hudSystem: 'СИСТЕМА: {name}',
    hudWave: 'ВОЛНА {n} • ВРАГОВ: {c}',
    hudFreeFlight: 'СВОБОДНЫЙ ПОЛЁТ • [N] ВОЛНА {n}',
    hudClickLock: 'КЛИК — ЗАФИКСИРОВАТЬ МЫШЬ',
    hudFleet: 'ФЛОТ ({n}/6) [G:{mode}]',
    hudBossBar: 'КРЕЙСЕР {hp}/{max} HP{sh}',
    hudBossShield: ' • ЩИТ {sh}',
    hudLockShield: ' +{sh}Щ',
    hudIncomingMissile: '▲ РАКЕТНАЯ АТАКА! ▲',
    hudHull: 'БРОНЯ {n}',
    hudShield: 'ЩИТ {n}',
    hudLaser: 'ЛАЗЕР',
    hudOverheat: 'ПЕРЕГРЕВ!',
    hudBoost: 'ФОРСАЖ',
    hudMissiles: 'РАКЕТЫ [F]: {cur}/{max}{cd}',
    distUnit: 'м',
    secUnit: 'с',
    enemyLabels: {
      scout: 'РАЗВЕДЧИК',
      interceptor: 'ПЕРЕХВАТЧИК',
      assault: 'ШТУРМОВИК',
      boss: 'КРЕЙСЕР (БОСС)'
    },
    locale: 'ru-RU'
  }
};

function t(key, params) {
  const dict = I18N[currentLang] || I18N.en;
  let str = dict[key];
  if (str === undefined) str = I18N.en[key];
  if (typeof str !== 'string') return str !== undefined ? str : key;
  if (params) {
    for (const k in params) {
      str = str.replaceAll(`{${k}}`, String(params[k]));
    }
  }
  return str;
}

function loc(val) {
  if (val && typeof val === 'object' && ('en' in val || 'ru' in val)) {
    return val[currentLang] || val.en || val.ru || '';
  }
  return val || '';
}

function setLanguage(lang) {
  currentLang = lang === 'ru' ? 'ru' : 'en';
  localStorage.setItem(LANG_STORAGE_KEY, currentLang);
  applyLanguageToDOM();
  if (typeof refreshSaveButtons === 'function') refreshSaveButtons();
  if (gameState === 'HANGAR' && dockedPlanet && typeof renderHangarUI === 'function') renderHangarUI();
  if (gameState === 'STARMAP' && typeof refreshStarMapUI === 'function') refreshStarMapUI();
  if (gameState === 'GAMEOVER' && typeof refreshGameOverStats === 'function') refreshGameOverStats();
  if (gameState === 'MODS' && typeof renderModsModalUI === 'function') renderModsModalUI();
  needsStaticRender = true;
}

function toggleLanguage() {
  setLanguage(currentLang === 'en' ? 'ru' : 'en');
}

function applyLanguageToDOM() {
  document.documentElement.lang = currentLang;
  document.title = t('pageTitle');

  const setText = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.textContent = t(key);
  };
  const setHtml = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = t(key);
  };
  const setTitle = (id, key) => {
    const el = document.getElementById(id);
    if (el) el.title = t(key);
  };

  setText('btn-starmap', 'btnMap');
  setTitle('btn-starmap', 'btnMapTitle');
  setText('btn-crt', crtEnabled ? 'btnCrtOn' : 'btnCrtOff');
  setTitle('btn-crt', 'btnCrtTitle');
  setText('btn-sound', soundEnabled ? 'btnSoundOn' : 'btnSoundOff');
  setTitle('btn-sound', 'btnSoundTitle');
  setText('btn-pause', 'btnPause');
  setTitle('btn-pause', 'btnPauseTitle');
  setText('btn-save', 'btnSaveTop');
  setTitle('btn-save', 'btnSaveTitle');
  setText('btn-lang', 'btnLang');
  setTitle('btn-lang', 'btnLangTitle');
  setText('btn-mods', 'btnMods');
  setTitle('btn-mods', 'btnModsTitle');

  setText('mods-title', 'modsTitle');
  setText('mods-subtitle', 'modsSubtitle');
  setText('btn-mod-import', 'btnModImport');
  setText('btn-mod-new', 'btnModNew');
  setText('btn-mod-reload', 'btnModReload');
  setText('btn-close-mods', 'btnModClose');
  setText('btn-mod-apply', 'btnModApply');
  setText('btn-mod-delete', 'btnModDelete');
  setText('btn-mod-clear-log', 'btnModClearLog');
  setText('mods-list-title', 'modsListTitle');
  setText('mods-editor-title', 'modsEditorTitle');
  setText('mods-console-title', 'modsConsoleTitle');
  setText('mods-api-hint', 'modsApiHint');
  const modNameInput = document.getElementById('mod-name-input');
  if (modNameInput) modNameInput.placeholder = t('modsNamePlaceholder');

  setText('start-title', 'startTitle');
  setText('start-subtitle', 'startSubtitle');
  setHtml('start-intro', 'startIntro');
  setHtml('ctrl-mouse', 'ctrlMouse');
  setHtml('ctrl-throttle', 'ctrlThrottle');
  setHtml('ctrl-roll', 'ctrlRoll');
  setHtml('ctrl-boost', 'ctrlBoost');
  setHtml('ctrl-laser', 'ctrlLaser');
  setHtml('ctrl-missile', 'ctrlMissile');
  setHtml('ctrl-dock', 'ctrlDock');
  setHtml('ctrl-wave', 'ctrlWave');
  setHtml('ctrl-fleet', 'ctrlFleet');
  setHtml('ctrl-map', 'ctrlMap');
  setHtml('ctrl-save', 'ctrlSave');
  setHtml('ctrl-pause', 'ctrlPause');
  setText('btn-start', 'btnStart');
  setText('btn-continue', 'btnContinue');
  setText('start-foot', 'startFoot');

  setText('pause-title', 'pauseTitle');
  setText('pause-subtitle', 'pauseSubtitle');
  setText('btn-resume', 'btnResume');
  setText('btn-pause-save', 'btnSaveGame');
  setText('btn-pause-load', 'btnLoadGame');
  setText('btn-menu', 'btnMenu');

  setText('lbl-hull', 'pillHull');
  setText('lbl-shield', 'pillShield');
  setText('lbl-missiles', 'pillMissiles');
  setText('lbl-fleet', 'pillFleet');
  setText('lbl-cells', 'pillCells');
  setText('hangar-balance-label', 'balanceLabel');
  setText('tab-repair', 'tabRepair');
  setText('tab-upgrades', 'tabUpgrades');
  setText('tab-fleet', 'tabFleet');
  setText('tab-hyper', 'tabHyper');
  setText('btn-undock', 'btnUndock');
  setText('btn-hangar-save', 'btnSaveGame');

  setText('map-title', 'mapTitle');
  setText('map-cells-label', 'mapCellsLabel');
  setText('map-foot', 'mapFoot');
  setText('btn-close-map', 'btnCloseMap');

  setText('go-title', 'goTitle');
  setText('go-subtitle', 'goSubtitle');
  setText('lbl-stat-score', 'statScore');
  setText('lbl-stat-best', 'statBest');
  setText('lbl-stat-wave', 'statWave');
  setText('lbl-stat-kills', 'statKills');
  setText('btn-restart', 'btnRestart');

  setText('t-boost', 'touchBoost');
  setText('t-missile', 'touchMissile');
  setText('t-fire', 'touchFire');
}
