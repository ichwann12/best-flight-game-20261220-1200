// hud.js — lit instruments and overlays: heading tape, speed and altitude
// readouts, the gauge panel (airspeed, artificial horizon, altimeter,
// compass, vertical speed), course minimap, warnings and menu screens.

import { headingDeg, altitudeFeet } from './flight.js';
import { fjordCentre, RUNWAY, VILLAGE, LIGHTHOUSE } from './world.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const AMBER = '#ffc46a';
const CREAM = '#fff3d6';
const TEAL = '#5ee8d2';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = `rgba(5,18,32,${alpha})`;
  ctx.strokeStyle = 'rgba(120,220,200,0.35)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.fillStyle = colour;
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, f, t, renderer, viewW, viewH) {
  drawTopBar(ctx, f, viewW);
  drawHeadingTape(ctx, f, viewW);
  drawSideReadouts(ctx, f, viewW, viewH);
  drawTargetArrow(ctx, f, renderer, viewW, viewH);
  drawWarnings(ctx, f, t, viewW);
  drawInstrumentPanel(ctx, f, viewW, viewH);
}

function drawTopBar(ctx, f, viewW) {
  panel(ctx, 16, 14, 252, 74);
  text(ctx, 'SCORE', 34, 38, 13, TEAL, 'left');
  text(ctx, String(f.score).padStart(6, '0'), 34, 68, 30, CREAM, 'left');
  text(ctx, `RINGS ${f.ringsPassed}/${f.rings.length}`, 158, 38, 14, AMBER, 'left');
  if (f.combo > 1) text(ctx, `COMBO x${f.combo}`, 158, 62, 15, '#ff9a5c', 'left');
  else text(ctx, 'NIGHT MAIL', 158, 62, 13, 'rgba(200,225,245,0.75)', 'left');

  panel(ctx, viewW - 268, 14, 252, 74);
  const mins = Math.floor(f.timeLeft / 60), secs = Math.floor(f.timeLeft % 60);
  text(ctx, 'TIME', viewW - 250, 38, 13, TEAL, 'left');
  text(ctx, `${mins}:${String(secs).padStart(2, '0')}`, viewW - 250, 68, 30,
    f.timeLeft < 45 ? '#ff8a70' : CREAM, 'left');
  bar(ctx, viewW - 150, 30, 118, 11, f.fuel / 100, f.fuel < 25 ? '#ff8a70' : AMBER, 'FUEL');
  bar(ctx, viewW - 150, 56, 118, 11, 1 - f.damage / 100, f.damage > 55 ? '#ff8a70' : TEAL, 'HULL');
}

function bar(ctx, x, y, w, h, frac, colour, label) {
  text(ctx, label, x, y - 3, 10, 'rgba(200,225,245,0.8)', 'left');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * clamp(frac, 0, 1)), h, 4); ctx.fill();
}

function drawHeadingTape(ctx, f, viewW) {
  const cx = viewW / 2, w = 430, y = 14, h = 52;
  panel(ctx, cx - w / 2, y, w, h, 0.66);
  const hdg = headingDeg(f);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(cx - w / 2 + 4, y + 4, w - 8, h - 8, 8); ctx.clip();
  const pxPerDeg = 3.4;
  const cardinals = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let d = -70; d <= 70; d += 5) {
    const deg = ((Math.round(hdg / 5) * 5 + d) % 360 + 360) % 360;
    const offset = ((deg - hdg + 540) % 360) - 180;
    const x = cx + offset * pxPerDeg;
    const major = deg % 45 === 0;
    ctx.strokeStyle = major ? AMBER : 'rgba(200,225,245,0.65)';
    ctx.lineWidth = major ? 2.4 : 1.3;
    ctx.beginPath(); ctx.moveTo(x, y + h - 8); ctx.lineTo(x, y + h - (major ? 22 : 15)); ctx.stroke();
    if (major) text(ctx, cardinals[deg], x, y + 24, 17, deg === 0 ? '#ff9a5c' : CREAM);
    else if (deg % 15 === 0) text(ctx, String(Math.round(deg / 10)).padStart(2, '0'), x, y + 22, 12, 'rgba(200,225,245,0.8)');
  }
  ctx.restore();
  // Lubber line and digital heading.
  ctx.fillStyle = '#ff9a5c';
  ctx.beginPath();
  ctx.moveTo(cx - 8, y + h + 2); ctx.lineTo(cx + 8, y + h + 2); ctx.lineTo(cx, y + h + 13);
  ctx.closePath(); ctx.fill();
  panel(ctx, cx - 62, y + h + 14, 124, 34, 0.78);
  text(ctx, `HDG ${String(Math.round(hdg) % 360).padStart(3, '0')}°`, cx, y + h + 38, 20, CREAM);
}

