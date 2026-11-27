// hazards.js — the farmyard itself and its dangers, built as a pure function
// of the seed: the same seed always deals the same yard, so the escape is
// fair and the screenshots are reproducible. Holds the hay bales (full
// cover), the barn and kitchen (solid walls), the oven hot zone, the
// sweeping carving knife on the kitchen table, and the corn to collect.
import { CONFIG } from './config.js';
import { createRng } from './random.js';

// Fixed cover: hay bales the turkey hides behind. Each is a solid rect.
const HAY_BALES = [
  { x: 330, y: 300, w: 78, h: 52 },
  { x: 520, y: 430, w: 78, h: 52 },
  { x: 700, y: 260, w: 78, h: 52 },
  { x: 880, y: 420, w: 78, h: 52 },
  { x: 1020, y: 230, w: 78, h: 52 },
  { x: 420, y: 560, w: 78, h: 52 },
  { x: 760, y: 580, w: 78, h: 52 },
  { x: 240, y: 470, w: 78, h: 52 },
  { x: 1080, y: 520, w: 78, h: 52 },
  { x: 620, y: 120, w: 78, h: 40 },
];

// Solid walls the turkey cannot cross (barn, kitchen house). The kitchen
// ends at y=140 so the farmer's y=150 patrol lane stays clear of its edge:
// a patrol lane exactly on a wall's edge would read as blocked sight.
const WALLS = [
  { x: 180, y: 180, w: 150, h: 110 }, // the barn
  { x: 430, y: 20, w: 260, h: 120 }, // the kitchen house
];

export const COOP = { x: 70, y: 630 };
export const GATE = { x: 1180, y: 30, w: 86, h: 60 };

// The dirt path from the coop to the forest gate, for the renderer.
const PATH_POINTS = [
  { x: 90, y: 630 },
  { x: 200, y: 560 },
  { x: 330, y: 520 },
  { x: 470, y: 470 },
  { x: 600, y: 380 },
  { x: 720, y: 330 },
  { x: 860, y: 280 },
  { x: 1000, y: 200 },
  { x: 1120, y: 120 },
  { x: 1220, y: 60 },
];

function overlapsRect(x, y, radius, rects) {
  for (const rect of rects) {
    const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    const dx = x - nearestX;
    const dy = y - nearestY;
    if (dx * dx + dy * dy < (radius + 14) * (radius + 14)) return true;
  }
  return false;
}

// Build the whole yard from a seed: fixed structures plus seeded corn and
// scattered autumn leaves (the leaves are decoration only).
export function buildWorld(seed) {
  const rng = createRng(seed);
  const allSolids = [...HAY_BALES, ...WALLS];
  const corn = [];
  let guard = 0;
  while (corn.length < CONFIG.CORN_COUNT && guard < 400) {
    guard++;
    const x = rng.range(140, 1200);
    const y = rng.range(90, 680);
    if (overlapsRect(x, y, CONFIG.CORN_RADIUS, allSolids)) continue;
    if (Math.hypot(x - COOP.x, y - COOP.y) < 90) continue;
    if (Math.hypot(x - CONFIG.OVEN_X, y - CONFIG.OVEN_Y) < CONFIG.OVEN_RADIUS + 30) continue;
    if (Math.abs(y - CONFIG.KNIFE_Y) < 46 && x > CONFIG.KNIFE_X_MIN - 20 && x < CONFIG.KNIFE_X_MAX + 20) continue;
    if (corn.some((c) => Math.hypot(c.x - x, c.y - y) < 70)) continue;
    corn.push({ x, y, taken: false, bobPhase: rng.range(0, Math.PI * 2) });
  }
  const leaves = [];
  for (let i = 0; i < 90; i++) {
    leaves.push({
      x: rng.range(0, CONFIG.WIDTH),
      y: rng.range(0, CONFIG.HEIGHT),
      angle: rng.range(0, Math.PI * 2),
      size: rng.range(3, 7),
      color: rng.pick(['#c47b2e', '#d9a03c', '#a83c22', '#8a5a2b']),
    });
  }
  return {
    seed,
    hayBales: HAY_BALES,
    walls: WALLS,
    solids: allSolids,
    corn,
    leaves,
    pathPoints: PATH_POINTS,
    oven: { x: CONFIG.OVEN_X, y: CONFIG.OVEN_Y, radius: CONFIG.OVEN_RADIUS },
    knife: {
      x: (CONFIG.KNIFE_X_MIN + CONFIG.KNIFE_X_MAX) / 2,
      y: CONFIG.KNIFE_Y,
      dir: 1,
    },
  };
}

// Sweep the carving knife back and forth along the kitchen table.
// Faster in stage 3, when the kitchen gauntlet is at its worst.
export function updateKnife(world, dt, stage) {
  const knife = world.knife;
  const speed = CONFIG.KNIFE_SPEED * (stage >= 3 ? 1.45 : 1);
  knife.x += knife.dir * speed * dt;
  if (knife.x >= CONFIG.KNIFE_X_MAX) {
    knife.x = CONFIG.KNIFE_X_MAX;
    knife.dir = -1;
  } else if (knife.x <= CONFIG.KNIFE_X_MIN) {
    knife.x = CONFIG.KNIFE_X_MIN;
    knife.dir = 1;
  }
}

// Pick up any corn the turkey touches. Returns the score gained.
export function collectCorn(world, turkey) {
  let gained = 0;
  for (const cob of world.corn) {
    if (cob.taken) continue;
    if (Math.hypot(cob.x - turkey.x, cob.y - turkey.y) < CONFIG.CORN_PICKUP_RADIUS) {
      cob.taken = true;
      gained += CONFIG.CORN_SCORE;
    }
  }
  return gained;
}

// Is the turkey standing in the oven's hot zone?
export function inOvenZone(world, turkey) {
  return Math.hypot(turkey.x - world.oven.x, turkey.y - world.oven.y) < world.oven.radius;
}

// Is the turkey touching the sweeping carving knife?
export function touchesKnife(world, turkey) {
  return Math.hypot(turkey.x - world.knife.x, turkey.y - world.knife.y) <
    CONFIG.KNIFE_RADIUS + turkey.radius - 6;
}

// Has the turkey reached the forest gate?
export function reachedGate(turkey) {
  return (
    turkey.x > GATE.x - 10 &&
    turkey.x < GATE.x + GATE.w + 10 &&
    turkey.y > GATE.y - 10 &&
    turkey.y < GATE.y + GATE.h + 10
  );
}
