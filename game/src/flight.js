// flight.js — the biplane's state and physics: throttle, pitch, bank,
// coordinated turns, stall behaviour, fuel, damage and ring scoring.

import { terrainHeight, RUNWAY, WORLD } from './world.js';

export const PLANE = {
  stallSpeed: 52,      // knots; below this the wing stops flying
  maxSpeed: 168,
  cruiseThrottle: 0.62,
  turnRate: 0.34,      // rad/s at full bank, scaled by speed
};

export function newFlight(rings) {
  return {
    x: 0, z: -350, y: 320,          // metres; y is altitude above the fjord
    heading: 0,                      // radians, 0 = north, clockwise positive
    pitch: 0, bank: 0,               // radians; bank positive = right wing down
    speed: 96,                       // knots
    throttle: PLANE.cruiseThrottle,
    verticalSpeed: 0,                // m/s
    fuel: 100, damage: 0,
    score: 0, combo: 0, comboTimer: 0,
    ringsPassed: 0, nextRing: 0,
    time: 0, timeLeft: 360,
    crashed: 0, landed: false, landingGrade: '',
    message: '', messageTimer: 0,
    stall: false, propAngle: 0, windDrift: 0,
    rings,
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// input: { pitch, roll, throttleDelta, mousePitch, mouseRoll } each -1..1-ish
export function stepFlight(f, input, dt, events) {
  f.time += dt;
  f.timeLeft = Math.max(0, f.timeLeft - dt);
  f.comboTimer = Math.max(0, f.comboTimer - dt);
  if (f.comboTimer === 0) f.combo = 0;
  f.messageTimer = Math.max(0, f.messageTimer - dt);
  if (f.crashed > 0) { f.crashed -= dt; return; }
  if (f.landed) { f.speed = Math.max(0, f.speed - 26 * dt); f.propAngle += dt * f.speed * 0.4; return; }

  // Throttle and engine.
  f.throttle = clamp(f.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const thrust = f.throttle * 46;
  const drag = 0.0026 * f.speed * f.speed + Math.abs(f.bank) * 3.2;
  const gravityAlongPath = -Math.sin(f.pitch) * 30;
  f.speed = clamp(f.speed + (thrust - drag + gravityAlongPath) * dt, 24, PLANE.maxSpeed);
  f.fuel = Math.max(0, f.fuel - dt * (0.09 + f.throttle * 0.27));
  if (f.fuel === 0) f.throttle = Math.max(0, f.throttle - dt * 0.4);

  // Controls lose authority as the air thins over the wing.
  const authority = clamp((f.speed - 34) / 60, 0.25, 1);
  const targetBank = clamp(input.roll + input.mouseRoll, -1, 1) * 1.05;
  f.bank += (targetBank - f.bank) * Math.min(1, dt * 3.4 * authority + dt * 0.6);
  const targetPitch = clamp(input.pitch + input.mousePitch, -1, 1) * 0.42;
  f.pitch += (targetPitch - f.pitch) * Math.min(1, dt * 2.6 * authority + dt * 0.5);

  // Stall: nose drops, sink builds, controls go mushy.
  f.stall = f.speed < PLANE.stallSpeed;
  if (f.stall) {
    f.pitch -= dt * 0.55;
    f.bank += Math.sin(f.time * 7.3) * dt * 0.35;
  }

  // Coordinated turn from bank; slower air turns tighter.
  const turn = Math.tan(clamp(f.bank, -1.15, 1.15)) * PLANE.turnRate * (88 / Math.max(46, f.speed));
  f.heading = wrapAngle(f.heading + turn * dt);

  // Move through the world. Fjord gusts spill off the ridges: a slow
  // crosswind swell plus sharper buffets when flying low near the slopes,
  // so holding a ring line takes small, constant corrections.
  const ms = f.speed * 0.5144;
  const prevZ = f.z, prevX = f.x;
  const ridgeProximity = Math.max(0, 1 - Math.abs(f.x - (f.rings[Math.min(f.nextRing, 11)]?.x ?? f.x)) / 900);
  const gust = Math.sin(f.time * 0.37 + f.z * 0.0011) * 2.6
    + Math.sin(f.time * 1.9 + f.z * 0.004) * 1.1 * ridgeProximity;
  f.windDrift = gust;
  f.x += (Math.sin(f.heading) * Math.cos(f.pitch) * ms + gust) * dt;
  f.z += Math.cos(f.heading) * Math.cos(f.pitch) * ms * dt;
  let climb = Math.sin(f.pitch) * ms;
  if (f.stall) climb -= (PLANE.stallSpeed - f.speed) * 0.55;
  climb -= Math.abs(f.bank) * 2.1; // banked flight bleeds height without back-pressure
  f.verticalSpeed = climb;
  f.y += climb * dt;
  f.y = Math.min(f.y, 1250);
  f.propAngle += dt * (14 + f.throttle * 46);

  checkRing(f, prevX, prevZ, events);
  checkGround(f, events);
}

// A ring counts when the flight path crosses its plane inside the hoop;
// threading the centre pays a combo bonus.
function checkRing(f, prevX, prevZ, events) {
  const ring = f.rings[f.nextRing];
  if (!ring) return;
  const crossed = (prevZ - ring.z) * (f.z - ring.z) <= 0 && prevZ !== f.z;
  const near = Math.hypot(f.x - ring.x, f.y - ring.y, f.z - ring.z) < ring.radius * 0.92;
  if (!crossed && !near) return;
  const lateral = Math.hypot(f.x - ring.x, f.y - ring.y);
  if (lateral <= ring.radius) {
    ring.passed = true;
    f.ringsPassed++;
    f.combo = Math.min(8, f.combo + 1);
    f.comboTimer = 14;
    const centreBonus = lateral < ring.radius * 0.38 ? 150 : 0;
    const gained = 400 + f.combo * 60 + centreBonus;
    f.score += gained;
    f.message = centreBonus ? `MAIL DELIVERED +${gained} · DEAD CENTRE` : `MAIL DELIVERED +${gained}`;
    f.messageTimer = 2.6;
    events.push({ type: 'ring', combo: f.combo, centre: centreBonus > 0 });
  } else if (crossed) {
    ring.missed = true;
    f.combo = 0;
    f.message = 'RING MISSED — THE NEXT BAG STILL WAITS';
    f.messageTimer = 2.6;
    events.push({ type: 'miss' });
  } else return;
  f.nextRing++;
  if (f.nextRing >= f.rings.length) {
    f.message = 'ALL MAIL AWAY — LAND AT NORTHLIGHT STRIP';
    f.messageTimer = 4;
  }
}

// Terrain, water and the runway: a gentle arrival on the strip ends the run,
// anything else is a soft crash and a tow back to altitude.
function checkGround(f, events) {
  const ground = Math.max(terrainHeight(f.x, f.z), 0);
  if (f.y > ground + 3) return;
  const onStrip = Math.abs(f.x - RUNWAY.x) < RUNWAY.width * 0.75
    && f.z > RUNWAY.z - RUNWAY.length / 2 && f.z < RUNWAY.z + RUNWAY.length / 2;
  const aligned = Math.abs(wrapAngle(f.heading)) < 0.24 || Math.abs(Math.abs(wrapAngle(f.heading)) - Math.PI) < 0.24;
  if (onStrip && aligned && f.speed < 102 && f.verticalSpeed > -7 && Math.abs(f.bank) < 0.3) {
    f.landed = true;
    f.y = RUNWAY.elevation + 3;
    const smooth = f.verticalSpeed > -2.2 && f.speed < 82;
    f.landingGrade = smooth ? 'GREASED IT — POSTMASTER APPROVES' : 'FIRM ARRIVAL, MAIL INTACT';
    f.score += smooth ? 1200 : 700;
    f.score += Math.round(f.timeLeft) * 4 + Math.round(f.fuel) * 3;
    events.push({ type: 'landed', smooth });
    return;
  }
  f.damage += onStrip ? 18 : 30;
  f.combo = 0;
  f.crashed = 2.4;
  f.message = ground <= 0.5 ? 'DITCHED IN THE FJORD — FISHING BOAT TOWS YOU OUT'
    : 'CRUNCHED INTO THE SNOW — SKIS AND PRIDE BENT';
  f.messageTimer = 3.4;
  events.push({ type: 'crash' });
  // Respawn above the fjord, pointed at the next ring.
  const ring = f.rings[Math.min(f.nextRing, f.rings.length - 1)];
  f.x = ring.x; f.z = ring.z - 850; f.y = Math.max(ring.y + 90, 300);
  f.heading = 0; f.pitch = 0; f.bank = 0; f.speed = 94; f.throttle = PLANE.cruiseThrottle;
  if (f.damage >= 100) { f.timeLeft = 0; f.message = 'AIRFRAME DONE — THE AURORA KEEPS THE MAIL TONIGHT'; }
}

export function headingDeg(f) {
  return ((f.heading * 180 / Math.PI) % 360 + 360) % 360;
}
export function altitudeFeet(f) { return Math.round(f.y * 3.28084); }
export { WORLD };
