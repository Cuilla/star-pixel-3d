'use strict';

const STAR_SYSTEMS = [
  {
    id: 0,
    name: 'Альфа-Центавра',
    levelLabel: 'Уровень I',
    hpMult: 1.0,
    crMult: 1.0,
    reqCore: 0,
    bgCol: '#03050e',
    nebulaA: 'rgba(30, 70, 160, 0.22)',
    nebulaB: 'rgba(65, 35, 130, 0.16)',
    astColor: [130, 125, 118],
    hasBlackHole: false,
    desc: 'Классический сектор с умеренной угрозой и тремя торговыми планетами.',
    planets: [
      { id: 'terra', name: 'ТЕРРА-НОВА', bonusText: 'Скидка -15% на ремонт (корпус/ракеты/флот) и броню', discounts: ['repair', 'hull'], x: -920, y: 120, z: 1320, radius: 135, hudColor: '#4dff88', emblemBg: 'radial-gradient(circle at 35% 35%, #5effa0, #1f8a9c 60%, #0d3252)', cMain: [48, 175, 130], cAcc: [52, 130, 210], ring: false },
      { id: 'vulcan', name: 'ВУЛКАН-IV', bonusText: 'Скидка -15% на лазеры, ракеты и флот', discounts: ['laser', 'missile', 'fleet'], x: 1320, y: -140, z: 1120, radius: 145, hudColor: '#ff7b3b', emblemBg: 'radial-gradient(circle at 35% 35%, #ffb84d, #d94326 60%, #4d100a)', cMain: [215, 78, 38], cAcc: [245, 145, 45], ring: false },
      { id: 'azuria', name: 'АЗУРИЯ-IX', bonusText: 'Скидка -15% на щиты, двигатели и магнит', discounts: ['shield', 'engine', 'magnet'], x: 160, y: 230, z: -1800, radius: 140, hudColor: '#38f3ff', emblemBg: 'radial-gradient(circle at 35% 35%, #7df9ff, #7e4dff 60%, #1c104a)', cMain: [65, 200, 235], cAcc: [140, 85, 235], ring: true, ringCol: [190, 230, 255] }
    ]
  },
  {
    id: 1,
    name: 'Багровый Разлом',
    levelLabel: 'Уровень II',
    hpMult: 1.5,
    crMult: 1.7,
    reqCore: 1,
    bgCol: '#12040a',
    nebulaA: 'rgba(190, 35, 65, 0.26)',
    nebulaB: 'rgba(130, 25, 110, 0.2)',
    astColor: [185, 95, 70],
    hasBlackHole: false,
    desc: 'Багрово-фиолетовая туманность и огненные астероиды. Враги x1.5 HP, монеты x1.7.',
    planets: [
      { id: 'ares', name: 'АРЕС-ПРАЙМ', bonusText: 'Скидка -15% на лазеры, ракеты и охлаждение', discounts: ['laser', 'missile', 'cooling'], x: -1050, y: -100, z: 1250, radius: 145, hudColor: '#ff4d6d', emblemBg: 'radial-gradient(circle at 35% 35%, #ff8598, #b81d3d 60%, #3d0815)', cMain: [205, 50, 70], cAcc: [245, 115, 60], ring: false },
      { id: 'onyx', name: 'ОНИКС-7', bonusText: 'Скидка -15% на броню и ремонт (корпус/ракеты/флот)', discounts: ['hull', 'repair'], x: 1280, y: 180, z: 1050, radius: 135, hudColor: '#ffbe3b', emblemBg: 'radial-gradient(circle at 35% 35%, #ffd275, #704a2b 60%, #1f140d)', cMain: [95, 85, 105], cAcc: [215, 165, 65], ring: true, ringCol: [245, 190, 95] },
      { id: 'crimson', name: 'КРИМСОН-ДОК', bonusText: 'Скидка -15% на найм флота и ремонт/ракеты', discounts: ['fleet', 'repair'], x: 80, y: -220, z: -1750, radius: 140, hudColor: '#ff6bff', emblemBg: 'radial-gradient(circle at 35% 35%, #ff9eff, #8c28a8 60%, #2b0938)', cMain: [165, 45, 130], cAcc: [235, 85, 155], ring: false }
    ]
  },
  {
    id: 2,
    name: 'Ледяной Предел Криоса',
    levelLabel: 'Уровень III',
    hpMult: 2.2,
    crMult: 2.5,
    reqCore: 2,
    bgCol: '#020e12',
    nebulaA: 'rgba(30, 210, 195, 0.24)',
    nebulaB: 'rgba(40, 150, 220, 0.18)',
    astColor: [130, 220, 240],
    hasBlackHole: false,
    desc: 'Северное сияние космоса и ледяные астероиды. Требуется Гипер-ядро Mk.II.',
    planets: [
      { id: 'glacius', name: 'ГЛАЦИУС', bonusText: 'Скидка -15% на охлаждение и щиты', discounts: ['cooling', 'shield'], x: -980, y: 190, z: 1300, radius: 145, hudColor: '#38f3ff', emblemBg: 'radial-gradient(circle at 35% 35%, #b8ffff, #249ec7 60%, #0a3147)', cMain: [110, 225, 245], cAcc: [200, 248, 255], ring: true, ringCol: [160, 245, 255] },
      { id: 'etheria', name: 'ЭФИРИЯ', bonusText: 'Скидка -15% на двигатели и магнит', discounts: ['engine', 'magnet'], x: 1340, y: -150, z: 1180, radius: 140, hudColor: '#4dff88', emblemBg: 'radial-gradient(circle at 35% 35%, #a8ffcb, #1ca673 60%, #073828)', cMain: [55, 205, 165], cAcc: [110, 245, 215], ring: false },
      { id: 'outpost0', name: 'АВАНПОСТ НОЛЬ', bonusText: 'Скидка -15% на флот, ракеты и ремонт', discounts: ['fleet', 'missile', 'repair'], x: -120, y: -180, z: -1820, radius: 130, hudColor: '#80d8ff', emblemBg: 'radial-gradient(circle at 35% 35%, #d6f0ff, #4c6d8a 60%, #162230)', cMain: [135, 165, 195], cAcc: [75, 200, 235], ring: false }
    ]
  },
  {
    id: 3,
    name: 'Ядро Сингулярности',
    levelLabel: 'Уровень IV',
    hpMult: 3.2,
    crMult: 3.8,
    reqCore: 3,
    bgCol: '#090312',
    nebulaA: 'rgba(170, 70, 255, 0.25)',
    nebulaB: 'rgba(255, 185, 50, 0.18)',
    astColor: [185, 145, 215],
    hasBlackHole: true,
    desc: 'Опаснейший сектор у Чёрной Дыры! Враги x3.2 HP, награды x3.8 CR. Требуется Mk.III.',
    planets: [
      { id: 'chronos', name: 'ХРОНОС-ОМЕГА', bonusText: 'Скидка -15% на лазеры, ракеты и флот', discounts: ['laser', 'missile', 'fleet'], x: -1100, y: 150, z: 1280, radius: 145, hudColor: '#ffd740', emblemBg: 'radial-gradient(circle at 35% 35%, #fff0a8, #c78b1c 60%, #422805)', cMain: [225, 175, 55], cAcc: [155, 75, 225], ring: true, ringCol: [255, 215, 100] },
      { id: 'titan', name: 'ТРОН ТИТАНА', bonusText: 'Скидка -15% на броню и щиты', discounts: ['hull', 'shield'], x: 1380, y: -120, z: 1120, radius: 150, hudColor: '#c85cff', emblemBg: 'radial-gradient(circle at 35% 35%, #e5a8ff, #7e2ec7 60%, #240842)', cMain: [145, 65, 215], cAcc: [235, 145, 255], ring: false },
      { id: 'singular', name: 'СИНГУЛЯР-IX', bonusText: 'Скидка -15% на ремонт (корпус/ракеты/флот) и охлаждение', discounts: ['repair', 'cooling'], x: 120, y: 240, z: -1850, radius: 140, hudColor: '#ff7b3b', emblemBg: 'radial-gradient(circle at 35% 35%, #ffb87a, #b83b25 60%, #300a08)', cMain: [95, 45, 135], cAcc: [255, 165, 55], ring: true, ringCol: [255, 140, 65] }
    ]
  }
];

