// game.js — the state machine and the fixed-timestep loop.
// States: title → playing → caught / escaped → restart. The update runs at
// a fixed 60 Hz step while requestAnimationFrame renders; collisions are
// AABB / circle tests; the world layout is a pure function of the seed, so
// the escape is the same fair yard every time for a given seed.
import { CONFIG, stageForProgress } from './config.js';
import { createTurkey, updateTurkey, isHiddenBehindCover } from './turkey.js';
import { createFarmers, updateFarmer, activeFarmers } from './farmer.js';
import {
  buildWorld,
  updateKnife,
  collectCorn,
  inOvenZone,
  touchesKnife,
  reachedGate,
  COOP,
} from './hazards.js';
import { createAudio } from './audio.js';
import { renderGame } from './render.js';

const START_DISTANCE = Math.hypot(1223 - COOP.x, 60 - COOP.y);

export function createGame(canvas, input, seed = 1) {
  const ctx = canvas.getContext('2d');
  const audio = createAudio();
  const game = {
    canvas,
    input,
    audio,
    ctx,
    seed,
    state: 'title',
    world: buildWorld(seed),
    turkey: createTurkey(COOP.x, COOP.y),
    farmers: createFarmers(),
    spotted: { value: 0 },
    score: 0,
    best: 0,
    lives: CONFIG.START_LIVES,
    progress: 0,
    stage: 1,
    stageName: CONFIG.STAGE_NAMES[0],
    cornCollected: 0,
    escapeTime: 0,
    playTime: 0,
    time: 0,
    accumulator: 0,
    lastTimestamp: 0,
    nearMissArmed: false,
    muted: false,
  };
  game.audioMuted = false;
  updateBest(game);
  return game;
}

function updateBest(game) {
  try {
    const stored = Number(window.localStorage.getItem('thanksgiving-escape-best') || 0);
    game.best = Number.isFinite(stored) ? stored : 0;
  } catch {
    game.best = 0;
  }
}

function saveBest(game) {
  if (game.score <= game.best) return;
  game.best = game.score;
  try {
    window.localStorage.setItem('thanksgiving-escape-best', String(game.best));
  } catch {
    // Private mode: the best score simply does not persist.
  }
}

export function startRun(game) {
  game.world = buildWorld(game.seed);
  game.turkey = createTurkey(COOP.x, COOP.y);
  game.farmers = createFarmers();
  game.spotted.value = 0;
  game.score = 0;
  game.lives = CONFIG.START_LIVES;
  game.progress = 0;
  game.stage = 1;
  game.stageName = CONFIG.STAGE_NAMES[0];
  game.cornCollected = 0;
  game.escapeTime = 0;
  game.playTime = 0;
  game.nearMissArmed = false;
  game.state = 'playing';
  game.audio.unlock();
  game.audio.startMusic();
  game.audio.gobble();
}

// Losing a life: a hurt flash, a knockback away from the danger, and a
// respawn at the coop when the farmer actually catches the turkey.
function loseLife(game, caughtByFarmer) {
  if (game.turkey.invuln > 0) return;
  game.lives -= 1;
  game.audio.hurt();
  game.spotted.value = 0;
  if (game.lives <= 0) {
    game.state = 'caught';
    game.audio.stopMusic();
    game.audio.caught();
    saveBest(game);
    return;
  }
  game.turkey.invuln = CONFIG.TURKEY_INVULN_TIME;
  game.turkey.hurtFlash = 0.5;
  if (caughtByFarmer) {
    // Dragged back to the coop, farmers back on patrol, meter reset.
    game.turkey.x = COOP.x;
    game.turkey.y = COOP.y;
    game.turkey.dashTime = 0;
    game.farmers = createFarmers();
    game.audio.gobble();
  } else {
    // Knocked away from the oven / knife, toward the coop.
    const dx = COOP.x - game.turkey.x;
    const dy = COOP.y - game.turkey.y;
    const len = Math.hypot(dx, dy) || 1;
    game.turkey.x += (dx / len) * 70;
    game.turkey.y += (dy / len) * 70;
  }
}

