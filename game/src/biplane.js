// biplane.js — the orange mail biplane drawn large in chase view:
// twin wings with struts and rigging, spinning prop, pilot and scarf,
// ski gear, navigation lights and exhaust puffs.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function drawBiplane(ctx, f, t, viewW, viewH) {
  const cx = viewW / 2;
  const cy = viewH * 0.598 - f.pitch * 130 + Math.sin(t * 2.3) * 2.2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(f.bank * 0.88);
  const s = 0.94; // the aircraft fills the frame, as a chase view should
  ctx.scale(s, s);

  drawExhaust(ctx, f, t);
  drawFuselage(ctx, f, t);
  drawWing(ctx, -86, 606, 46, true);   // upper wing
  drawWing(ctx, 44, 516, 40, false);   // lower wing
  drawStrutsAndRigging(ctx);
  drawPropeller(ctx, f, t);            // the prop disc sits ahead of the wings
  drawTail(ctx, f, t);
  drawGear(ctx);
  drawPilot(ctx, t);
  drawNavLights(ctx, t);
  ctx.restore();

  // Soft shadow of the airframe on cloud and snow far below is skipped at
  // night; instead a faint aurora rim light outlines the top wing.
  void clamp;
}

function wingPath(ctx, y, span, chord) {
  const half = span / 2;
  ctx.beginPath();
  ctx.moveTo(-half, y + chord * 0.32);
  ctx.quadraticCurveTo(-half - 4, y - chord * 0.42, -half + 34, y - chord * 0.5);
  ctx.lineTo(half - 34, y - chord * 0.5);
  ctx.quadraticCurveTo(half + 4, y - chord * 0.42, half, y + chord * 0.32);
  ctx.quadraticCurveTo(0, y + chord * 0.78, -half, y + chord * 0.32);
  ctx.closePath();
}

function drawWing(ctx, y, span, chord, upper) {
  const grad = ctx.createLinearGradient(0, y - chord / 2, 0, y + chord);
  grad.addColorStop(0, upper ? '#ff9a2e' : '#f07f16');
  grad.addColorStop(0.55, '#e56a08');
  grad.addColorStop(1, '#b34c04');
  wingPath(ctx, y, span, chord);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,32,2,0.65)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cream racing stripes near the tips.
  ctx.save();
  wingPath(ctx, y, span, chord);
  ctx.clip();
  ctx.fillStyle = 'rgba(255,240,205,0.92)';
  for (const side of [-1, 1]) {
    ctx.fillRect(side * span * 0.36 - 13, y - chord, 26, chord * 2.4);
    ctx.fillRect(side * span * 0.36 + side * 30 - 6, y - chord, 12, chord * 2.4);
  }
  // Rib stitching lines.
  ctx.strokeStyle = 'rgba(120,48,4,0.35)';
  ctx.lineWidth = 1.4;
  for (let x = -span / 2 + 42; x < span / 2; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, y - chord * 0.5); ctx.lineTo(x, y + chord * 0.62); ctx.stroke();
  }
  // Aileron hinge line.
  ctx.strokeStyle = 'rgba(90,36,2,0.55)';
  ctx.beginPath();
  ctx.moveTo(-span * 0.48, y + chord * 0.34);
  ctx.lineTo(span * 0.48, y + chord * 0.34);
  ctx.stroke();
  // Aurora rim light along the leading edge.
  ctx.strokeStyle = 'rgba(120,255,200,0.5)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-span / 2 + 8, y - chord * 0.3);
  ctx.quadraticCurveTo(0, y - chord * 0.72, span / 2 - 8, y - chord * 0.3);
  ctx.stroke();
  ctx.restore();
  if (upper) drawMailRoundel(ctx, -span * 0.27, y + 2);
  if (upper) drawMailRoundel(ctx, span * 0.27, y + 2);
}

// A white envelope in a teal roundel: the night-mail insignia.
function drawMailRoundel(ctx, x, y) {
  ctx.fillStyle = '#0e5f63';
  ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,205,0.9)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, 21, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff6df';
  ctx.fillRect(x - 12, y - 8, 24, 16);
  ctx.strokeStyle = '#0e5f63';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 8); ctx.lineTo(x, y + 2); ctx.lineTo(x + 12, y - 8);
  ctx.stroke();
}

