'use strict';

const PLANET_SCENE_THEMES = {
  terra:    { border: '#4dff88', glow: 'rgba(77, 255, 136, 0.28)',  tag: { en: 'GREEN BIODOME • ORBITAL DOCK', ru: 'ЗЕЛЁНЫЙ БИОКУПОЛ • ОРБИТАЛЬНЫЙ ДОК' } },
  vulcan:   { border: '#ff7b3b', glow: 'rgba(255, 123, 59, 0.28)',  tag: { en: 'VOLCANIC CALDERA • SMELTER DOCK', ru: 'ВУЛКАНИЧЕСКАЯ КАЛЬДЕРА • ПЛАВИЛЬНЫЙ ДОК' } },
  azuria:   { border: '#38f3ff', glow: 'rgba(56, 243, 255, 0.28)',  tag: { en: 'CRYSTAL HORIZON • RING PIER', ru: 'КРИСТАЛЬНЫЙ ГОРИЗОНТ • КОЛЬЦЕВОЙ ПРИЧАЛ' } },
  ares:     { border: '#ff4d6d', glow: 'rgba(255, 77, 109, 0.28)',  tag: { en: 'RED CANYONS • MILITARY SHIPYARD', ru: 'КРАСНЫЕ КАНЬОНЫ • ВОЕННАЯ ВЕРФЬ' } },
  onyx:     { border: '#ffbe3b', glow: 'rgba(255, 190, 59, 0.28)',  tag: { en: 'ASTEROID FOUNDRY • GOLD BERTH', ru: 'АСТЕРОИДНЫЙ ЗАВОД • ЗОЛОТОЙ ПРИЧАЛ' } },
  crimson:  { border: '#ff6bff', glow: 'rgba(255, 107, 255, 0.28)', tag: { en: 'NEON COMPLEX • NIGHT DOCK', ru: 'НЕОНОВЫЙ КОМПЛЕКС • НОЧНОЙ ДОК' } },
  glacius:  { border: '#38f3ff', glow: 'rgba(56, 243, 255, 0.30)',  tag: { en: 'GLACIAL PEAKS • POLAR STATION', ru: 'ЛЕДЯНЫЕ ПИКИ • ПОЛЯРНАЯ СТАНЦИЯ' } },
  etheria:  { border: '#4dff88', glow: 'rgba(77, 255, 136, 0.26)',  tag: { en: 'FLOATING ISLES • BIO-TERMINAL', ru: 'ПАРЯЩИЕ ОСТРОВА • БИО-ТЕРМИНАЛ' } },
  outpost0: { border: '#80d8ff', glow: 'rgba(128, 216, 255, 0.28)', tag: { en: 'ARCTIC PLATFORM • OUTPOST 0', ru: 'АРКТИЧЕСКАЯ ПЛАТФОРМА • АВАНПОСТ 0' } },
  chronos:  { border: '#ffd740', glow: 'rgba(255, 215, 64, 0.30)',  tag: { en: 'GOLDEN RINGS • CHRONO CITADEL', ru: 'ЗОЛОТЫЕ КОЛЬЦА • ХРОНО-ЦИТАДЕЛЬ' } },
  titan:    { border: '#c85cff', glow: 'rgba(200, 92, 255, 0.30)',  tag: { en: 'OBSIDIAN SPIRES • TITAN THRONE', ru: 'ОБСИДИАНОВЫЕ ШПИЛИ • ТРОН ТИТАНА' } },
  singular: { border: '#ff7b3b', glow: 'rgba(255, 123, 59, 0.32)',  tag: { en: 'EVENT HORIZON • SINGULAR STATION', ru: 'ГОРИЗОНТ СОБЫТИЙ • СТАНЦИЯ СИНГУЛЯР' } }
};

function getPlanetSceneTheme(planetId) {
  const th = PLANET_SCENE_THEMES[planetId];
  if (th) return { border: th.border, glow: th.glow, tag: loc(th.tag) };
  return {
    border: '#38f3ff',
    glow: 'rgba(56, 243, 255, 0.25)',
    tag: currentLang === 'ru' ? 'ОРБИТАЛЬНЫЙ АНГАР' : 'ORBITAL HANGAR'
  };
}