function updatePlaying(game, dt) {
  game.playTime += dt;
  const turkey = game.turkey;

  // Progress and stage: how far along the coop-to-gate line the turkey is.
  const remaining = Math.hypot(1223 - turkey.x, 60 - turkey.y);
  game.progress = Math.max(0, Math.min(1, 1 - remaining / START_DISTANCE));
  const newStage = stageForProgress(game.progress);
  if (newStage !== game.stage) {
    game.stage = newStage;
    game.stageName = CONFIG.STAGE_NAMES[newStage - 1];
    game.audio.spotted();
  }
  const farmers = activeFarmers(game.farmers, game.stage);

  // Hidden means a hay bale sits between the turkey and every active farmer.
  turkey.hidden = farmers.every((farmer) =>
    isHiddenBehindCover(turkey, farmer.x, farmer.y, game.world.hayBales),
  );

  updateTurkey(turkey, game.input, dt, game.world.solids);
  updateKnife(game.world, dt, game.stage);

  // Corn.
  const gained = collectCorn(game.world, turkey);
  if (gained > 0) {
    game.score += gained;
    game.cornCollected += 1;
    game.audio.corn();
  }
  if (game.input.dashPressed() && turkey.dashCooldown > 0.01 && turkey.dashTime > 0) {
    game.audio.dash();
  }

  // Farmers and the spotted meter.
  const blockers = [...game.world.hayBales, ...game.world.walls];
  for (const farmer of farmers) {
    const result = updateFarmer(farmer, turkey, dt, game.stage, blockers, game.spotted);
    if (result === 'caught') {
      loseLife(game, true);
      if (game.state !== 'playing') return;
    }
  }

  // Near miss: slipping out of a cone while it was nearly full earns points.
  if (game.spotted.value > 0.8) game.nearMissArmed = true;
  if (game.nearMissArmed && game.spotted.value < 0.15) {
    game.nearMissArmed = false;
    game.score += CONFIG.NEAR_MISS_SCORE;
  }

  // Hazards.
  if (turkey.invuln <= 0 && inOvenZone(game.world, turkey)) {
    loseLife(game, false);
    if (game.state !== 'playing') return;
  }
  if (turkey.invuln <= 0 && touchesKnife(game.world, turkey)) {
    loseLife(game, false);
    if (game.state !== 'playing') return;
  }

  // Escape!
  if (reachedGate(turkey)) {
    game.state = 'escaped';
    game.escapeTime = game.playTime;
    const timeBonus = Math.max(0, Math.round((120 - game.playTime) * CONFIG.ESCAPE_TIME_BONUS_PER_SECOND));
    game.score += CONFIG.ESCAPE_SCORE + timeBonus;
    game.audio.stopMusic();
    game.audio.escaped();
    saveBest(game);
  }
}

function update(game, dt) {
  game.time += dt;
  const input = game.input;
  if (input.isJustPressed('KeyM')) {
    game.audioMuted = game.audio.toggleMute();
  }
  if (game.state === 'title') {
    if (input.anyJustPressed(['Enter', 'Space']) || input.mouse.clicked) {
      startRun(game);
    }
    return;
  }
  if (game.state === 'caught' || game.state === 'escaped') {
    if (input.anyJustPressed(['Enter', 'Space']) || input.mouse.clicked) {
      startRun(game);
    }
    return;
  }
  updatePlaying(game, dt);
}

// One animation frame: advance fixed steps, render, clear pressed edges.
export function frame(game, timestamp) {
  if (!game.lastTimestamp) game.lastTimestamp = timestamp;
  let elapsed = (timestamp - game.lastTimestamp) / 1000;
  game.lastTimestamp = timestamp;
  if (elapsed > 0.25) elapsed = 0.25; // tab was hidden: never spiral
  game.accumulator += elapsed;
  while (game.accumulator >= CONFIG.STEP) {
    update(game, CONFIG.STEP);
    game.accumulator -= CONFIG.STEP;
  }
  renderGame(game.ctx, game, game.time);
  game.input.clearJustPressed();
}

export function startLoop(game) {
  function loop(timestamp) {
    frame(game, timestamp);
    window.requestAnimationFrame(loop);
  }
  window.requestAnimationFrame(loop);
}