function drawStrutsAndRigging(ctx) {
  ctx.strokeStyle = '#7a3c08';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    for (const xOff of [92, 196]) {
      ctx.beginPath();
      ctx.moveTo(side * xOff, -64);
      ctx.lineTo(side * (xOff - 14), 40);
      ctx.stroke();
    }
    // Cabane struts to the fuselage.
    ctx.beginPath(); ctx.moveTo(side * 26, -30); ctx.lineTo(side * 58, -70); ctx.stroke();
  }
  // Rigging wires.
  ctx.strokeStyle = 'rgba(220,235,245,0.4)';
  ctx.lineWidth = 1.1;
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 92, -62); ctx.lineTo(side * 182, 38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 196, -62); ctx.lineTo(side * 78, 38); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 196, -62); ctx.lineTo(side * 262, 36); ctx.stroke();
  }
}

function drawFuselage(ctx, f, t) {
  // Tapered body from the near tail (bottom) to the engine cowl (centre).
  const grad = ctx.createLinearGradient(-46, 0, 46, 0);
  grad.addColorStop(0, '#c85a06');
  grad.addColorStop(0.5, '#ff9326');
  grad.addColorStop(1, '#c85a06');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-17, -58);
  ctx.quadraticCurveTo(-40, 6, -34, 92);
  ctx.quadraticCurveTo(-30, 138, -13, 158);
  ctx.lineTo(13, 158);
  ctx.quadraticCurveTo(30, 138, 34, 92);
  ctx.quadraticCurveTo(40, 6, 17, -58);
  ctx.quadraticCurveTo(0, -70, -17, -58);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,32,2,0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Cream cheatline and the mail sack strapped behind the cockpit.
  ctx.fillStyle = 'rgba(255,240,205,0.9)';
  ctx.fillRect(-33, 66, 66, 9);
  ctx.fillStyle = '#8a6b42';
  ctx.beginPath(); ctx.ellipse(0, 96, 25, 21, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5d4726'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = '#fff6df';
  ctx.fillRect(-11, 88, 22, 15);
  ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-11, 88); ctx.lineTo(0, 97); ctx.lineTo(11, 88); ctx.stroke();
  // Engine cowl ring.
  const cowl = ctx.createRadialGradient(0, -66, 4, 0, -66, 34);
  cowl.addColorStop(0, '#6b4a2a');
  cowl.addColorStop(0.7, '#3d2c1c');
  cowl.addColorStop(1, '#241a10');
  ctx.fillStyle = cowl;
  ctx.beginPath(); ctx.arc(0, -66, 33, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,90,0.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(0, -66, 33, 0, Math.PI * 2); ctx.stroke();
  void f; void t;
}

function drawPropeller(ctx, f, t) {
  const cy = -66;
  // Translucent prop disc with a bright rim arc.
  const disc = ctx.createRadialGradient(0, cy, 8, 0, cy, 92);
  disc.addColorStop(0, 'rgba(200,220,235,0.03)');
  disc.addColorStop(0.82, 'rgba(200,220,235,0.10)');
  disc.addColorStop(0.97, 'rgba(230,242,252,0.30)');
  disc.addColorStop(1, 'rgba(230,242,252,0)');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.ellipse(0, cy, 94, 88, 0, 0, Math.PI * 2); ctx.fill();
  // Two blurred blades sweeping.
  ctx.save();
  ctx.translate(0, cy);
  ctx.rotate(f.propAngle);
  ctx.fillStyle = 'rgba(52,36,22,0.78)';
  for (const dir of [0, Math.PI]) {
    ctx.save(); ctx.rotate(dir);
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.quadraticCurveTo(-11, -58, -3, -90);
    ctx.quadraticCurveTo(4, -92, 7, -58);
    ctx.quadraticCurveTo(9, -26, 7, -8);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,214,110,0.9)';
    ctx.fillRect(-4, -92, 9, 13);
    ctx.restore();
  }
  ctx.restore();
  // Spinner.
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.arc(0, cy, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(-3, cy - 3, 4, 0, Math.PI * 2); ctx.fill();
  void t;
}

function drawTail(ctx, f, t) {
  // Horizontal stabiliser, nearest the camera.
  const y = 150;
  const grad = ctx.createLinearGradient(0, y - 16, 0, y + 22);
  grad.addColorStop(0, '#ff9326');
  grad.addColorStop(1, '#c85a06');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-138, y + 8);
  ctx.quadraticCurveTo(-142, y - 14, -104, y - 16);
  ctx.lineTo(104, y - 16);
  ctx.quadraticCurveTo(142, y - 14, 138, y + 8);
  ctx.quadraticCurveTo(0, y + 30, -138, y + 8);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(80,32,2,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = 'rgba(255,240,205,0.92)';
  ctx.fillRect(-122, y - 15, 20, 30);
  ctx.fillRect(102, y - 15, 20, 30);
  // Vertical fin and striped rudder, deflecting with the turn.
  const deflect = clamp(-f.bank, -1, 1) * 10;
  ctx.fillStyle = '#f07f16';
  ctx.beginPath();
  ctx.moveTo(-6, 158);
  ctx.quadraticCurveTo(-8, 96, 6, 78);
  ctx.quadraticCurveTo(30, 84, 34 + deflect, 118);
  ctx.quadraticCurveTo(30 + deflect, 146, 16, 160);
  ctx.closePath(); ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#0e5f63';
  ctx.fillRect(14, 74, 12, 90);
  ctx.fillStyle = '#fff6df';
  ctx.fillRect(26, 74, 9, 90);
  ctx.restore();
  void t;
}