function drawSideReadouts(ctx, f, viewW, viewH) {
  const midY = viewH * 0.34;
  // Airspeed, left.
  panel(ctx, 16, midY - 52, 128, 104, 0.7);
  text(ctx, 'SPEED', 80, midY - 26, 13, TEAL);
  text(ctx, String(Math.round(f.speed)), 80, midY + 12, 42, f.stall ? '#ff8a70' : CREAM);
  text(ctx, 'KNOTS', 80, midY + 36, 12, 'rgba(200,225,245,0.8)');
  // Altitude, right.
  panel(ctx, viewW - 144, midY - 52, 128, 104, 0.7);
  text(ctx, 'ALTITUDE', viewW - 80, midY - 26, 13, TEAL);
  text(ctx, altitudeFeet(f).toLocaleString('en-US'), viewW - 80, midY + 12, 36, CREAM);
  text(ctx, 'FEET', viewW - 80, midY + 36, 12, 'rgba(200,225,245,0.8)');
  const vs = Math.round(f.verticalSpeed * 196.85);
  text(ctx, `${vs >= 0 ? '▲' : '▼'} ${Math.abs(vs)} fpm`, viewW - 80, midY + 72, 14,
    vs < -900 ? '#ff8a70' : TEAL);
}

function drawTargetArrow(ctx, f, renderer, viewW, viewH) {
  const ring = f.rings[f.nextRing];
  const target = ring ? { x: ring.x, z: ring.z } : { x: RUNWAY.x, z: RUNWAY.z };
  const bearing = Math.atan2(target.x - f.x, target.z - f.z);
  let rel = bearing - f.heading;
  rel = Math.atan2(Math.sin(rel), Math.cos(rel));
  const onScreen = renderer.nextRingScreen
    && Math.abs(renderer.nextRingScreen.x - viewW / 2) < viewW * 0.44
    && renderer.nextRingScreen.y > 60 && renderer.nextRingScreen.y < viewH - 150;
  if (onScreen) return;
  if (!ring && Math.hypot(target.x - f.x, target.z - f.z) < 1900) return; // strip in sight
  const cx = viewW / 2, cy = viewH * 0.30;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rel);
  ctx.fillStyle = 'rgba(255,196,64,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, -34); ctx.lineTo(13, -8); ctx.lineTo(4, -12); ctx.lineTo(4, 16);
  ctx.lineTo(-4, 16); ctx.lineTo(-4, -12); ctx.lineTo(-13, -8);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  const dist = Math.round(Math.hypot(target.x - f.x, target.z - f.z));
  text(ctx, ring ? `NEXT RING ${dist} m` : `RUNWAY ${dist} m`, cx, cy + 42, 14, AMBER);
}

