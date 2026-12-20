// main.js — Aurora Mail Run: game states, keyboard and mouse input,
// the fixed-step flight loop, and wiring scene, biplane, HUD and audio.

import { buildCourse, buildForest, buildVillage, buildStars } from './world.js';
import { newFlight, stepFlight } from './flight.js';
import { Renderer, VIEW_W, VIEW_H } from './render.js';
import { drawBiplane } from './biplane.js';
import { drawHud, drawTitle, drawHelp, drawPaused, drawResults } from './hud.js';
import { MailAudio } from './audio.js';
import { shotFromUrl, applyShotPose } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const renderer = new Renderer(ctx, buildForest(), buildVillage(), buildStars());
const audio = new MailAudio();
const shot = shotFromUrl();

let state = 'menu'; // menu | flying | paused | help | results
let flight = freshFlight();
let sceneClock = 0;
let resultsTimer = 0;

function freshFlight() {
  return newFlight(buildCourse());
}

if (shot) {
  state = 'flying';
  sceneClock = applyShotPose(flight, shot);
}

// ------------------------------------------------------------------- input

const keys = new Set();
const mouse = { x: VIEW_W / 2, y: VIEW_H / 2, active: false, down: false };

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key);
  if (event.repeat) return;
  if (key === 'enter' && (state === 'menu' || state === 'results')) startRun();
  else if (key === 'r' && state !== 'menu') startRun();
  else if (key === 'p' && (state === 'flying' || state === 'paused')) {
    state = state === 'flying' ? 'paused' : 'flying';
  } else if (key === 'h') {
    state = state === 'help' ? 'flying' : 'help';
  } else if (key === 'm') {
    audio.setMuted(!audio.muted);
    flight.message = audio.muted ? 'SOUND OFF' : 'SOUND ON';
    flight.messageTimer = 1.6;
  }
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

canvas.addEventListener('pointermove', (event) => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) / rect.width * VIEW_W;
  mouse.y = (event.clientY - rect.top) / rect.height * VIEW_H;
  mouse.active = true;
});
canvas.addEventListener('pointerdown', () => {
  mouse.down = true;
  audio.ensureStarted();
  if (state === 'menu' || state === 'results') startRun();
});
window.addEventListener('pointerup', () => { mouse.down = false; });

function readInput() {
  const pitch = (keys.has('arrowup') || keys.has('w') ? 1 : 0)
              - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
  const roll = (keys.has('arrowright') || keys.has('d') ? 1 : 0)
             - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
  const throttleDelta = (keys.has('shift') ? 1 : 0) - (keys.has('control') ? 1 : 0);
  let mousePitch = 0, mouseRoll = 0;
  if (mouse.active && state === 'flying' && !shot) {
    const dx = (mouse.x - VIEW_W / 2) / (VIEW_W / 2);
    const dy = (mouse.y - VIEW_H * 0.42) / (VIEW_H / 2);
    if (Math.abs(dx) > 0.09) mouseRoll = Math.max(-1, Math.min(1, dx * 1.35));
    if (Math.abs(dy) > 0.09) mousePitch = Math.max(-1, Math.min(1, -dy * 1.15));
  }
  return { pitch, roll, throttleDelta, mousePitch, mouseRoll };
}

function startRun() {
  flight = freshFlight();
  state = 'flying';
  resultsTimer = 0;
  audio.ensureStarted();
  flight.message = 'MAIL ABOARD — THREAD THE GOLD RINGS NORTH';
  flight.messageTimer = 3.2;
}

// -------------------------------------------------------------------- loop

let lastStamp = performance.now();
let accumulator = 0;
const STEP = 1 / 120;

function frame(stamp) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  sceneClock += dt;

  if (state === 'flying' && !shot) {
    accumulator += dt;
    const events = [];
    while (accumulator >= STEP) {
      stepFlight(flight, readInput(), STEP, events);
      accumulator -= STEP;
    }
    for (const event of events) {
      if (event.type === 'ring') audio.ringChime(event.combo, event.centre);
      else if (event.type === 'miss') audio.missBuzz();
      else if (event.type === 'crash') audio.crashThud();
      else if (event.type === 'landed') audio.landedFanfare();
    }
    if ((flight.landed && flight.speed < 4) || (flight.timeLeft <= 0 && !flight.landed)
        || flight.damage >= 100) {
      resultsTimer += dt;
      if (resultsTimer > 1.4) state = 'results';
    }
  }
  if (shot) flight.propAngle += dt * 38;
  audio.update(flight, dt, state === 'flying' && !shot);

  renderer.drawScene(flight, sceneClock);
  if (state !== 'menu') drawBiplane(ctx, flight, sceneClock, VIEW_W, VIEW_H);
  else drawBiplane(ctx, flight, sceneClock, VIEW_W, VIEW_H);
  drawHud(ctx, flight, sceneClock, renderer, VIEW_W, VIEW_H);
  if (state === 'menu') drawTitle(ctx, sceneClock, VIEW_W, VIEW_H);
  else if (state === 'paused') drawPaused(ctx, VIEW_W, VIEW_H);
  else if (state === 'help') drawHelp(ctx, VIEW_W, VIEW_H);
  else if (state === 'results') drawResults(ctx, flight, VIEW_W, VIEW_H);
  drawVignette();
}

function drawVignette() {
  const grad = ctx.createRadialGradient(
    VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.42, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(2,6,16,0.42)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

requestAnimationFrame(frame);