function drawGear(ctx) {
  ctx.strokeStyle = '#4c3420';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(side * 22, 62); ctx.lineTo(side * 64, 112); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(side * 40, 58); ctx.lineTo(side * 64, 112); ctx.stroke();
    // Snow ski with an upturned tip.
    ctx.strokeStyle = '#8a5a30';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(side * 64 - 44, 122);
    ctx.lineTo(side * 64 + 38, 122);
    ctx.quadraticCurveTo(side * 64 + 56, 120, side * 64 + 58, 106);
    ctx.stroke();
    ctx.strokeStyle = '#4c3420';
    ctx.lineWidth = 6;
  }
  ctx.beginPath(); ctx.moveTo(-64, 112); ctx.lineTo(64, 112); ctx.stroke();
}

function drawPilot(ctx, t) {
  // Cockpit coaming.
  ctx.fillStyle = '#3a2413';
  ctx.beginPath(); ctx.ellipse(0, 26, 27, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#180f08';
  ctx.beginPath(); ctx.ellipse(0, 27, 22, 15, 0, 0, Math.PI * 2); ctx.fill();
  // Windscreen glint ahead of the pilot.
  ctx.fillStyle = 'rgba(170,225,255,0.4)';
  ctx.beginPath();
  ctx.moveTo(-17, 8); ctx.lineTo(17, 8); ctx.lineTo(12, -14); ctx.lineTo(-12, -14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,255,0.65)'; ctx.lineWidth = 1.6; ctx.stroke();
  // Leather helmet, goggles strap, cream scarf streaming in the slipstream.
  ctx.fillStyle = '#6e4520';
  ctx.beginPath(); ctx.arc(0, 24, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a5a30';
  ctx.beginPath(); ctx.arc(0, 20, 15, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c1c0e'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-15, 22); ctx.lineTo(15, 22); ctx.stroke();
  const flutter = Math.sin(t * 11) * 5;
  ctx.fillStyle = '#fff0cd';
  ctx.beginPath();
  ctx.moveTo(-8, 36);
  ctx.quadraticCurveTo(-26, 52 + flutter, -34, 84 + flutter * 1.6);
  ctx.quadraticCurveTo(-18, 88 + flutter, -6, 62);
  ctx.quadraticCurveTo(2, 48, 8, 38);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 38);
  ctx.quadraticCurveTo(20, 56 - flutter, 24, 80 - flutter);
  ctx.quadraticCurveTo(12, 82, 4, 58);
  ctx.closePath(); ctx.fill();
}

function drawNavLights(ctx, t) {
  const strobe = (t % 1.15) < 0.07;
  const light = (x, y, colour, r) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 4.2);
    glow.addColorStop(0, colour);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(x, y, r * 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.fill();
  };
  light(-302, -84, 'rgba(255,60,50,0.9)', 5);   // port red
  light(302, -84, 'rgba(60,255,120,0.9)', 5);   // starboard green
  light(0, 168, 'rgba(255,246,220,0.85)', 4);   // tail white
  if (strobe) light(0, -104, 'rgba(255,255,255,0.95)', 6);
  // Warm cockpit lamp glow spilling over the lower wing roots.
  const lamp = ctx.createRadialGradient(0, 30, 4, 0, 30, 120);
  lamp.addColorStop(0, 'rgba(255,190,100,0.20)');
  lamp.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(0, 30, 120, 0, Math.PI * 2); ctx.fill();
}

function drawExhaust(ctx, f, t) {
  for (let i = 0; i < 7; i++) {
    const phase = (t * 2.6 + i / 7) % 1;
    const x = (i % 2 === 0 ? -26 : 26) + Math.sin(phase * 9 + i) * 8;
    const y = -34 + phase * 150;
    const r = 5 + phase * 17;
    ctx.fillStyle = `rgba(205,220,235,${(0.09 * (1 - phase) * (0.4 + f.throttle)).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}
