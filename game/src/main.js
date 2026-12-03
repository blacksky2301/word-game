// BROKEN TYPE — main.js: the bootstrap. One clear job: run the loop.
// Canvas 1280x720, requestAnimationFrame, deterministic shots via ?shot=.
import { Game } from './game.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = parseInt(params.get('seed') || '9', 10);

const game = new Game();
const ui = {
  buttons: [],
  start() {
    game.startGame();
  },
  click(x, y) {
    for (const b of ui.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        b.onClick();
        return true;
      }
    }
    return false;
  },
};

attachInput(canvas, game, ui);

// Debug handle for the Playwright play-test (and for anyone poking at the game):
// window.__brokenType is the live Game instance.
window.__brokenType = game;

let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!shot) game.update(dt, now);
  draw(ctx, game, ui, now);
  requestAnimationFrame(frame);
}

game.init().then(() => {
  if (shot) {
    applyShot(game, shot, seed);
    // Shots are frozen frames: render once and stop the clock.
    draw(ctx, game, ui, performance.now());
  } else {
    requestAnimationFrame(frame);
  }
});
