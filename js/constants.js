'use strict';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;

const W = canvas.width;
const H = canvas.height;
const CX = W / 2;
const CY = H / 2 - 5;
const FOV = 220;
const NEAR_Z = 2.5;

const crtOverlay = document.getElementById('crt-overlay');
const startScreen = document.getElementById('start-screen');
const pauseScreen = document.getElementById('pause-screen');
const hangarScreen = document.getElementById('hangar-screen');
const starmapScreen = document.getElementById('starmap-screen');
const modsScreen = document.getElementById('mods-screen');
const gameoverScreen = document.getElementById('gameover-screen');
const touchControls = document.getElementById('touch-controls');
const btnDockPrompt = document.getElementById('btn-dock-prompt');

const btnCrt = document.getElementById('btn-crt');
const btnSound = document.getElementById('btn-sound');
const btnPause = document.getElementById('btn-pause');
const btnStarmap = document.getElementById('btn-starmap');
const btnSave = document.getElementById('btn-save');
const btnLang = document.getElementById('btn-lang');
const btnMods = document.getElementById('btn-mods');

let crtEnabled = true;
let soundEnabled = true;
let gameState = 'START';
let activeHangarTab = 'repair';
let needsStaticRender = true;