const UPGRADE_DEFS = [
  { id: 'laser', name: 'Урон лазеров', desc: (l) => `Урон: ${18 + (l - 1) * 9} • Залп: ${l >= 4 ? '3 луча' : '2 луча'}`, baseCost: 90, stepCost: 85 },
  { id: 'missile', name: 'Ракетная система', desc: (l) => `Урон: ${220 + (l - 1) * 115} • Взрыв: ${55 + (l - 1) * 18}м • Запас: ${6 + (l - 1) * 2}`, baseCost: 85, stepCost: 80 },
  { id: 'hull', name: 'Броня корпуса', desc: (l) => `Макс. HP корпуса: ${120 + (l - 1) * 45}`, baseCost: 80, stepCost: 75 },
  { id: 'shield', name: 'Щиты и регенерация', desc: (l) => `Макс. щит: ${110 + (l - 1) * 40} • Реген: ${11 + (l - 1) * 4}/с`, baseCost: 85, stepCost: 80 },
  { id: 'engine', name: 'Двигатели и форсаж', desc: (l) => `Форсаж: ${215 + (l - 1) * 45} м/с • Запас: ${100 + (l - 1) * 25}`, baseCost: 70, stepCost: 65 },
  { id: 'cooling', name: 'Охлаждение пушек', desc: (l) => `Остывание: +${(l - 1) * 28}% • Расход энергии: -${(l - 1) * 12}%`, baseCost: 75, stepCost: 70 },
  { id: 'magnet', name: 'Грави-магнит и CR', desc: (l) => `Радиус: ${105 + (l - 1) * 55}м • Бонус монет: +${(l - 1) * 15}%`, baseCost: 65, stepCost: 65 }
];