function drawSceneStars(sctx, w, h, seed, count, t, color) {
  for (let i = 0; i < count; i++) {
    const x = ((i * 97 + seed * 31) % w);
    const y = ((i * 53 + seed * 17) % Math.floor(h * 0.65));
    const blink = (Math.sin(t * 2.5 + i * 1.7) > 0.55) ? 2 : 1;
    sctx.fillStyle = color || (i % 4 === 0 ? '#a8ecff' : '#ffffff');
    sctx.fillRect(x, y, blink, 1);
  }
}

function drawHangarForegroundPad(sctx, w, h, lightColor, deckColor) {
  sctx.fillStyle = deckColor || '#0c1626';
  sctx.fillRect(0, h - 16, w, 16);
  sctx.fillStyle = '#1b2b44';
  sctx.fillRect(0, h - 16, w, 2);
  for (let x = 14; x < w; x += 28) {
    sctx.fillStyle = lightColor;
    sctx.fillRect(x, h - 12, 8, 2);
  }
  sctx.fillStyle = '#0a1220';
  sctx.beginPath();
  sctx.moveTo(0, 0); sctx.lineTo(26, 0); sctx.lineTo(10, h); sctx.lineTo(0, h);
  sctx.closePath();
  sctx.fill();
  sctx.beginPath();
  sctx.moveTo(w, 0); sctx.lineTo(w - 26, 0); sctx.lineTo(w - 10, h); sctx.lineTo(w, h);
  sctx.closePath();
  sctx.fill();
  sctx.strokeStyle = lightColor;
  sctx.globalAlpha = 0.45;
  sctx.lineWidth = 1;
  sctx.beginPath();
  sctx.moveTo(26, 0); sctx.lineTo(10, h);
  sctx.moveTo(w - 26, 0); sctx.lineTo(w - 10, h);
  sctx.stroke();
  sctx.globalAlpha = 1;
}

function drawMiniShip(sctx, x, y, color) {
  sctx.fillStyle = color;
  sctx.fillRect(x - 3, y, 6, 1);
  sctx.fillRect(x - 1, y - 1, 2, 3);
  sctx.fillStyle = '#ffffff';
  sctx.fillRect(x + 3, y, 2, 1);
}