function drawWarnings(ctx, f, t, viewW) {
  if (f.stall && Math.sin(t * 9) > -0.2) {
    panel(ctx, viewW / 2 - 150, 128, 300, 42, 0.82);
    text(ctx, '⚠ STALL — NOSE DOWN, POWER UP', viewW / 2, 156, 19, '#ff8a70');
  }
  if (f.fuel < 22 && f.fuel > 0) {
    text(ctx, 'FUEL LOW — GLIDE FOR NORTHLIGHT', viewW / 2, 196, 16, AMBER);
  }
  if (f.messageTimer > 0 && f.message) {
    ctx.globalAlpha = clamp(f.messageTimer, 0, 1);
    panel(ctx, viewW / 2 - 290, 124, 580, 44, 0.8);
    text(ctx, f.message, viewW / 2, 153, 20, CREAM);
    ctx.globalAlpha = 1;
  }
  if (f.crashed > 0) {
    ctx.fillStyle = 'rgba(120,20,10,0.22)';
    ctx.fillRect(0, 0, viewW, 720);
  }
}

// The lit instrument panel along the bottom of the frame.
function drawInstrumentPanel(ctx, f, viewW, viewH) {
  const panelY = viewH - 124;
  const grad = ctx.createLinearGradient(0, panelY, 0, viewH);
  grad.addColorStop(0, 'rgba(16,30,46,0.94)');
  grad.addColorStop(1, 'rgba(6,14,24,0.97)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, panelY, viewW, 124);
  ctx.strokeStyle = 'rgba(255,196,106,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, panelY); ctx.lineTo(viewW, panelY); ctx.stroke();
  // Panel screws and warm lamp glow.
  const lamp = ctx.createRadialGradient(viewW / 2, panelY + 20, 10, viewW / 2, panelY + 20, 560);
  lamp.addColorStop(0, 'rgba(255,190,100,0.13)');
  lamp.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(0, panelY, viewW, 124);

  const cy = panelY + 62, r = 46;
  gaugeAirspeed(ctx, 92, cy, r, f);
  gaugeHorizon(ctx, 232, cy, r, f);
  gaugeAltimeter(ctx, 372, cy, r, f);
  gaugeCompass(ctx, 512, cy, r, f);
  gaugeVerticalSpeed(ctx, 652, cy, r, f);
  drawThrottleQuadrant(ctx, 742, panelY + 18, f);
  drawMinimap(ctx, f, viewW - 252, panelY + 10, 236, 104);
}

function gaugeFace(ctx, x, y, r, label) {
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.15, x, y, r);
  grad.addColorStop(0, '#1d3249');
  grad.addColorStop(1, '#081422');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,196,106,0.75)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(140,200,230,0.25)';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, y, r - 5, 0, Math.PI * 2); ctx.stroke();
  text(ctx, label, x, y + r - 9, 10, 'rgba(255,220,160,0.85)');
}

function needle(ctx, x, y, angle, length, colour = '#ffd76a', width = 3.4) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - Math.sin(angle) * length * 0.22, y + Math.cos(angle) * length * 0.22);
  ctx.lineTo(x + Math.sin(angle) * length, y - Math.cos(angle) * length);
  ctx.stroke();
  ctx.fillStyle = '#e8eef4';
  ctx.beginPath(); ctx.arc(x, y, 4.4, 0, Math.PI * 2); ctx.fill();
}

function gaugeAirspeed(ctx, x, y, r, f) {
  gaugeFace(ctx, x, y, r, 'KNOTS');
  for (let v = 0; v <= 180; v += 20) {
    const a = (-225 + v * 1.5) * Math.PI / 180;
    const x0 = x + Math.sin(a) * (r - 11), y0 = y - Math.cos(a) * (r - 11);
    const x1 = x + Math.sin(a) * (r - 5), y1 = y - Math.cos(a) * (r - 5);
    ctx.strokeStyle = v < 55 ? '#ff8a70' : CREAM;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    if (v % 40 === 0) {
      text(ctx, String(v), x + Math.sin(a) * (r - 21), y - Math.cos(a) * (r - 21) + 4, 10, CREAM);
    }
  }
  needle(ctx, x, y, (-225 + clamp(f.speed, 0, 180) * 1.5) * Math.PI / 180, r - 13);
}

