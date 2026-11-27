// shots.js — deterministic screenshot states for ?shot=title|play|caught|escaped.
// In shot mode the game renders one fixed state without needing input, so the
// screenshots are reproducible renders of the game's own code. `seed` picks
// the world layout; the default seed is 1.
import { CONFIG } from './config.js';
import { buildWorld } from './hazards.js';
import { createTurkey } from './turkey.js';
import { createFarmers } from './farmer.js';

export const SHOT_NAMES = ['title', 'play', 'caught', 'escaped'];

export function parseShot(search) {
  const params = new URLSearchParams(search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') || 1) || 1;
  if (!shot || !SHOT_NAMES.includes(shot)) return null;
  return { shot, seed };
}

// Pose the game for a screenshot. The play shot is a mid-sneak: the turkey
// crouched behind a hay bale while the farmer's cone sweeps toward it, corn
// on the ground, HUD live, spotted meter half full.
export function applyShot(game, shotName) {
  game.seed = game.seed || 1;
  game.world = buildWorld(game.seed);
  game.farmers = createFarmers();
  game.spotted.value = 0;
  game.score = 0;
  game.lives = CONFIG.START_LIVES;
  game.cornCollected = 0;
  game.playTime = 0;
  game.escapeTime = 0;

  if (shotName === 'title') {
    game.state = 'title';
    game.turkey = createTurkey(70, 630);
    game.best = 150;
    return;
  }

  if (shotName === 'play') {
    game.state = 'playing';
    game.score = 150;
    game.best = 150;
    game.cornCollected = 3;
    game.playTime = 24.5;
    game.progress = 0.42;
    game.stage = 2;
    game.stageName = CONFIG.STAGE_NAMES[1];
    // Turkey tucked behind the hay bale at (700, 260), peeking at the gate.
    game.turkey = createTurkey(742, 336);
    game.turkey.facing = -Math.PI / 4;
    game.turkey.hidden = true;
    game.turkey.stepPhase = 1.2;
    // Farmer mid-patrol above, cone sweeping down toward the turkey.
    const farmer = game.farmers[0];
    farmer.x = 640;
    farmer.y = 190;
    farmer.facing = Math.PI / 2.4;
    farmer.mode = 'patrol';
    farmer.waypointIndex = 1;
    game.farmers[1].active = true;
    game.farmers[1].x = 980;
    game.farmers[1].y = 500;
    game.farmers[1].facing = Math.PI;
    game.farmers[1].mode = 'patrol';
    game.spotted.value = 0.45;
    // A few corn already eaten so the yard reads as mid-run.
    game.world.corn[0].taken = true;
    game.world.corn[1].taken = true;
    game.world.corn[2].taken = true;
    return;
  }

  if (shotName === 'caught') {
    game.state = 'caught';
    game.score = 320;
    game.cornCollected = 5;
    game.playTime = 41.0;
    game.progress = 0.55;
    game.stage = 2;
    game.stageName = CONFIG.STAGE_NAMES[1];
    game.lives = 0;
    game.spotted.value = 1;
    game.turkey = createTurkey(860, 300);
    game.turkey.facing = Math.PI;
    const farmer = game.farmers[0];
    farmer.x = 830;
    farmer.y = 268;
    farmer.facing = Math.PI / 3;
    farmer.mode = 'chase';
    game.best = 320;
    return;
  }

  // escaped
  game.state = 'escaped';
  game.score = 1480;
  game.cornCollected = 9;
  game.playTime = 68.4;
  game.escapeTime = 68.4;
  game.progress = 1;
  game.stage = 3;
  game.stageName = CONFIG.STAGE_NAMES[2];
  game.lives = 2;
  game.spotted.value = 0;
  game.turkey = createTurkey(1223, 60);
  game.turkey.facing = -Math.PI / 4;
  const farmer = game.farmers[0];
  farmer.x = 1010;
  farmer.y = 320;
  farmer.facing = Math.PI;
  farmer.mode = 'confused';
  farmer.confusedTime = CONFIG.CONFUSED_TIME;
  farmer.scratchPhase = 1.0;
  game.best = 1480;
}
