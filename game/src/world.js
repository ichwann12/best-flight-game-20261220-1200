// world.js — the seeded night fjord: terrain height, the mail course of
// glowing rings, pine forest, the village, the lighthouse and the runway.
// Everything here is deterministic: the same seed grows the same fjord.

export const WORLD = {
  seed: 20261220,
  waterLevel: 0,
  courseLength: 13800, // metres from the start gate to the runway threshold
  ringCount: 12,
  ringRadius: 46,
};

// Small deterministic PRNG (mulberry32) so the world never changes between runs.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 2D value noise on a hashed lattice, smoothstep-interpolated.
function lattice(ix, iz) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(WORLD.seed, 974634);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
export function noise2(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = lattice(ix, iz), b = lattice(ix + 1, iz);
  const c = lattice(ix, iz + 1), d = lattice(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
function fbm(x, z) {
  return noise2(x, z) * 0.55 + noise2(x * 2.13 + 7.3, z * 2.13 + 3.1) * 0.3
       + noise2(x * 4.7 + 13.7, z * 4.7 + 9.2) * 0.15;
}

// The fjord bends gently north; its centreline is where the mail route runs.
export function fjordCentre(z) {
  return 420 * Math.sin(z * 0.00042) + 190 * Math.sin(z * 0.00113 + 1.7);
}

// Terrain height in metres. Open water along the centreline, pine slopes,
// then snow ridges. A flat shelf is carved for the village and the runway.
export function terrainHeight(x, z) {
  const d = Math.abs(x - fjordCentre(z));
  const shore = Math.max(0, d - 300) / 1050;
  let h = Math.pow(shore, 1.35) * 430;
  h += (fbm(x * 0.0016, z * 0.0016) - 0.42) * 175 * Math.min(1, shore * 1.6);
  h += (fbm(x * 0.006 + 40, z * 0.006) - 0.5) * 26 * Math.min(1, shore * 2.2);
  if (d < 300) h = Math.min(h, -6 + d * 0.012); // the water channel itself
  // Village shelf on the east shore.
  const vx = fjordCentre(4700) + 330, vz = 4700;
  const vd = Math.hypot(x - vx, z - vz);
  if (vd < 520) h = h * (vd / 520) + 14 * (1 - vd / 520);
  // Runway shelf at the head of the fjord.
  const rx = fjordCentre(WORLD.courseLength), rz = WORLD.courseLength + 420;
  const rd = Math.hypot((x - rx) * 0.55, z - rz);
  if (rd < 900) h = h * Math.min(1, rd / 900) + 8 * (1 - Math.min(1, rd / 900));
  // Lighthouse rock on the west point.
  const lx = fjordCentre(9600) - 300, lz = 9600;
  const ld = Math.hypot(x - lx, z - lz);
  if (ld < 260) h = Math.max(h, 34 * (1 - ld / 260));
  return h;
}

export const VILLAGE = { x: fjordCentre(4700) + 330, z: 4700, name: 'Fjordhamn' };
export const LIGHTHOUSE = { x: fjordCentre(9600) - 300, z: 9600, name: 'Aurora Light' };
export const RUNWAY = {
  x: fjordCentre(WORLD.courseLength), z: WORLD.courseLength + 420,
  length: 980, width: 64, headingDeg: 0, elevation: 8, name: 'Northlight Strip',
};

// The twelve mail rings: threaded between the ridges, alternating altitude
// and lateral offset so the pilot must work throttle, bank and pitch.
export function buildCourse() {
  const rng = makeRng(WORLD.seed ^ 0x5eed);
  const rings = [];
  const altitudes = [300, 210, 380, 160, 330, 240, 420, 190, 350, 260, 310, 220];
  for (let i = 0; i < WORLD.ringCount; i++) {
    const z = 950 + i * 985;
    const sway = (i % 2 === 0 ? -1 : 1) * (60 + rng() * 90);
    rings.push({
      index: i, z, x: fjordCentre(z) + sway, y: altitudes[i],
      radius: WORLD.ringRadius, passed: false, missed: false,
    });
  }
  return rings;
}

// Pine forest: seeded trees on the slopes above the waterline.
export function buildForest(count = 2600) {
  const rng = makeRng(WORLD.seed ^ 0x71ee);
  const trees = [];
  let guard = 0;
  while (trees.length < count && guard++ < count * 30) {
    const z = -600 + rng() * 15800;
    const side = rng() < 0.5 ? -1 : 1;
    const x = fjordCentre(z) + side * (240 + rng() * 1150);
    const y = terrainHeight(x, z);
    if (y < 6 || y > 430) continue;
    trees.push({ x, z, y, size: 13 + rng() * 15, lean: (rng() - 0.5) * 0.08, hue: rng() });
  }
  trees.sort((a, b) => a.z - b.z);
  return trees;
}

// Village houses with lit windows, clustered on the east-shore shelf.
export function buildVillage() {
  const rng = makeRng(WORLD.seed ^ 0xbeef);
  const houses = [];
  for (let i = 0; i < 64; i++) {
    const a = rng() * Math.PI * 2, r = 40 + Math.pow(rng(), 0.7) * 330;
    const x = VILLAGE.x + Math.cos(a) * r, z = VILLAGE.z + Math.sin(a) * r * 1.35;
    const y = terrainHeight(x, z);
    if (y < 3) continue;
    houses.push({
      x, z, y, w: 16 + rng() * 16, d: 14 + rng() * 12, h: 10 + rng() * 9,
      rot: rng() * Math.PI, warm: 0.55 + rng() * 0.45, windows: 2 + Math.floor(rng() * 4),
    });
  }
  return houses;
}

// Stars: fixed points on the celestial dome, drawn in screen space.
export function buildStars(count = 420) {
  const rng = makeRng(WORLD.seed ^ 0x57a2);
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({ az: rng() * Math.PI * 2, el: Math.pow(rng(), 1.6) * 1.25 + 0.03,
                 mag: 0.35 + rng() * 0.65, tw: rng() * Math.PI * 2 });
  }
  return stars;
}