function gaugeHorizon(ctx, x, y, r, f) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r - 2, 0, Math.PI * 2); ctx.clip();
  ctx.translate(x, y);
  ctx.rotate(-f.bank);
  const pitchPx = clamp(f.pitch, -0.6, 0.6) * r * 1.15;
  ctx.fillStyle = '#1c4d75';
  ctx.fillRect(-r * 1.6, -r * 1.6 + pitchPx, r * 3.2, r * 1.6);
  ctx.fillStyle = '#5a4630';
  ctx.fillRect(-r * 1.6, pitchPx, r * 3.2, r * 1.6);
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-r * 1.6, pitchPx); ctx.lineTo(r * 1.6, pitchPx); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,243,214,0.6)';
  ctx.lineWidth = 1.4;
  for (const off of [-24, -12, 12, 24]) {
    ctx.beginPath();
    ctx.moveTo(-13, pitchPx + off); ctx.lineTo(13, pitchPx + off);
    ctx.stroke();
  }
  ctx.restore();
  gaugeFaceRingOnly(ctx, x, y, r, 'HORIZON');
  // Fixed aircraft symbol.
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 26, y); ctx.lineTo(x - 9, y); ctx.lineTo(x - 9, y + 6);
  ctx.moveTo(x + 26, y); ctx.lineTo(x + 9, y); ctx.lineTo(x + 9, y + 6);
  ctx.stroke();
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.arc(x, y, 3.4, 0, Math.PI * 2); ctx.fill();
}

function gaugeFaceRingOnly(ctx, x, y, r, label) {
  ctx.strokeStyle = 'rgba(255,196,106,0.75)';
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  text(ctx, label, x, y + r - 9, 10, 'rgba(255,220,160,0.85)');
}

function gaugeAltimeter(ctx, x, y, r, f) {
  gaugeFace(ctx, x, y, r, 'ALT FT');
  for (let v = 0; v < 10; v++) {
    const a = v * Math.PI / 5;
    text(ctx, String(v), x + Math.sin(a) * (r - 15), y - Math.cos(a) * (r - 15) + 4, 11, CREAM);
    ctx.strokeStyle = 'rgba(200,225,245,0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(a) * (r - 8), y - Math.cos(a) * (r - 8));
    ctx.lineTo(x + Math.sin(a) * (r - 4), y - Math.cos(a) * (r - 4));
    ctx.stroke();
  }
  const feet = altitudeFeet(f);
  needle(ctx, x, y, (feet % 1000) / 1000 * Math.PI * 2, r - 12);
  needle(ctx, x, y, (feet % 10000) / 10000 * Math.PI * 2, r - 24, '#5ee8d2', 4.4);
}

function gaugeCompass(ctx, x, y, r, f) {
  gaugeFace(ctx, x, y, r, 'HEADING');
  const hdg = headingDeg(f) * Math.PI / 180;
  const points = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 - hdg;
    text(ctx, points[i], x + Math.sin(a) * (r - 15), y - Math.cos(a) * (r - 15) + 4,
      i === 0 ? 14 : 10, i === 0 ? '#ff9a5c' : CREAM);
  }
  // Fixed lubber marker at the top.
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(x - 6, y - r + 2); ctx.lineTo(x + 6, y - r + 2); ctx.lineTo(x, y - r + 13);
  ctx.closePath(); ctx.fill();
  needle(ctx, x, y, 0, r - 26, '#ff9a5c', 3);
}

function gaugeVerticalSpeed(ctx, x, y, r, f) {
  gaugeFace(ctx, x, y, r, 'CLIMB');
  const fpm = clamp(f.verticalSpeed * 196.85, -2000, 2000);
  for (const v of [-2000, -1000, 0, 1000, 2000]) {
    const a = (v / 2000) * 2.25;
    text(ctx, v === 0 ? '0' : `${Math.abs(v) / 1000}k`,
      x + Math.sin(a) * (r - 16), y - Math.cos(a) * (r - 16) + 4, 10, CREAM);
  }
  needle(ctx, x, y, (fpm / 2000) * 2.25, r - 13, fpm < -900 ? '#ff8a70' : '#ffd76a');
}

