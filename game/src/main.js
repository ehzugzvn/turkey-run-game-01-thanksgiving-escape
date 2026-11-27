// main.js — bootstrap: size the canvas, wire input, build the game, and run
// the loop. In ?shot= mode it poses one deterministic state and renders it
// without input, so screenshots are reproducible.
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createGame, startLoop } from './game.js';
import { parseShot, applyShot } from './shots.js';
import { renderGame } from './render.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.WIDTH;
canvas.height = CONFIG.HEIGHT;

const input = createInput(canvas);
const shot = parseShot(window.location.search);
const game = createGame(canvas, input, shot ? shot.seed : 1);
// Exposed for automated playtests (and curious players): the live game object.
window.__game = game;

function fitCanvas() {
  // Keep the 1280x720 yard fully visible at any window size.
  const scale = Math.min(window.innerWidth / CONFIG.WIDTH, window.innerHeight / CONFIG.HEIGHT);
  canvas.style.width = `${Math.floor(CONFIG.WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (shot) {
  // Deterministic screenshot mode: pose the state and render it still.
  applyShot(game, shot.shot);
  renderGame(game.ctx, game, 1.5);
  document.title = `Great Thanksgiving Escape — ${shot.shot}`;
} else {
  startLoop(game);
}

// Announce state changes for screen readers.
const status = document.getElementById('status');
if (status) {
  window.setInterval(() => {
    const text =
      game.state === 'title'
        ? 'Great Thanksgiving Escape. Press Enter to start.'
        : game.state === 'playing'
          ? `Playing. Score ${game.score}, ${game.lives} lives, spotted ${Math.round(game.spotted.value * 100)} percent.`
          : game.state === 'caught'
            ? `Caught! Final score ${game.score}. Press Enter to try again.`
            : `Escaped! Final score ${game.score}. Press Enter to play again.`;
    if (status.textContent !== text) status.textContent = text;
  }, 500);
}