function renderPlanetScene(planet, t) {
  const sceneCanvas = document.getElementById('planet-scene-canvas');
  if (!sceneCanvas || !planet) return;
  const sctx = sceneCanvas.getContext('2d');
  if (!sctx) return;
  const w = sceneCanvas.width;
  const h = sceneCanvas.height;
  sctx.imageSmoothingEnabled = false;
  sctx.clearRect(0, 0, w, h);

  const id = planet.id;
  if (id === 'terra') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#07223a');
    g.addColorStop(0.55, '#196984');
    g.addColorStop(1, '#1a7a5c');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 1, 24, t);

    sctx.fillStyle = '#d6ffe6';
    sctx.beginPath(); sctx.arc(w * 0.72, 26, 16, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = 'rgba(77,255,136,0.22)';
    sctx.beginPath(); sctx.arc(w * 0.72, 26, 28, 0, Math.PI * 2); sctx.fill();

    for (let i = 0; i < 4; i++) {
      const cx = ((i * 115 + t * (10 + i * 2)) % (w + 60)) - 30;
      const cy = 22 + (i % 2) * 16;
      sctx.fillStyle = 'rgba(225,255,245,0.26)';
      sctx.fillRect(Math.round(cx), cy, 42, 6);
      sctx.fillRect(Math.round(cx) + 8, cy - 4, 24, 4);
    }

    sctx.fillStyle = '#155c78';
    sctx.fillRect(0, 66, w, 38);
    sctx.fillStyle = '#0e4736';
    sctx.beginPath();
    sctx.moveTo(0, 74); sctx.lineTo(65, 50); sctx.lineTo(130, 68); sctx.lineTo(210, 48);
    sctx.lineTo(285, 64); sctx.lineTo(355, 52); sctx.lineTo(w, 72); sctx.lineTo(w, h); sctx.lineTo(0, h);
    sctx.closePath();
    sctx.fill();

    sctx.strokeStyle = 'rgba(130,255,205,0.45)';
    sctx.lineWidth = 2;
    sctx.beginPath(); sctx.arc(w * 0.34, h - 16, 62, Math.PI, 0); sctx.stroke();
    sctx.strokeStyle = 'rgba(130,255,205,0.22)';
    sctx.beginPath(); sctx.arc(w * 0.34, h - 16, 44, Math.PI, 0); sctx.stroke();

    drawMiniShip(sctx, Math.round((t * 36) % (w + 40)) - 20, 38, '#4dff88');
    drawHangarForegroundPad(sctx, w, h, '#4dff88', '#0a1c1b');
  } else if (id === 'vulcan') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#140505');
    g.addColorStop(0.5, '#59160c');
    g.addColorStop(1, '#c93c14');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);

    sctx.fillStyle = 'rgba(255,140,40,0.35)';
    sctx.beginPath(); sctx.arc(w * 0.5, 68, 70 + Math.sin(t * 3) * 4, 0, Math.PI * 2); sctx.fill();

    sctx.fillStyle = '#260b0a';
    sctx.beginPath();
    sctx.moveTo(0, h); sctx.lineTo(0, 56); sctx.lineTo(52, 30); sctx.lineTo(90, 62);
    sctx.lineTo(155, 24); sctx.lineTo(195, 58); sctx.lineTo(250, 18); sctx.lineTo(315, 54);
    sctx.lineTo(368, 28); sctx.lineTo(w, 60); sctx.lineTo(w, h);
    sctx.closePath();
    sctx.fill();

    const pulse = 0.8 + Math.sin(t * 4.5) * 0.2;
    sctx.fillStyle = `rgba(255, 165, 30, ${pulse})`;
    sctx.fillRect(0, 78, w, 16);
    sctx.fillStyle = '#ff5a1f';
    for (let x = 0; x < w; x += 22) {
      sctx.fillRect(x + Math.round(Math.sin(t * 2 + x) * 4), 82, 12, 4);
    }

    for (let i = 0; i < 24; i++) {
      const ex = (i * 47 + Math.sin(t * 1.4 + i) * 16) % w;
      const ey = h - 18 - ((t * (22 + (i % 5) * 6) + i * 19) % 86);
      sctx.fillStyle = i % 2 === 0 ? '#ffd24d' : '#ff6b2b';
      sctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
    }
    drawHangarForegroundPad(sctx, w, h, '#ff7b3b', '#1c0c0a');
  } else if (id === 'azuria') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#090624');
    g.addColorStop(0.55, '#2b1b70');
    g.addColorStop(1, '#1486b3');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 3, 40, t);

    sctx.save();
    sctx.translate(w * 0.52, 44);
    sctx.rotate(-0.26);
    sctx.strokeStyle = 'rgba(180,235,255,0.5)';
    sctx.lineWidth = 6;
    sctx.beginPath(); sctx.ellipse(0, 0, 145, 22, 0, Math.PI * 0.08, Math.PI * 0.92); sctx.stroke();
    sctx.restore();

    sctx.fillStyle = '#38f3ff';
    sctx.globalAlpha = 0.25;
    sctx.beginPath(); sctx.arc(w * 0.52, 42, 34, 0, Math.PI * 2); sctx.fill();
    sctx.globalAlpha = 1;
    sctx.fillStyle = '#5f3ad6';
    sctx.beginPath(); sctx.arc(w * 0.52, 42, 26, 0, Math.PI * 2); sctx.fill();

    for (let i = 0; i < 3; i++) {
      const yBase = 24 + i * 10;
      sctx.strokeStyle = i % 2 === 0 ? 'rgba(56,243,255,0.35)' : 'rgba(200,92,255,0.3)';
      sctx.lineWidth = 3;
      sctx.beginPath();
      for (let x = 0; x <= w; x += 20) {
        const y = yBase + Math.sin(x * 0.03 + t * 1.8 + i) * 7;
        if (x === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.stroke();
    }

    sctx.fillStyle = '#19355c';
    for (let x = 28; x < w; x += 62) {
      sctx.beginPath();
      sctx.moveTo(x, h); sctx.lineTo(x + 12, 54 - (x % 17)); sctx.lineTo(x + 24, h);
      sctx.closePath();
      sctx.fill();
      sctx.fillStyle = '#38f3ff';
      sctx.fillRect(x + 11, 56 - (x % 17), 2, 24);
      sctx.fillStyle = '#19355c';
    }
    drawHangarForegroundPad(sctx, w, h, '#38f3ff', '#0d152e');
  } else if (id === 'ares') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1e050b');
    g.addColorStop(0.55, '#6e1429');
    g.addColorStop(1, '#b8293b');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);

    sctx.fillStyle = '#2d0812';
    sctx.beginPath();
    sctx.moveTo(0, h); sctx.lineTo(0, 56); sctx.lineTo(68, 56); sctx.lineTo(80, 42); sctx.lineTo(148, 42);
    sctx.lineTo(160, 62); sctx.lineTo(240, 62); sctx.lineTo(254, 34); sctx.lineTo(350, 34);
    sctx.lineTo(362, 58); sctx.lineTo(w, 58); sctx.lineTo(w, h);
    sctx.closePath();
    sctx.fill();

    for (let i = 0; i < 2; i++) {
      const bx = i === 0 ? 110 : 310;
      const sway = Math.sin(t * 1.3 + i * 2) * 0.45;
      sctx.save();
      sctx.translate(bx, h - 16);
      sctx.rotate(sway);
      sctx.fillStyle = 'rgba(255,95,120,0.16)';
      sctx.beginPath(); sctx.moveTo(0, 0); sctx.lineTo(-18, -90); sctx.lineTo(18, -90); sctx.closePath(); sctx.fill();
      sctx.restore();
    }

    sctx.fillStyle = '#19080e';
    sctx.fillRect(72, 24, 6, 80); sctx.fillRect(72, 24, 34, 4);
    sctx.fillRect(280, 20, 6, 84); sctx.fillRect(250, 20, 36, 4);

    for (let i = 0; i < 16; i++) {
      const dx = (t * 95 + i * 33) % w;
      const dy = 20 + (i * 19) % 72;
      sctx.fillStyle = 'rgba(255,150,140,0.28)';
      sctx.fillRect(Math.round(dx), dy, 18, 1);
    }
    drawHangarForegroundPad(sctx, w, h, '#ff4d6d', '#1d0a12');
  } else if (id === 'onyx') {
    sctx.fillStyle = '#0f0c14';
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 5, 36, t, '#ffe0a3');

    sctx.save();
    sctx.translate(w * 0.65, 36);
    sctx.rotate(0.24);
    sctx.strokeStyle = '#ffbe3b';
    sctx.lineWidth = 4;
    sctx.beginPath(); sctx.ellipse(0, 0, 74, 15, 0, 0, Math.PI * 2); sctx.stroke();
    sctx.restore();
    sctx.fillStyle = '#3b3344';
    sctx.beginPath(); sctx.arc(w * 0.65, 36, 22, 0, Math.PI * 2); sctx.fill();

    sctx.fillStyle = '#24202b';
    sctx.fillRect(42, 46, 88, 58);
    sctx.fillRect(156, 36, 62, 68);
    sctx.fillRect(262, 54, 120, 50);
    sctx.strokeStyle = '#d49d35';
    sctx.strokeRect(42, 46, 88, 58);
    sctx.strokeRect(156, 36, 62, 68);

    for (let x = 52; x < 120; x += 14) {
      for (let y = 56; y < 86; y += 12) {
        sctx.fillStyle = (x + y) % 24 === 0 ? '#ffd740' : '#ff9933';
        sctx.fillRect(x, y, 6, 4);
      }
    }

    if (Math.sin(t * 9) > 0.3) {
      const sx = 186, sy = 76;
      sctx.fillStyle = '#fff5b8';
      sctx.fillRect(sx - 2, sy - 2, 4, 4);
      for (let i = 0; i < 6; i++) {
        sctx.fillStyle = '#ffbe3b';
        sctx.fillRect(Math.round(sx + Math.cos(t * 14 + i) * 10), Math.round(sy + Math.sin(t * 14 + i) * 8), 2, 2);
      }
    }
    drawHangarForegroundPad(sctx, w, h, '#ffbe3b', '#1b1610');
  } else if (id === 'crimson') {
    const g = sctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#180524');
    g.addColorStop(0.5, '#3b093d');
    g.addColorStop(1, '#12051a');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 6, 38, t, '#ffb3ff');

    sctx.fillStyle = 'rgba(255, 80, 210, 0.2)';
    sctx.beginPath(); sctx.arc(w * 0.4, 38, 64, 0, Math.PI * 2); sctx.fill();

    for (let x = 50; x < w - 40; x += 52) {
      sctx.fillStyle = '#14081e';
      sctx.fillRect(x, 28, 12, 76);
      sctx.fillStyle = (Math.floor(t * 3 + x) % 2 === 0) ? '#ff6bff' : '#9c28b8';
      sctx.fillRect(x + 4, 34, 4, 62);
    }

    sctx.strokeStyle = '#ff4dff';
    sctx.globalAlpha = 0.35;
    for (let x = 0; x < w; x += 24) {
      sctx.beginPath(); sctx.moveTo(x, h - 16); sctx.lineTo(w * 0.5, 62); sctx.stroke();
    }
    sctx.globalAlpha = 1;

    const scanX = ((t * 70) % (w - 80)) + 40;
    sctx.fillStyle = 'rgba(255,107,255,0.22)';
    sctx.fillRect(Math.round(scanX), 0, 4, h - 16);
    drawMiniShip(sctx, Math.round(w - ((t * 48) % (w + 40))), 44, '#ff6bff');
    drawHangarForegroundPad(sctx, w, h, '#ff6bff', '#170a22');
  } else if (id === 'glacius') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#041421');
    g.addColorStop(0.55, '#0c435c');
    g.addColorStop(1, '#3fb8d4');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 7, 30, t, '#d6ffff');

    for (let i = 0; i < 3; i++) {
      sctx.fillStyle = i % 2 === 0 ? 'rgba(77,255,200,0.18)' : 'rgba(56,243,255,0.18)';
      sctx.beginPath();
      for (let x = 0; x <= w; x += 18) {
        const y = 20 + i * 8 + Math.sin(x * 0.025 + t * 1.4 + i) * 10;
        if (x === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.lineTo(w, 0); sctx.lineTo(0, 0); sctx.closePath();
      sctx.fill();
    }

    sctx.fillStyle = '#0e4b66';
    sctx.beginPath();
    sctx.moveTo(0, h); sctx.lineTo(28, 42); sctx.lineTo(74, 72); sctx.lineTo(135, 32);
    sctx.lineTo(196, 68); sctx.lineTo(260, 26); sctx.lineTo(324, 62); sctx.lineTo(385, 34);
    sctx.lineTo(w, 66); sctx.lineTo(w, h);
    sctx.closePath();
    sctx.fill();

    sctx.fillStyle = '#c4f7ff';
    sctx.beginPath(); sctx.moveTo(135, 32); sctx.lineTo(118, 48); sctx.lineTo(150, 46); sctx.closePath(); sctx.fill();
    sctx.beginPath(); sctx.moveTo(260, 26); sctx.lineTo(240, 44); sctx.lineTo(278, 42); sctx.closePath(); sctx.fill();

    for (let i = 0; i < 26; i++) {
      const sx = (i * 41 + t * 14) % w;
      const sy = (i * 23 + t * (16 + (i % 4) * 5)) % (h - 16);
      sctx.fillStyle = '#e0ffff';
      sctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
    drawHangarForegroundPad(sctx, w, h, '#38f3ff', '#0c2230');
  } else if (id === 'etheria') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#041f1c');
    g.addColorStop(0.6, '#0d5e50');
    g.addColorStop(1, '#1ea884');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 8, 22, t, '#a8ffdc');

    const islands = [
      { x: 96, y: 52, w: 68 },
      { x: 222, y: 40, w: 88 },
      { x: 344, y: 60, w: 58 }
    ];
    islands.forEach((isl, idx) => {
      const dy = Math.sin(t * 1.4 + idx) * 3;
      const iy = Math.round(isl.y + dy);
      sctx.fillStyle = '#0b3830';
      sctx.beginPath();
      sctx.moveTo(isl.x - isl.w / 2, iy);
      sctx.lineTo(isl.x + isl.w / 2, iy);
      sctx.lineTo(isl.x + isl.w * 0.2, iy + 22);
      sctx.lineTo(isl.x - isl.w * 0.22, iy + 18);
      sctx.closePath();
      sctx.fill();
      sctx.fillStyle = '#4dff88';
      sctx.fillRect(isl.x - isl.w / 2, iy - 2, isl.w, 4);
      sctx.fillStyle = 'rgba(130,255,245,0.45)';
      sctx.fillRect(isl.x - 2, iy + 18, 4, h - iy - 18);
    });

    for (let i = 0; i < 20; i++) {
      const px = (i * 53 + Math.sin(t + i) * 18) % w;
      const py = 18 + (i * 31 + Math.cos(t * 0.8 + i) * 14) % 72;
      sctx.fillStyle = i % 2 === 0 ? '#7affc2' : '#38f3ff';
      sctx.fillRect(Math.round(px), Math.round(py), 2, 2);
    }
    drawHangarForegroundPad(sctx, w, h, '#4dff88', '#092420');
  } else if (id === 'outpost0') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0c1826');
    g.addColorStop(0.65, '#2b4764');
    g.addColorStop(1, '#688ea8');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);

    sctx.fillStyle = '#1b2c40';
    sctx.fillRect(0, 68, w, 40);
    for (let x = 36; x < w - 30; x += 92) {
      sctx.fillStyle = '#253c56';
      sctx.fillRect(x, 48, 40, 26);
      sctx.fillStyle = '#80d8ff';
      sctx.fillRect(x + 6, 54, 8, 5);
      sctx.fillRect(x + 20, 54, 8, 5);
      sctx.strokeStyle = '#9cd0eb';
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.arc(x + 56, 48, 12, Math.PI * 0.9, Math.PI * 1.85);
      sctx.stroke();
      sctx.fillRect(x + 55, 50, 2, 22);
      if (Math.floor(t * 2 + x) % 2 === 0) {
        sctx.fillStyle = '#ff3b5c';
        sctx.fillRect(x + 55, 34, 3, 3);
      }
    }

    for (let i = 0; i < 24; i++) {
      const sx = (i * 39 + t * 50) % w;
      const sy = (i * 17 + t * 18) % (h - 16);
      sctx.fillStyle = 'rgba(220,242,255,0.55)';
      sctx.fillRect(Math.round(sx), Math.round(sy), 6, 1);
    }
    drawHangarForegroundPad(sctx, w, h, '#80d8ff', '#162436');
  } else if (id === 'chronos') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#140826');
    g.addColorStop(0.55, '#593319');
    g.addColorStop(1, '#d99b26');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 10, 32, t, '#fff0b3');

    sctx.save();
    sctx.translate(w * 0.5, 48);
    sctx.rotate(t * 0.18);
    sctx.strokeStyle = 'rgba(255,215,64,0.55)';
    sctx.lineWidth = 3;
    sctx.beginPath(); sctx.arc(0, 0, 38, 0, Math.PI * 2); sctx.stroke();
    sctx.strokeStyle = 'rgba(200,92,255,0.45)';
    sctx.setLineDash([8, 6]);
    sctx.beginPath(); sctx.arc(0, 0, 50, 0, Math.PI * 2); sctx.stroke();
    sctx.setLineDash([]);
    sctx.restore();

    for (let i = 0; i < 5; i++) {
      const mx = 68 + i * 74;
      const my = 38 + Math.round(Math.sin(t * 1.2 + i) * 5);
      sctx.fillStyle = '#2d1c10';
      sctx.fillRect(mx, my, 18, 48);
      sctx.strokeStyle = '#ffd740';
      sctx.strokeRect(mx, my, 18, 48);
      sctx.fillStyle = '#ffd740';
      sctx.fillRect(mx + 8, my + 8, 2, 32);
    }

    for (let i = 0; i < 20; i++) {
      const gx = (i * 49 + t * 10) % w;
      const gy = (i * 29) % (h - 20);
      sctx.fillStyle = '#ffe57f';
      sctx.fillRect(Math.round(gx), gy, 2, 2);
    }
    drawHangarForegroundPad(sctx, w, h, '#ffd740', '#24170a');
  } else if (id === 'titan') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a0314');
    g.addColorStop(0.6, '#361059');
    g.addColorStop(1, '#6f22a8');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 11, 42, t, '#ecc2ff');

    sctx.fillStyle = '#9a4dff';
    sctx.beginPath(); sctx.arc(w * 0.25, 30, 20, 0, Math.PI * 2); sctx.fill();
    sctx.fillStyle = '#240842';
    sctx.beginPath(); sctx.arc(w * 0.25 + 6, 26, 17, 0, Math.PI * 2); sctx.fill();

    const towers = [56, 108, 210, 286, 356];
    towers.forEach((tx, idx) => {
      const th = 42 + (idx % 3) * 16;
      sctx.fillStyle = '#12061e';
      sctx.fillRect(tx, h - th - 14, 24, th + 14);
      sctx.fillStyle = '#c85cff';
      sctx.fillRect(tx + 10, h - th - 8, 4, th);
      sctx.beginPath();
      sctx.moveTo(tx, h - th - 14); sctx.lineTo(tx + 12, h - th - 32); sctx.lineTo(tx + 24, h - th - 14);
      sctx.closePath();
      sctx.fillStyle = '#12061e';
      sctx.fill();
    });

    if (Math.sin(t * 7.5) > 0.72) {
      sctx.strokeStyle = '#f0a6ff';
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.moveTo(222, 0); sctx.lineTo(208, 28); sctx.lineTo(226, 52); sctx.lineTo(212, 82);
      sctx.stroke();
    }
    drawHangarForegroundPad(sctx, w, h, '#c85cff', '#140822');
  } else if (id === 'singular') {
    const g = sctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#07020c');
    g.addColorStop(0.5, '#2b0d24');
    g.addColorStop(1, '#5c1f0e');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 12, 48, t, '#ffd8a8');

    const bx = w * 0.5, by = 48;
    sctx.save();
    sctx.translate(bx, by);
    sctx.rotate(-0.18 + Math.sin(t * 0.6) * 0.04);
    sctx.strokeStyle = 'rgba(255,140,40,0.85)';
    sctx.lineWidth = 7;
    sctx.beginPath(); sctx.ellipse(0, 0, 96, 16, 0, 0, Math.PI * 2); sctx.stroke();
    sctx.strokeStyle = '#ffd740';
    sctx.lineWidth = 2;
    sctx.beginPath(); sctx.ellipse(0, 0, 74, 12, 0, 0, Math.PI * 2); sctx.stroke();
    sctx.restore();

    sctx.fillStyle = '#000000';
    sctx.beginPath(); sctx.arc(bx, by, 26, 0, Math.PI * 2); sctx.fill();
    sctx.strokeStyle = '#c85cff';
    sctx.lineWidth = 2;
    sctx.stroke();

    for (let i = 0; i < 6; i++) {
      const ang = t * 0.5 + i * 1.05;
      const rx = bx + Math.cos(ang) * (58 + (i % 2) * 28);
      const ry = by + Math.sin(ang) * 22 + 24;
      sctx.fillStyle = '#2d1b24';
      sctx.fillRect(Math.round(rx), Math.round(ry), 10, 6);
      sctx.fillStyle = '#ff7b3b';
      sctx.fillRect(Math.round(rx), Math.round(ry), 10, 1);
    }
    drawHangarForegroundPad(sctx, w, h, '#ff7b3b', '#1a0a0c');
  } else {
    sctx.fillStyle = '#081426';
    sctx.fillRect(0, 0, w, h);
    drawSceneStars(sctx, w, h, 9, 30, t);
    drawHangarForegroundPad(sctx, w, h, planet.hudColor || '#38f3ff', '#0c1626');
  }
}