function drawThrottleQuadrant(ctx, x, y, f) {
  text(ctx, 'THROTTLE', x + 34, y + 4, 11, TEAL);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.roundRect(x, y + 14, 68, 62, 7); ctx.fill();
  const leverY = y + 70 - f.throttle * 50;
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 34, y + 72); ctx.lineTo(x + 34, leverY); ctx.stroke();
  ctx.fillStyle = '#e56a08';
  ctx.beginPath(); ctx.arc(x + 34, leverY, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(x + 34 - 3, leverY - 3, 4, 0, Math.PI * 2); ctx.fill();
  text(ctx, `${Math.round(f.throttle * 100)}%`, x + 34, y + 94, 13, CREAM);
  bar(ctx, x + 84, y + 26, 92, 10, f.fuel / 100, AMBER, 'FUEL');
  bar(ctx, x + 84, y + 56, 92, 10, 1 - f.damage / 100, TEAL, 'HULL');
}

// Course chart: the fjord bends up the panel, rings as beads, plane as arrow.
function drawMinimap(ctx, f, x, y, w, h) {
  panel(ctx, x, y, w, h, 0.82);
  text(ctx, 'MAIL CHART', x + 10, y + 16, 11, TEAL, 'left');
  const mapX = (wx) => x + w / 2 + clamp(wx / 1750, -0.48, 0.48) * w;
  const mapY = (wz) => y + h - 8 - ((wz + 600) / 15600) * (h - 26);
  ctx.strokeStyle = 'rgba(94,232,210,0.55)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let z = -500; z <= 14500; z += 500) {
    const px = mapX(fjordCentre(z)), py = mapY(z);
    if (z === -500) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  for (const ring of f.rings) {
    ctx.fillStyle = ring.passed ? '#6eff96' : ring.missed ? '#ff6e5a'
      : ring.index === f.nextRing ? '#ffc440' : 'rgba(94,232,210,0.85)';
    ctx.beginPath(); ctx.arc(mapX(ring.x), mapY(ring.z), ring.index === f.nextRing ? 4.6 : 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffcf8a';
  ctx.beginPath(); ctx.arc(mapX(VILLAGE.x), mapY(VILLAGE.z), 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff0b0';
  ctx.beginPath(); ctx.arc(mapX(LIGHTHOUSE.x), mapY(LIGHTHOUSE.z), 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#aee6ff';
  ctx.fillRect(mapX(RUNWAY.x) - 3, mapY(RUNWAY.z) - 7, 6, 14);
  // The biplane.
  ctx.save();
  ctx.translate(mapX(f.x), mapY(f.z));
  ctx.rotate(f.heading);
  ctx.fillStyle = '#ff9326';
  ctx.beginPath();
  ctx.moveTo(0, -8); ctx.lineTo(5.5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5.5, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ---------------------------------------------------------------- overlays

export function drawTitle(ctx, t, viewW, viewH) {
  ctx.fillStyle = 'rgba(3,10,22,0.42)';
  ctx.fillRect(0, 0, viewW, viewH);
  const cx = viewW / 2;
  text(ctx, '✉  THE NIGHT POST FLIES AT MIDNIGHT  ✉', cx, 118, 17, TEAL);
  ctx.font = '900 86px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(64,255,170,0.55)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#fff3d6';
  ctx.fillText('AURORA MAIL RUN', cx, 196);
  ctx.shadowBlur = 0;
  text(ctx, 'Thread twelve glowing rings between the snow ridges, then land the mail at Northlight Strip.', cx, 234, 19, 'rgba(220,238,252,0.94)', 'center', 400);
  panel(ctx, cx - 330, 262, 660, 196, 0.82);
  const rows = [
    ['↑ ↓  or  W S', 'pitch — climb and dive'],
    ['← →  or  A D', 'bank — carve the fjord bends'],
    ['Shift / Ctrl', 'throttle up / down'],
    ['Mouse', 'steer toward the pointer'],
    ['P pause · R restart · M mute · H help', ''],
  ];
  rows.forEach(([keys, what], i) => {
    text(ctx, keys, cx - 290, 302 + i * 34, 18, AMBER, 'left');
    text(ctx, what, cx - 30, 302 + i * 34, 18, CREAM, 'left', 400);
  });
  const pulse = 0.72 + Math.sin(t * 3.2) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK TO TAKE OFF', cx, 522, 26, '#ffd76a');
  ctx.globalAlpha = 1;
  text(ctx, 'Watch the stall, mind the fuel, and grease the landing for the postmaster bonus.', cx, 556, 16, 'rgba(200,225,245,0.85)', 'center', 400);
}

export function drawHelp(ctx, viewW, viewH) {
  ctx.fillStyle = 'rgba(3,10,22,0.68)';
  ctx.fillRect(0, 0, viewW, viewH);
  const cx = viewW / 2;
  panel(ctx, cx - 360, 120, 720, 430, 0.92);
  text(ctx, 'PILOT’S HANDBOOK', cx, 172, 32, CREAM);
  const lines = [
    'Fly north up the fjord. The gold ring is your next mail drop;',
    'thread it dead-centre for bonus points and keep the combo alive.',
    '',
    'Bank to turn — steep banks bleed height, so add pitch and power.',
    'Ridge gusts shove the biplane sideways; correct early, correct small.',
    'Below 52 knots the wing stalls: nose down, throttle up, recover.',
    'Fuel burns faster at full throttle. Hull damage ends the night.',
    '',
    'After ring twelve, follow the approach lights to Northlight Strip.',
    'Land slow, flat and aligned; a greased arrival pays double.',
    '',
    'Arrows / WASD fly · Shift & Ctrl throttle · mouse steers',
    'P pause · R restart · M mute · H close help',
  ];
  lines.forEach((line, i) => text(ctx, line, cx, 216 + i * 27, 18, 'rgba(230,242,252,0.95)', 'center', 400));
}

export function drawPaused(ctx, viewW, viewH) {
  ctx.fillStyle = 'rgba(3,10,22,0.55)';
  ctx.fillRect(0, 0, viewW, viewH);
  text(ctx, 'PAUSED', viewW / 2, viewH / 2 - 10, 54, CREAM);
  text(ctx, 'The aurora waits. Press P to fly on.', viewW / 2, viewH / 2 + 34, 19, TEAL, 'center', 400);
}

export function drawResults(ctx, f, viewW, viewH) {
  ctx.fillStyle = 'rgba(3,10,22,0.6)';
  ctx.fillRect(0, 0, viewW, viewH);
  const cx = viewW / 2;
  panel(ctx, cx - 320, 150, 640, 380, 0.92);
  text(ctx, f.landed ? 'MAIL DELIVERED' : 'THE NIGHT KEEPS THE MAIL', cx, 216, 40, f.landed ? '#ffd76a' : '#ff9a7a');
  if (f.landed) text(ctx, f.landingGrade, cx, 252, 18, TEAL);
  const rows = [
    ['Rings threaded', `${f.ringsPassed} / ${f.rings.length}`],
    ['Time remaining', `${Math.floor(f.timeLeft / 60)}:${String(Math.floor(f.timeLeft % 60)).padStart(2, '0')}`],
    ['Fuel in the tank', `${Math.round(f.fuel)}%`],
    ['Hull damage', `${Math.round(f.damage)}%`],
    ['FINAL SCORE', String(f.score)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 302 + i * 40;
    text(ctx, label, cx - 240, y, 19, 'rgba(210,230,248,0.9)', 'left', 400);
    text(ctx, value, cx + 240, y, i === rows.length - 1 ? 28 : 20, i === rows.length - 1 ? '#ffd76a' : CREAM, 'right');
  });
  text(ctx, 'Press R or Enter to fly the route again', cx, 496, 18, TEAL);
}