const FLEET_DEFS = [
  {
    id: 'falcon',
    name: 'Перехватчик «Сокол»',
    short: 'Сокол',
    cost: 180,
    hp: 220,
    speed: 98,
    damage: 16,
    fireRate: 0.45,
    radius: 12,
    mesh: MESH_ALLY_FALCON,
    desc: 'Быстрый истребитель (220 HP). Скорострельные бирюзовые лазеры, отлично преследует врагов.'
  },
  {
    id: 'thunder',
    name: 'Корвет «Гром»',
    short: 'Гром',
    cost: 340,
    hp: 450,
    speed: 74,
    damage: 32,
    fireRate: 0.85,
    hasMissiles: true,
    radius: 16,
    mesh: MESH_ALLY_THUNDER,
    desc: 'Тяжёлый боевой корвет (450 HP). Мощная плазма и самонаводящиеся ракеты, принимает огонь на себя.'
  },
  {
    id: 'aegis',
    name: 'Фрегат «Эгида»',
    short: 'Эгида',
    cost: 420,
    hp: 350,
    speed: 82,
    damage: 20,
    fireRate: 0.75,
    healer: true,
    radius: 15,
    mesh: MESH_ALLY_AEGIS,
    desc: 'Корабль поддержки (350 HP). Ведёт огонь и каждые 4с восстанавливает щиты/броню вам и флоту!'
  }
];

const CORE_DEFS = [
  { title: 'Квантовое Гипер-ядро Mk.I', cost: 320, desc: 'Открывает гиперпрыжки в Систему II («Багровый Разлом»). +2 Гипер-ячейки в подарок!' },
  { title: 'Стабилизатор Ядра Mk.II', cost: 650, desc: 'Усиливает ядро для прыжка в Систему III («Ледяной Предел Криоса»). +1 ячейка.' },
  { title: 'Сингуляр-ядро Mk.III', cost: 1100, desc: 'Открывает доступ в Систему IV («Ядро Сингулярности»). +1 ячейка.' }
];
