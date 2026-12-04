// BROKEN TYPE — grid.js: the letter board. One clear job: deal a fair grid.
// A grid is fair when it hides enough words that avoid the round's banned letter,
// and the banned letter still shows up 1-3 times as a hazard. Seeded, so a shot
// (screenshot) and a replay deal the same board.
import { LETTER_FREQ } from './config.js';
import { findGridWords } from './trie.js';
import { isCommon } from './common.js';

// mulberry32: a small seeded RNG, deterministic per seed.
export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// One random letter, weighted by English frequency.
function pickLetter(rng) {
  const r = rng() * LETTER_FREQ.length;
  return LETTER_FREQ[Math.floor(r)];
}

function randomGrid(rng, size) {
  const grid = [];
  for (let i = 0; i < size * size; i++) grid.push(pickLetter(rng));
  return grid;
}

// Deal a grid for a round: try 60 seeded boards and keep the richest one, so
// every round hides plenty of playable words. The banned letters appear as
// hazards (1-3 tiles). v3: richness is scored as common*10 + total — a board
// rich in obscure words looks unplayable (its longest words are HEWER/MEWER,
// not PLANET/CASTLE), but a board with too few words overall is empty, so
// common words count 10x and total words still matter.
export function dealGrid(seed, size, banSet, isDouble) {
  const rng = mulberry32(seed);
  let best = null;
  let bestScore = -1;
  for (let attempt = 0; attempt < 60; attempt++) {
    const grid = randomGrid(rng, size);
    const words = findGridWords(grid, size, banSet, 3, null);
    const common = words.filter((w) => isCommon(w.word)).length;
    const score = common * 10 + words.length;
    if (score > bestScore) {
      bestScore = score;
      best = { grid, words };
    }
  }
  // Plant 1 banned-letter hazard if the best board has none. v3: the old code
  // replaced a RANDOM tile — on the round-2 shot board it replaced the 'u'
  // that half the words used, collapsing the board from 79 words to 11.
  // Now try every position and keep the one that destroys the fewest words.
  const bans = [...banSet];
  let hazardCount = best.grid.filter((c) => banSet.has(c)).length;
  if (hazardCount < 1) {
    let bestPos = -1;
    let bestKeep = -1;
    for (let idx = 0; idx < best.grid.length; idx++) {
      const saved = best.grid[idx];
      best.grid[idx] = bans[0];
      const kept = findGridWords(best.grid, size, banSet, 3, null);
      const keptCommon = kept.filter((w) => isCommon(w.word)).length;
      const keepScore = keptCommon * 10 + kept.length;
      if (keepScore > bestKeep) {
        bestKeep = keepScore;
        bestPos = idx;
      }
      best.grid[idx] = saved;
    }
    if (bestPos >= 0) best.grid[bestPos] = bans[0];
  }
  const rechecked = findGridWords(best.grid, size, banSet, 3, null);
  return { grid: best.grid, words: rechecked };
}

// Are two cells adjacent (8 ways, not the same cell)?
export function adjacent(a, b, size) {
  if (a === b) return false;
  const ar = Math.floor(a / size);
  const ac = a % size;
  const br = Math.floor(b / size);
  const bc = b % size;
  return Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1;
}
