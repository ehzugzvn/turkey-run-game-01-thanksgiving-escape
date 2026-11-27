// config.js — every tuning constant for Great Thanksgiving Escape lives here.
// One place to tune the whole game: speeds, sight, hazards, scoring, palette.
export const CONFIG = {
  // Canvas / world. The whole farmyard fits one 1280x720 screen: no camera,
  // so the player always sees the farmer, the cover and the forest gate.
  WIDTH: 1280,
  HEIGHT: 720,

  // Turkey (the player).
  TURKEY_RADIUS: 16,
  TURKEY_SPEED: 185, // px per second on foot
  TURKEY_DASH_SPEED: 520, // px per second while dashing
  TURKEY_DASH_TIME: 0.18, // seconds a dash lasts
  TURKEY_DASH_COOLDOWN: 1.15, // seconds before the next dash
  TURKEY_INVULN_TIME: 1.6, // seconds of safety after losing a life

  // Lives and scoring.
  START_LIVES: 3,
  CORN_SCORE: 50,
  ESCAPE_SCORE: 1000,
  ESCAPE_TIME_BONUS_PER_SECOND: 12,
  NEAR_MISS_SCORE: 25, // slipping out of a cone while it was nearly full

  // Farmer vision. Cones get longer and wider as the stages advance.
  FARMER_RADIUS: 17,
  FARMER_SPEED: 92,
  FARMER_CHASE_SPEED: 148,
  CONE_RANGE: 215,
  CONE_HALF_ANGLE: 0.61, // radians, about 35 degrees each side
  CONE_RANGE_STAGE_BONUS: 28, // extra range per stage above stage 1
  CONE_ANGLE_STAGE_BONUS: 0.05,

  // The spotted meter: fills while the turkey is seen, drains in cover.
  SPOTTED_FILL_BASE: 0.62, // per second at the far edge of a cone
  SPOTTED_FILL_CLOSE: 1.35, // per second right under the farmer's nose
  SPOTTED_DRAIN: 0.55, // per second while hidden
  SPOTTED_WARN_AT: 0.55, // HUD flashes and the farmer hurries above this
  SEARCH_TIME: 2.4, // seconds the farmer hunts the last seen spot
  CONFUSED_TIME: 1.6, // seconds he scratches his head, looking the wrong way

  // Hazards.
  OVEN_X: 560,
  OVEN_Y: 168,
  OVEN_RADIUS: 62, // the glowing hot zone in front of the kitchen oven
  KNIFE_Y: 232, // the carving knife sweeps along the kitchen table
  KNIFE_X_MIN: 452,
  KNIFE_X_MAX: 668,
  KNIFE_SPEED: 150, // px per second, faster in stage 3
  KNIFE_RADIUS: 26,

  // Stages: the farmyard gets harder as the turkey crosses it.
  // Progress is the fraction of the coop-to-gate distance already covered.
  STAGE_2_AT: 0.34,
  STAGE_3_AT: 0.68,
  STAGE_NAMES: ['Stage 1 — Farmyard', 'Stage 2 — Past the Barn', 'Stage 3 — The Kitchen Gauntlet'],

  // Corn.
  CORN_COUNT: 14,
  CORN_RADIUS: 11,
  CORN_PICKUP_RADIUS: 26,

  // Fixed timestep for the update loop.
  STEP: 1 / 60,
};

// Which stage the turkey has reached from its progress (0..1) toward the gate.
export function stageForProgress(progress) {
  if (progress >= CONFIG.STAGE_3_AT) return 3;
  if (progress >= CONFIG.STAGE_2_AT) return 2;
  return 1;
}

// Autumn palette: burnt orange, brown, gold and deep green, used everywhere.
export const PALETTE = {
  grass: '#5d7a35',
  grassDark: '#4c6629',
  grassLight: '#6d8a3e',
  dirt: '#b98a4e',
  dirtDark: '#a1763c',
  fence: '#7a5230',
  fenceDark: '#5f3d22',
  hay: '#e0a83c',
  hayDark: '#b9852a',
  hayLight: '#f2c14e',
  barn: '#a83c22',
  barnDark: '#7e2c18',
  barnRoof: '#6e2f1d',
  kitchen: '#e8d9b0',
  kitchenRoof: '#8a4a2a',
  ovenGlow: '#ff7a1a',
  ovenHot: '#ffb347',
  forest: '#1e4d2b',
  forestLight: '#2e6b3c',
  gate: '#3f7d2c',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5f3d1c',
  turkeyFeather: '#c47b2e',
  turkeyFeatherDark: '#8a4a1a',
  turkeyHead: '#d97b4f',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2c4a72',
  farmerSkin: '#e8b88a',
  farmerHat: '#d9b64a',
  cone: 'rgba(255, 214, 64, 0.30)',
  coneHot: 'rgba(255, 84, 32, 0.38)',
  hudPanel: 'rgba(30, 20, 8, 0.72)',
  hudText: '#ffe9b0',
  hudDanger: '#ff5a3c',
};
