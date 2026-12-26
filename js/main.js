'use strict';

let lastTime = 0;

function gameLoop(timestamp) {
  const dt = Math.min(0.05, (timestamp - lastTime) / 1000 || 0.016);
  lastTime = timestamp;

  update(dt);

  const isAnimatedState = (gameState === 'START' || gameState === 'PLAYING' || gameState === 'HYPERJUMP');
  if (isAnimatedState || needsStaticRender) {
    render();
    if (!isAnimatedState) needsStaticRender = false;
  }

  if (gameState === 'HANGAR' && dockedPlanet) {
    renderPlanetScene(dockedPlanet, gameTime);
  }

  requestAnimationFrame(gameLoop);
}

window.onload = function () {
  applyLanguageToDOM();
  initStars();
  resetGame();
  initMods();
  refreshSaveButtons();
  gameState = 'START';
  requestAnimationFrame(gameLoop);
};
