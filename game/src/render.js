// render.js — chase-camera projection and the night scene: aurora sky,
// snow-fjord terrain mesh, pine forest, village lights, lighthouse beam,
// glowing mail rings and the lit runway.

import { terrainHeight, fjordCentre, noise2, VILLAGE, LIGHTHOUSE, RUNWAY } from './world.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
const FOCAL = 760;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;

function mixColor(a, b, t) {
  return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
}
const css = (c, alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;

// Night palette: moonlit snow, pine shadow, fjord water, aurora teal.
const PAL = {
  waterDeep: [6, 30, 54], waterAurora: [14, 88, 80], shore: [104, 138, 168],
  pineSlope: [13, 44, 38], rock: [44, 60, 80], snow: [164, 194, 222],
  snowPeak: [204, 228, 248], fog: [11, 28, 50],
};

export class Renderer {
  constructor(ctx, forest, houses, stars) {
    this.ctx = ctx;
    this.forest = forest;
    this.houses = houses;
    this.stars = stars;
    this.cam = { x: 0, y: 0, z: 0, heading: 0, pitch: 0, bank: 0 };
    this.nextRingScreen = null;
    this.snow = [];
    let s = 987654321;
    const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967295; };
    for (let i = 0; i < 240; i++) {
      this.snow.push({ x: rnd() * VIEW_W, y: rnd() * VIEW_H, r: 0.8 + rnd() * 2.1, drift: 12 + rnd() * 38 });
    }
  }

  // Place the camera behind and above the biplane, looking over its nose.
  placeCamera(f) {
    const back = 30, up = 8.5;
    this.cam.x = f.x - Math.sin(f.heading) * back;
    this.cam.z = f.z - Math.cos(f.heading) * back;
    this.cam.y = f.y + up;
    this.cam.heading = f.heading;
    this.cam.pitch = f.pitch * 0.55 - 0.045;
    this.cam.bank = f.bank;
    this.fwdX = Math.sin(f.heading); this.fwdZ = Math.cos(f.heading);
    this.rightX = Math.cos(f.heading); this.rightZ = -Math.sin(f.heading);
  }

  // World point -> screen point (null when behind the camera).
  project(x, y, z) {
    const rx = x - this.cam.x, rz = z - this.cam.z, ry = y - this.cam.y;
    const camX = rx * this.rightX + rz * this.rightZ;
    const camZ = rx * this.fwdX + rz * this.fwdZ;
    const cp = Math.cos(this.cam.pitch), sp = Math.sin(this.cam.pitch);
    const depth = ry * sp + camZ * cp;
    if (depth < 4) return null;
    const upY = ry * cp - camZ * sp;
    let sx = VIEW_W / 2 + (camX / depth) * FOCAL;
    let sy = VIEW_H * 0.46 - (upY / depth) * FOCAL;
    // The world rolls against the bank, but only part-way: the camera
    // steadies itself like a pilot's head.
    const roll = -this.cam.bank * 0.52;
    const dx = sx - VIEW_W / 2, dy = sy - VIEW_H * 0.46;
    const cr = Math.cos(roll), sr = Math.sin(roll);
    sx = VIEW_W / 2 + dx * cr - dy * sr;
    sy = VIEW_H * 0.46 + dx * sr + dy * cr;
    return { x: sx, y: sy, depth, scale: FOCAL / depth };
  }

  drawScene(f, t) {
    this.placeCamera(f);
    this.drawSky(f, t);
    this.drawAurora(f, t);
    this.drawFarPeaks(f);
    this.drawTerrain(f, t);
    this.drawRunway(f, t);
    this.drawVillage(f);
    this.drawLighthouse(f, t);
    this.drawForest(f);
    this.drawRings(f, t);
    this.drawSnow(f, t);
  }

  drawSky(f, t) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H * 0.72);
    grad.addColorStop(0, '#02061a');
    grad.addColorStop(0.45, '#071630');
    grad.addColorStop(0.78, '#0d2c46');
    grad.addColorStop(1, '#14405a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    // Stars on the dome, wheeling slowly as the heading changes.
    for (const star of this.stars) {
      let rel = star.az - f.heading;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      if (Math.abs(rel) > 1.15) continue;
      const sx = VIEW_W / 2 + Math.tan(rel) * FOCAL;
      const sy = VIEW_H * 0.46 - Math.tan(star.el - this.cam.pitch) * FOCAL;
      if (sy < -4 || sy > VIEW_H * 0.62) continue;
      const tw = 0.65 + 0.35 * Math.sin(t * 2.1 + star.tw);
      ctx.fillStyle = `rgba(220,238,255,${(star.mag * tw).toFixed(3)})`;
      const r = star.mag > 0.82 ? 1.9 : 1.15;
      ctx.fillRect(sx - r / 2, sy - r / 2, r, r);
    }
    // Crescent moon, fixed over the north-east ridge.
    let rel = 0.72 - f.heading;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    if (Math.abs(rel) < 1.1) {
      const mx = VIEW_W / 2 + Math.tan(rel) * FOCAL;
      const my = VIEW_H * 0.46 - Math.tan(0.58 - this.cam.pitch) * FOCAL;
      const glow = ctx.createRadialGradient(mx, my, 4, mx, my, 90);
      glow.addColorStop(0, 'rgba(200,228,255,0.5)');
      glow.addColorStop(1, 'rgba(200,228,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(mx, my, 90, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e9f3ff';
      ctx.beginPath(); ctx.arc(mx, my, 27, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#081a36';
      ctx.beginPath(); ctx.arc(mx + 13, my - 6, 24, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Three aurora curtains: sine ribbons with ray striations, additive glow.
  drawAurora(f, t) {
    const ctx = this.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const ribbons = [
      { base: 96, amp: 44, hue: '64,255,170', alpha: 0.34, speed: 0.16, k: 0.0038, drop: 210 },
      { base: 150, amp: 58, hue: '52,230,205', alpha: 0.24, speed: -0.11, k: 0.0027, drop: 250 },
      { base: 58, amp: 30, hue: '150,110,255', alpha: 0.16, speed: 0.08, k: 0.0051, drop: 150 },
    ];
    for (const rb of ribbons) {
      const phase = t * rb.speed + f.heading * 1.6;
      const top = [];
      for (let x = -40; x <= VIEW_W + 40; x += 26) {
        const y = rb.base + Math.sin(x * rb.k + phase) * rb.amp
          + Math.sin(x * rb.k * 2.7 - phase * 1.7) * rb.amp * 0.34
          - this.cam.pitch * 320;
        top.push([x, y]);
      }
      const grad = ctx.createLinearGradient(0, rb.base - rb.amp, 0, rb.base + rb.drop);
      grad.addColorStop(0, `rgba(${rb.hue},0)`);
      grad.addColorStop(0.22, `rgba(${rb.hue},${rb.alpha})`);
      grad.addColorStop(1, `rgba(${rb.hue},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(top[0][0], top[0][1]);
      for (const [x, y] of top) ctx.lineTo(x, y);
      for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1] + rb.drop);
      ctx.closePath(); ctx.fill();
      // Rays hanging from the curtain's lower edge.
      ctx.lineWidth = 5;
      for (let i = 0; i < top.length; i++) {
        const [x, y] = top[i];
        const ray = 0.5 + 0.5 * Math.sin(x * 0.045 + t * 0.9 + rb.base);
        ctx.strokeStyle = `rgba(${rb.hue},${(rb.alpha * 0.35 * ray).toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(x - 14, y + rb.drop * 0.82); ctx.stroke();
      }
    }
    ctx.restore();
  }

  drawFarPeaks(f) {
    const ctx = this.ctx;
    const layers = [
      { base: VIEW_H * 0.545, height: 190, colour: '#10283f', k: 0.0016, shift: 260 },
      { base: VIEW_H * 0.575, height: 130, colour: '#0b1e33', k: 0.0028, shift: 520 },
    ];
    for (const layer of layers) {
      ctx.fillStyle = layer.colour;
      ctx.beginPath();
      ctx.moveTo(-20, VIEW_H);
      for (let x = -20; x <= VIEW_W + 20; x += 22) {
        const n = noise2((x + f.heading * layer.shift) * layer.k, layer.shift * 0.01);
        const y = layer.base - Math.pow(n, 1.7) * layer.height + this.cam.pitch * 260;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(VIEW_W + 20, VIEW_H);
      ctx.closePath(); ctx.fill();
    }
  }

  // Terrain as a heading-aligned mesh of shaded quads, far rows first.
  drawTerrain(f, t) {
    const ctx = this.ctx;
    const rows = [];
    let dist = 55;
    while (dist < 5600) { rows.push(dist); dist = dist * 1.13 + 22; }
    const cols = 61;
    const grid = [];
    for (const d of rows) {
      const row = [];
      const halfWidth = d * 1.22 + 130;
      for (let c = 0; c < cols; c++) {
        const lat = (c / (cols - 1) * 2 - 1) * halfWidth;
        const wx = this.cam.x + this.fwdX * d + this.rightX * lat;
        const wz = this.cam.z + this.fwdZ * d + this.rightZ * lat;
        const h = terrainHeight(wx, wz);
        row.push({ wx, wz, h, p: this.project(wx, Math.max(h, 0), wz) });
      }
      grid.push(row);
    }
    for (let r = grid.length - 2; r >= 0; r--) {
      const d = rows[r];
      const fogT = clamp((d - 900) / 4300, 0, 0.82);
      for (let c = 0; c < cols - 1; c++) {
        const a = grid[r][c], b = grid[r][c + 1], e = grid[r + 1][c + 1], g = grid[r + 1][c];
        if (!a.p || !b.p || !e.p || !g.p) continue;
        const h = (a.h + b.h + e.h + g.h) / 4;
        let colour;
        if (h < 1.6) {
          const streak = noise2(a.wx * 0.012, a.wz * 0.0016 - t * 0.008);
          colour = mixColor(PAL.waterDeep, PAL.waterAurora, clamp((streak - 0.42) * 1.7, 0, 0.75));
          const moonGlitter = noise2(a.wx * 0.09 + 31, a.wz * 0.09 - t * 0.05);
          if (moonGlitter > 0.86) colour = mixColor(colour, [190, 220, 245], 0.5);
        } else if (h < 26) colour = mixColor(PAL.shore, PAL.snow, h / 26);
        else if (h < 150) colour = mixColor(PAL.pineSlope, PAL.rock, (h - 26) / 220);
        else if (h < 300) colour = mixColor(PAL.rock, PAL.snow, (h - 150) / 150);
        else colour = mixColor(PAL.snow, PAL.snowPeak, clamp((h - 300) / 220, 0, 1));
        // Slope shading from the height step across the quad.
        const shade = clamp(0.86 + (b.h - a.h) * 0.0022 + (g.h - a.h) * 0.0008, 0.66, 1.06);
        colour = mixColor(colour.map((v) => clamp(Math.round(v * shade), 0, 255)), PAL.fog, fogT);
        ctx.fillStyle = css(colour);
        ctx.beginPath();
        ctx.moveTo(a.p.x, a.p.y); ctx.lineTo(b.p.x, b.p.y);
        ctx.lineTo(e.p.x, e.p.y); ctx.lineTo(g.p.x, g.p.y);
        ctx.closePath(); ctx.fill();
      }
    }
  }

  drawForest(f) {
    const ctx = this.ctx;
    const visible = [];
    for (const tree of this.forest) {
      const rx = tree.x - this.cam.x, rz = tree.z - this.cam.z;
      const along = rx * this.fwdX + rz * this.fwdZ;
      if (along < 30 || along > 3000) continue;
      const lat = rx * this.rightX + rz * this.rightZ;
      if (Math.abs(lat) > along * 1.25 + 160) continue;
      visible.push({ tree, along });
    }
    visible.sort((a, b) => b.along - a.along);
    for (const { tree, along } of visible) {
      const base = this.project(tree.x, tree.y, tree.z);
      if (!base) continue;
      const hPx = tree.size * base.scale;
      if (hPx < 2.5) continue;
      const fog = clamp((along - 700) / 2300, 0, 0.8);
      const dark = mixColor([10, 38, 32], PAL.fog, fog);
      const lit = mixColor([22, 72, 56], PAL.fog, fog);
      const w = hPx * 0.34;
      ctx.fillStyle = css(dark);
      ctx.fillRect(base.x - hPx * 0.03, base.y - hPx * 0.18, hPx * 0.06, hPx * 0.18);
      for (let tier = 0; tier < 3; tier++) {
        const ty = base.y - hPx * (0.12 + tier * 0.27);
        const tw = w * (1 - tier * 0.26);
        const th = hPx * 0.42;
        ctx.fillStyle = css(tier === 2 ? lit : dark);
        ctx.beginPath();
        ctx.moveTo(base.x - tw, ty);
        ctx.lineTo(base.x + tree.lean * hPx, ty - th);
        ctx.lineTo(base.x + tw, ty);
        ctx.closePath(); ctx.fill();
      }
      // Snow cap catching the moonlight.
      ctx.fillStyle = css(mixColor([190, 215, 238], PAL.fog, fog), 0.85);
      ctx.beginPath();
      ctx.moveTo(base.x - w * 0.2, base.y - hPx * 0.86);
      ctx.lineTo(base.x + tree.lean * hPx, base.y - hPx * 1.04);
      ctx.lineTo(base.x + w * 0.2, base.y - hPx * 0.86);
      ctx.closePath(); ctx.fill();
    }
  }

  drawVillage(f) {
    const ctx = this.ctx;
    const sorted = [...this.houses].map((house) => {
      const rx = house.x - this.cam.x, rz = house.z - this.cam.z;
      return { house, along: rx * this.fwdX + rz * this.fwdZ };
    }).filter((v) => v.along > 20 && v.along < 4200).sort((a, b) => b.along - a.along);
    for (const { house } of sorted) {
      const p = this.project(house.x, house.y, house.z);
      if (!p) continue;
      const wPx = house.w * p.scale, hPx = house.h * p.scale;
      if (wPx < 2) continue;
      // Warm halo so the village reads as inhabited from altitude.
      const glow = ctx.createRadialGradient(p.x, p.y - hPx / 2, 1, p.x, p.y - hPx / 2, wPx * 1.5);
      glow.addColorStop(0, `rgba(255,176,84,${0.16 * house.warm})`);
      glow.addColorStop(1, 'rgba(255,176,84,0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(p.x, p.y - hPx / 2, wPx * 1.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#233248';
      ctx.fillRect(p.x - wPx / 2, p.y - hPx, wPx, hPx);
      ctx.fillStyle = '#d7e6f4'; // snow roof
      ctx.beginPath();
      ctx.moveTo(p.x - wPx * 0.62, p.y - hPx);
      ctx.lineTo(p.x, p.y - hPx * 1.5);
      ctx.lineTo(p.x + wPx * 0.62, p.y - hPx);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(255,196,96,${0.75 + house.warm * 0.25})`;
      const winW = Math.max(1.4, wPx * 0.13), winH = Math.max(1.6, hPx * 0.24);
      for (let i = 0; i < house.windows; i++) {
        const wx = p.x - wPx * 0.36 + (i % 3) * wPx * 0.3;
        const wy = p.y - hPx * 0.72 + Math.floor(i / 3) * hPx * 0.36;
        ctx.fillRect(wx, wy, winW, winH);
      }
    }
    // Village name beacon when it is the scenery ahead.
    const vp = this.project(VILLAGE.x, 90, VILLAGE.z);
    if (vp && vp.depth < 2600) this.label(vp.x, vp.y, 'FJORDHAMN', 'rgba(255,205,140,0.85)');
  }

  drawLighthouse(f, t) {
    const ctx = this.ctx;
    const baseY = Math.max(terrainHeight(LIGHTHOUSE.x, LIGHTHOUSE.z), 6);
    const lampY = baseY + 108;
    const lamp = this.project(LIGHTHOUSE.x, lampY, LIGHTHOUSE.z);
    if (!lamp || lamp.depth > 5200) return;
    // Rotating double beam, drawn under the tower.
    const beamAngle = t * 0.55;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const dir of [beamAngle, beamAngle + Math.PI]) {
      const endX = LIGHTHOUSE.x + Math.sin(dir) * 1050;
      const endZ = LIGHTHOUSE.z + Math.cos(dir) * 1050;
      const end = this.project(endX, lampY - 26, endZ);
      if (!end) continue;
      const spread = 46 * lamp.scale + 10;
      const grad = ctx.createLinearGradient(lamp.x, lamp.y, end.x, end.y);
      grad.addColorStop(0, 'rgba(255,238,180,0.42)');
      grad.addColorStop(1, 'rgba(255,238,180,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y);
      ctx.lineTo(end.x, end.y - spread);
      ctx.lineTo(end.x, end.y + spread);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Striped tower.
    const base = this.project(LIGHTHOUSE.x, baseY, LIGHTHOUSE.z);
    if (!base) return;
    const towerH = base.y - lamp.y;
    const wBase = Math.max(3, 15 * base.scale), wTop = Math.max(2, 9 * lamp.scale);
    for (let i = 0; i < 5; i++) {
      const y0 = base.y - towerH * (i / 5), y1 = base.y - towerH * ((i + 1) / 5);
      const w0 = lerp(wBase, wTop, i / 5), w1 = lerp(wBase, wTop, (i + 1) / 5);
      ctx.fillStyle = i % 2 === 0 ? '#c33d2e' : '#e8eef4';
      ctx.beginPath();
      ctx.moveTo(base.x - w0 / 2, y0); ctx.lineTo(base.x + w0 / 2, y0);
      ctx.lineTo(lamp.x + w1 / 2, y1); ctx.lineTo(lamp.x - w1 / 2, y1);
      ctx.closePath(); ctx.fill();
    }
    const lampGlow = ctx.createRadialGradient(lamp.x, lamp.y, 1, lamp.x, lamp.y, 42 * lamp.scale + 12);
    lampGlow.addColorStop(0, 'rgba(255,244,190,0.95)');
    lampGlow.addColorStop(0.25, 'rgba(255,220,130,0.45)');
    lampGlow.addColorStop(1, 'rgba(255,220,130,0)');
    ctx.fillStyle = lampGlow;
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, 42 * lamp.scale + 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.arc(lamp.x, lamp.y, Math.max(2.2, 5.5 * lamp.scale), 0, Math.PI * 2); ctx.fill();
    if (lamp.depth < 2800) this.label(lamp.x, lamp.y - 26 * lamp.scale - 14, 'AURORA LIGHT', 'rgba(255,236,180,0.9)');
  }

  drawRings(f, t) {
    const ctx = this.ctx;
    this.nextRingScreen = null;
    const ordered = [...f.rings].sort((a, b) => {
      const da = Math.hypot(a.x - this.cam.x, a.z - this.cam.z);
      const db = Math.hypot(b.x - this.cam.x, b.z - this.cam.z);
      return db - da;
    });
    for (const ring of ordered) {
      const centre = this.project(ring.x, ring.y, ring.z);
      if (!centre || centre.depth > 4600) continue;
      const isNext = ring.index === f.nextRing;
      const pulse = isNext ? 1 + Math.sin(t * 4.2) * 0.045 : 1;
      const radius = ring.radius * pulse;
      const points = [];
      for (let i = 0; i <= 44; i++) {
        const a = (i / 44) * Math.PI * 2;
        const p = this.project(ring.x + Math.cos(a) * radius, ring.y + Math.sin(a) * radius, ring.z);
        if (p) points.push(p);
      }
      if (points.length < 8) continue;
      let colour = '64,224,208'; // upcoming teal
      if (ring.passed) colour = '110,255,150';
      else if (ring.missed) colour = '255,110,90';
      else if (isNext) colour = '255,196,64'; // the live target burns gold
      const width = clamp(radius * centre.scale * 0.085, 2.2, 15);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(${colour},0.22)`;
      ctx.lineWidth = width * 3.1;
      ctx.beginPath();
      points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.strokeStyle = `rgba(${colour},${ring.passed || ring.missed ? 0.55 : 0.96})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      // Bulbs around the hoop.
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + t * (isNext ? 0.7 : 0.12);
        const p = this.project(ring.x + Math.cos(a) * radius, ring.y + Math.sin(a) * radius, ring.z);
        if (!p) continue;
        ctx.fillStyle = `rgba(255,246,214,${isNext ? 0.95 : 0.55})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, clamp(width * 0.42, 1.2, 5), 0, Math.PI * 2); ctx.fill();
      }
      if (isNext) {
        this.nextRingScreen = { x: centre.x, y: centre.y, depth: centre.depth };
        // Light pillar so the target reads through the ridges.
        const foot = this.project(ring.x, Math.max(terrainHeight(ring.x, ring.z), 0), ring.z);
        if (foot) {
          const grad = ctx.createLinearGradient(0, centre.y, 0, foot.y);
          grad.addColorStop(0, 'rgba(255,196,64,0.30)');
          grad.addColorStop(1, 'rgba(255,196,64,0)');
          ctx.fillStyle = grad;
          const w = clamp(width * 1.5, 3, 18);
          ctx.fillRect(centre.x - w / 2, centre.y, w, foot.y - centre.y);
        }
        const dist = Math.round(Math.hypot(ring.x - f.x, ring.z - f.z));
        this.label(centre.x, centre.y - radius * centre.scale - 16,
          `MAIL RING ${ring.index + 1} · ${dist} m`, 'rgba(255,214,110,0.95)');
      }
    }
  }

  drawRunway(f, t) {
    const ctx = this.ctx;
    const half = RUNWAY.length / 2, hw = RUNWAY.width / 2;
    const corners = [
      [RUNWAY.x - hw, RUNWAY.z - half], [RUNWAY.x + hw, RUNWAY.z - half],
      [RUNWAY.x + hw, RUNWAY.z + half], [RUNWAY.x - hw, RUNWAY.z + half],
    ].map(([x, z]) => this.project(x, RUNWAY.elevation, z));
    if (corners.some((p) => !p)) return;
    if (corners[0].depth > 6000) return;
    ctx.fillStyle = '#2a3c55';
    ctx.beginPath();
    corners.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath(); ctx.fill();
    // Snow cleared to the edges.
    ctx.strokeStyle = 'rgba(220,236,250,0.75)';
    ctx.lineWidth = clamp(3 * corners[0].scale, 1, 5);
    ctx.stroke();
    const line = (x0, z0, x1, z1, style, widthM) => {
      const a = this.project(x0, RUNWAY.elevation + 0.4, z0);
      const b = this.project(x1, RUNWAY.elevation + 0.4, z1);
      if (!a || !b) return;
      ctx.strokeStyle = style;
      ctx.lineWidth = clamp(widthM * a.scale, 1, 9);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    };
    // Threshold piano keys and centreline dashes.
    for (let i = -3; i <= 3; i++) {
      line(RUNWAY.x + i * 8, RUNWAY.z - half + 12, RUNWAY.x + i * 8, RUNWAY.z - half + 74,
        'rgba(240,248,255,0.92)', 3.4);
    }
    for (let z = RUNWAY.z - half + 110; z < RUNWAY.z + half - 60; z += 92) {
      line(RUNWAY.x, z, RUNWAY.x, z + 46, 'rgba(240,248,255,0.8)', 2.6);
    }
    // Edge lights and the approach light ladder running out over the water.
    const dot = (x, y, z, style, rM) => {
      const p = this.project(x, y, z);
      if (!p) return;
      ctx.fillStyle = style;
      ctx.beginPath(); ctx.arc(p.x, p.y, clamp(rM * p.scale, 1.1, 5.5), 0, Math.PI * 2); ctx.fill();
    };
    for (let z = RUNWAY.z - half; z <= RUNWAY.z + half; z += 82) {
      dot(RUNWAY.x - hw - 5, RUNWAY.elevation + 1.4, z, 'rgba(255,205,110,0.95)', 1.5);
      dot(RUNWAY.x + hw + 5, RUNWAY.elevation + 1.4, z, 'rgba(255,205,110,0.95)', 1.5);
    }
    for (let i = 1; i <= 7; i++) {
      const z = RUNWAY.z - half - i * 88;
      const flash = (Math.floor(t * 2.4) % 7) === (7 - i);
      dot(RUNWAY.x, 3, z, flash ? 'rgba(255,255,230,1)' : 'rgba(160,230,255,0.75)', flash ? 2.6 : 1.7);
      if (i % 2 === 0) {
        dot(RUNWAY.x - 15, 3, z, 'rgba(160,230,255,0.6)', 1.3);
        dot(RUNWAY.x + 15, 3, z, 'rgba(160,230,255,0.6)', 1.3);
      }
    }
    // PAPI lights beside the touchdown zone.
    for (let i = 0; i < 4; i++) {
      const onPath = f.y - RUNWAY.elevation > 55 + i * 16;
      dot(RUNWAY.x - hw - 14 - i * 7, RUNWAY.elevation + 2, RUNWAY.z - half + 190,
        onPath ? 'rgba(255,240,220,0.98)' : 'rgba(255,80,60,0.98)', 1.9);
    }
    const labelP = this.project(RUNWAY.x, 185, RUNWAY.z - half);
    if (labelP && labelP.depth < 3400) {
      this.label(labelP.x, labelP.y, 'NORTHLIGHT STRIP · LAND HERE', 'rgba(170,230,255,0.92)');
    }
    void fjordCentre;
  }

  drawSnow(f, t) {
    const ctx = this.ctx;
    const rush = clamp(f.speed / 130, 0.3, 1.5);
    ctx.fillStyle = 'rgba(235,245,255,0.8)';
    for (const flake of this.snow) {
      const y = (flake.y + t * flake.drift * rush) % VIEW_H;
      const x = (flake.x + Math.sin(t * 0.7 + flake.y) * 16 - f.bank * 60 + VIEW_W) % VIEW_W;
      ctx.globalAlpha = 0.25 + (flake.r / 3) * 0.55;
      ctx.beginPath(); ctx.arc(x, y, flake.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  label(x, y, text, style) {
    const ctx = this.ctx;
    ctx.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    const w = ctx.measureText(text).width + 16;
    ctx.fillStyle = 'rgba(4,16,30,0.62)';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - 13, w, 21, 6); ctx.fill();
    ctx.fillStyle = style;
    ctx.fillText(text, x, y + 2);
  }
}
