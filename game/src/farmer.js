// farmer.js — the farmer: patrol routes, vision cones, the chase, the search
// and the spotted meter. The farmer walks a fixed loop of waypoints. When the
// turkey is inside his vision cone with a clear line of sight, the spotted
// meter fills (faster the closer the turkey is) and the farmer chases the
// last seen spot. Break line of sight behind a hay bale and the meter drains;
// lose him completely and he searches, then scratches his head, looks the
// wrong way, and goes back to his patrol. A full meter means caught.
import { CONFIG } from './config.js';
import { isHiddenBehindCover } from './turkey.js';

// Patrol loops, in yard order. Stage 1 runs farmer 1 only; stage 2 adds
// farmer 2; stage 3 adds farmer 3 and sharpens every cone.
const PATROLS = [
  [
    { x: 300, y: 150 },
    { x: 900, y: 150 },
    { x: 900, y: 360 },
    { x: 300, y: 360 },
  ],
  [
    { x: 460, y: 500 },
    { x: 1060, y: 500 },
    { x: 1060, y: 640 },
    { x: 460, y: 640 },
  ],
  [
    { x: 1010, y: 140 },
    { x: 1010, y: 600 },
  ],
];

export function createFarmers() {
  return PATROLS.map((waypoints, index) => ({
    id: index,
    x: waypoints[0].x,
    y: waypoints[0].y,
    radius: CONFIG.FARMER_RADIUS,
    waypoints,
    waypointIndex: 1,
    facing: 0,
    mode: 'patrol', // patrol | chase | search | confused
    pauseTime: 0, // brief stop at each waypoint, so patrols read as walking
    searchTime: 0,
    confusedTime: 0,
    lastSeenX: 0,
    lastSeenY: 0,
    scratchPhase: 0, // head-scratch animation while confused
    active: index === 0,
  }));
}

function angleDifference(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

// Can this farmer see the turkey right now? Inside the cone, in range, and
// with no hay bale, barn or kitchen wall between them.
export function farmerSeesTurkey(farmer, turkey, stage, blockers) {
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const dist = Math.hypot(dx, dy);
  const range = CONFIG.CONE_RANGE + (stage - 1) * CONFIG.CONE_RANGE_STAGE_BONUS;
  if (dist > range) return { seen: false, closeness: 0 };
  const halfAngle = CONFIG.CONE_HALF_ANGLE + (stage - 1) * CONFIG.CONE_ANGLE_STAGE_BONUS;
  const angleToTurkey = Math.atan2(dy, dx);
  if (Math.abs(angleDifference(angleToTurkey, farmer.facing)) > halfAngle) {
    return { seen: false, closeness: 0 };
  }
  if (turkey.hidden) return { seen: false, closeness: 0 };
  for (const blocker of blockers) {
    if (isHiddenBehindCover(turkey, farmer.x, farmer.y, [blocker])) {
      return { seen: false, closeness: 0 };
    }
  }
  return { seen: true, closeness: 1 - dist / range };
}

// Move one farmer one fixed step and update the shared spotted meter.
// Returns 'caught' when the meter fills, otherwise null.
export function updateFarmer(farmer, turkey, dt, stage, blockers, spotted) {
  const speed =
    farmer.mode === 'chase' ? CONFIG.FARMER_CHASE_SPEED : CONFIG.FARMER_SPEED;
  let moveX = 0;
  let moveY = 0;

  if (farmer.mode === 'confused') {
    farmer.confusedTime -= dt;
    farmer.scratchPhase += dt * 6;
    // Comic timing: he looks the wrong way, away from the turkey.
    const away = Math.atan2(farmer.y - turkey.y, farmer.x - turkey.x);
    farmer.facing += angleDifference(away, farmer.facing) * Math.min(1, dt * 4);
    if (farmer.confusedTime <= 0) {
      farmer.mode = 'patrol';
      farmer.pauseTime = 0.4;
    }
  } else if (farmer.mode === 'search') {
    farmer.searchTime -= dt;
    const dx = farmer.lastSeenX - farmer.x;
    const dy = farmer.lastSeenY - farmer.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 8) {
      moveX = dx / dist;
      moveY = dy / dist;
    } else if (farmer.searchTime <= 0) {
      farmer.mode = 'confused';
      farmer.confusedTime = CONFIG.CONFUSED_TIME;
      farmer.scratchPhase = 0;
    }
  } else {
    // Patrol (and chase, which reuses the patrol target when sight is lost).
    let target;
    if (farmer.mode === 'chase') {
      target = { x: farmer.lastSeenX, y: farmer.lastSeenY };
    } else {
      target = farmer.waypoints[farmer.waypointIndex];
    }
    if (farmer.pauseTime > 0) {
      farmer.pauseTime -= dt;
    } else {
      const dx = target.x - farmer.x;
      const dy = target.y - farmer.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 6) {
        if (farmer.mode === 'patrol') {
          farmer.waypointIndex = (farmer.waypointIndex + 1) % farmer.waypoints.length;
          farmer.pauseTime = 0.7;
        } else {
          farmer.mode = 'search';
          farmer.searchTime = CONFIG.SEARCH_TIME;
        }
      } else {
        moveX = dx / dist;
        moveY = dy / dist;
      }
    }
  }

  if (moveX !== 0 || moveY !== 0) {
    farmer.x += moveX * speed * dt;
    farmer.y += moveY * speed * dt;
    farmer.facing = Math.atan2(moveY, moveX);
  }

  // Vision: fill the spotted meter while seen, drain it while hidden.
  const sight = farmerSeesTurkey(farmer, turkey, stage, blockers);
  if (sight.seen) {
    const fill =
      CONFIG.SPOTTED_FILL_BASE +
      sight.closeness * (CONFIG.SPOTTED_FILL_CLOSE - CONFIG.SPOTTED_FILL_BASE);
    spotted.value = Math.min(1, spotted.value + fill * dt);
    farmer.lastSeenX = turkey.x;
    farmer.lastSeenY = turkey.y;
    if (farmer.mode === 'patrol' || farmer.mode === 'search') farmer.mode = 'chase';
    if (spotted.value >= 1) return 'caught';
  } else {
    spotted.value = Math.max(0, spotted.value - CONFIG.SPOTTED_DRAIN * dt);
    if (farmer.mode === 'chase') {
      farmer.mode = 'search';
      farmer.searchTime = CONFIG.SEARCH_TIME;
    }
  }
  return null;
}

// Which farmers patrol at this stage of the escape.
export function activeFarmers(farmers, stage) {
  const count = stage === 1 ? 1 : stage === 2 ? 2 : 3;
  for (let i = 0; i < farmers.length; i++) farmers[i].active = i < count;
  return farmers.filter((farmer) => farmer.active);
}
