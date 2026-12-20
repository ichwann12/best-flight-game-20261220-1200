// shots.js — deterministic scenic poses for the maker's screenshots.
// Open game/index.html?shot=1..4 and the autopilot holds each pose:
// 1 cover chase to a gold ring, 2 low over the village, 3 banking past
// the lighthouse ring, 4 final approach with instruments lit.

import { fjordCentre, RUNWAY } from './world.js';

export function shotFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const n = Number(params.get('shot'));
  return Number.isInteger(n) && n >= 1 && n <= 4 ? n : 0;
}

export function applyShotPose(f, shot) {
  const poses = {
    1: { z: 600, y: 238, bank: -0.16, pitch: 0.06, speed: 104, throttle: 0.72,
         nextRing: 0, passed: 0, score: 0, combo: 0, timeLeft: 287, fuel: 96,
         message: 'THREAD THE GOLD RING' },
    2: { z: 4050, y: 165, bank: 0.3, pitch: -0.02, speed: 112, throttle: 0.66,
         nextRing: 4, passed: 4, score: 2480, combo: 4, timeLeft: 221, fuel: 78,
         message: 'FJORDHAMN BELOW — LAMPS LIT' },
    3: { z: 9000, y: 215, bank: 0.45, pitch: 0.07, speed: 98, throttle: 0.8,
         nextRing: 9, passed: 9, score: 5900, combo: 6, timeLeft: 142, fuel: 54,
         message: 'BANKING PAST AURORA LIGHT' },
    4: { z: RUNWAY.z - RUNWAY.length / 2 - 560, y: 148, bank: -0.1, pitch: -0.06,
         speed: 76, throttle: 0.34, nextRing: 12, passed: 12, score: 8940,
         combo: 0, timeLeft: 96, fuel: 31,
         message: 'FINAL APPROACH — NORTHLIGHT STRIP' },
  };
  const pose = poses[shot];
  if (!pose) return 0;
  f.z = pose.z;
  // Lateral placement frames the subject: ring left of the nose on the
  // cover, village to starboard, lighthouse to port, runway dead ahead.
  if (shot === 1) f.x = f.rings[0].x + 58;
  else if (shot === 2) f.x = fjordCentre(pose.z) - 90;
  else if (shot === 3) f.x = fjordCentre(pose.z) + 40;
  else f.x = RUNWAY.x - 135; // correcting onto the centreline, strip in view
  f.y = pose.y;
  f.bank = pose.bank;
  f.pitch = pose.pitch;
  f.speed = pose.speed;
  f.throttle = pose.throttle;
  f.heading = shot === 4 ? 0.07
    : Math.atan2(fjordCentre(pose.z + 700) - fjordCentre(pose.z), 700) + (shot === 2 ? 0.1 : 0);
  f.nextRing = pose.nextRing;
  f.ringsPassed = pose.passed;
  f.score = pose.score;
  f.combo = pose.combo;
  f.comboTimer = 9;
  f.timeLeft = pose.timeLeft;
  f.fuel = pose.fuel;
  f.damage = shot === 4 ? 12 : 0;
  f.message = pose.message;
  f.messageTimer = 99;
  f.verticalSpeed = pose.pitch * pose.speed * 0.5144;
  f.rings.forEach((ring, i) => { ring.passed = i < pose.passed; ring.missed = false; });
  return shot * 17.31; // fixed scene clock: same aurora, snow and beam each time
}
