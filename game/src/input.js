// BROKEN TYPE — input.js: mouse, touch and keyboard. One clear job: the hands.
// Click tiles one by one (adjacency enforced, tap the last tile to undo),
// or drag across them; Enter submits, Backspace undoes, Esc clears, H hints.
import { GAME } from './config.js';
import { sfx, isMuted } from './audio.js';

// Grid geometry must match render.js: the board is drawn at BOARD.x/y with CELL size.
// v3: the board moved down (y 96 -> 148) and tiles shrank (128 -> 116) so the
// event strip fits above the board without covering any tile.
export const BOARD = { x: 372, y: 148, cell: 116, gap: 8 };

export function cellAt(px, py) {
  const size = GAME.gridSize;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const x = BOARD.x + c * (BOARD.cell + BOARD.gap);
      const y = BOARD.y + r * (BOARD.cell + BOARD.gap);
      if (px >= x && px <= x + BOARD.cell && py >= y && py <= y + BOARD.cell) {
        return r * size + c;
      }
    }
  }
  return -1;
}

export function attachInput(canvas, game, ui) {
  let dragging = false;
  let dragMoved = false;
  let lastCell = -1;

  function pos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * GAME.width,
      y: ((e.clientY - rect.top) / rect.height) * GAME.height,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = pos(e);
    if (ui.click(p.x, p.y)) return; // a button ate the click
    const cell = cellAt(p.x, p.y);
    if (cell >= 0 && game.state === 'playing') {
      dragging = true;
      dragMoved = false;
      lastCell = cell;
      // Clicking a tile that cannot extend the current word starts a fresh one.
      if (!game.canSelect(cell) && game.current.path.length > 0) game.clearSelection();
      game.selectTile(cell);
      e.preventDefault();
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!dragging || game.state !== 'playing') return;
    const p = pos(e);
    const cell = cellAt(p.x, p.y);
    if (cell >= 0 && cell !== lastCell) {
      dragMoved = true;
      lastCell = cell;
      game.selectTile(cell);
    }
  });

  canvas.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    // Only a real drag (moved across tiles) submits on release; discrete
    // clicks build the word and score with ENTER or the SCORE button.
    if (dragMoved && game.state === 'playing' && game.current.word.length >= GAME.minWordLen) {
      game.submitWord(performance.now());
    }
  });

  canvas.addEventListener('pointerleave', () => {
    dragging = false;
  });

  window.addEventListener('keydown', (e) => {
    const now = performance.now();
    // v3: NO bare-letter shortcuts during play. v1/v2 used H for hint and M for
    // mute — but H and M are letters, so any word containing them could not be
    // typed at all (typing "lam" stopped at "la" because M muted instead).
    // Hint is Tab now; mute is the SOUND button only.
    if (e.key === 'Tab' && game.state === 'playing') {
      e.preventDefault();
      game.useHint(now);
      return;
    }
    if (game.state === 'menu' && (e.key === 'Enter' || e.key === ' ')) {
      ui.start();
      return;
    }
    if (game.state === 'gameOver' && (e.key === 'Enter' || e.key === 'r' || e.key === 'R')) {
      ui.start();
      return;
    }
    if (game.state !== 'playing') return;
    if (e.key === 'Enter' || e.key === ' ') {
      game.submitWord(now);
    } else if (e.key === 'Backspace') {
      game.backspace();
    } else if (e.key === 'Escape') {
      game.clearSelection();
    } else if (/^[a-zA-Z]$/.test(e.key)) {
      game.typeLetter(e.key.toLowerCase());
    }
  });
}

// Buttons the UI layer draws; input routes clicks to them first.
// Each button: { x, y, w, h, onClick }. Returns true when a button was hit.
export function hitButton(buttons, x, y) {
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      b.onClick();
      return true;
    }
  }
  return false;
}

export { isMuted, sfx };
