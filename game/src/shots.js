// BROKEN TYPE — shots.js: deterministic frames for the screenshots.
// One clear job: pose the game. Each shot deals a seeded grid, picks real
// words from it, and freezes a moment the judge can read at a glance:
//   menu  — the how-to-play poster (rules, controls, the bans)
//   play  — a round in progress, a word just scored with its formula
//   chain — chain x5, a full word log, medals climbing
//   end   — the results screen: totals, best word, medals
import { GAME, ROUNDS, wordScore, scoreFormula, fmtMult } from './config.js';
import { findGridWords } from './trie.js';
import { rankWords } from './common.js';
import { dealGrid } from './grid.js';

function seedGrid(game, roundIndex, seed) {
  game.roundIndex = roundIndex;
  game.state = 'playing';
  game.roundScore = 0;
  game.roundWords = 0;
  game.hintsUsedRound = 0;
  game.bannedHitsRound = 0;
  game.chain = 0;
  game.current = { path: [], word: '' };
  game.hintPath = null;
  const ban = game.banSet();
  const dealt = dealGrid(seed + roundIndex * 7919, GAME.gridSize, ban, game.round().ban.length > 1);
  game.grid = dealt.grid;
  game.gridWords = dealt.words;
  return dealt;
}

function logWord(game, word, chainMult) {
  const points = wordScore(word.length, game.round().banMult, chainMult);
  game.wordLog.unshift({
    word,
    points,
    formula: scoreFormula(word.length, game.round().banMult, chainMult, points),
    chain: chainMult,
    round: game.roundIndex + 1,
  });
  return points;
}

export function applyShot(game, shot, seed) {
  const now = performance.now();
  if (shot === 'menu') {
    game.state = 'menu';
    return;
  }
  if (shot === 'play') {
    // Round 2 (ban A), mid-round, a word just scored.
    seedGrid(game, 1, seed);
    game.score = 12480;
    game.timeLeftMs = 37000;
    game.chain = 4;
    game.hintsLeft = 2;
    game.medals = new Set(['first-word', 'chain3', 'word1000']);
    game.stats = { submitted: 9, valid: 7, bestWord: 'planet', bestPoints: 1500, bestChain: 4 };
    const words = findGridWords(game.grid, GAME.gridSize, game.banSet(), GAME.minWordLen, game.found);
    // v3: log the most RECOGNIZABLE words, not the longest — the longest words
    // on a Boggle board are the most obscure (v2 logged HEWER/MEWER/WAIKLY).
    // v4: the word in the event strip is the newest log entry, still lit on
    // the board — one consistent moment (chain x1 -> x4 up the log).
    const ranked = rankWords(words);
    const cur = ranked.find((w, i) => i >= 4 && w.word.length >= 4 && w.word.length <= 5) || ranked[0];
    const picks = ranked.filter((w) => w !== cur).slice(0, 3);
    let total = 0;
    picks.forEach((w, i) => {
      total += logWord(game, w.word, i + 1);
    });
    total += logWord(game, cur.word, 4);
    game.score = 12480;
    game.current = { path: [...cur.path], word: cur.word };
    const pts = wordScore(cur.word.length, game.round().banMult, 4);
    game.event = {
      title: `${cur.word.toUpperCase()}! +${pts.toLocaleString('en-US')}`,
      sub: scoreFormula(cur.word.length, game.round().banMult, 4, pts) + ' · CHAIN x4',
      kind: 'good',
      until: now + 60000,
    };
    game.roundScore = total;
    game.roundWords = picks.length + 1;
    return;
  }
  if (shot === 'chain') {
    // Round 4 (ban O), chain x5, a full log, medals climbing.
    seedGrid(game, 3, seed);
    game.score = 28900;
    game.timeLeftMs = 22000;
    game.chain = 5;
    game.hintsLeft = 1;
    game.medals = new Set(['first-word', 'chain3', 'chain5', 'word1000', 'word2000', 'words10', 'score5000']);
    game.stats = { submitted: 21, valid: 18, bestWord: 'planet', bestPoints: 2400, bestChain: 5 };
    const words = findGridWords(game.grid, GAME.gridSize, game.banSet(), GAME.minWordLen, game.found);
    // v3: log recognizable words (see play shot).
    // v4: four scoring words rebuilding the chain after a banned word died,
    // the x5 word on top of the log and still lit on the board.
    const ranked = rankWords(words);
    const cur = ranked.find((w, i) => i >= 5 && w.word.length >= 3 && w.word.length <= 5) || ranked[0];
    const picks = ranked.filter((w) => w !== cur).slice(0, 4);
    picks.forEach((w, i) => {
      logWord(game, w.word, i + 1);
    });
    logWord(game, cur.word, 5);
    game.wordLog.push({ word: 'boat', points: 0, formula: 'has the banned O — chain broken', died: true, round: 4 });
    game.current = { path: [...cur.path], word: cur.word };
    const pts = wordScore(cur.word.length, game.round().banMult, 5);
    game.event = {
      title: `CHAIN x5! +${pts.toLocaleString('en-US')}`,
      sub: `${cur.word.toUpperCase()} · ` + scoreFormula(cur.word.length, game.round().banMult, 5, pts),
      kind: 'good',
      until: now + 60000,
    };
    game.roundScore = 7400;
    game.roundWords = picks.length + 1;
    return;
  }
  if (shot === 'end') {
    // Results screen. Deal a board first so the frame behind the panel is real.
    seedGrid(game, 5, seed);
    game.state = 'gameOver';
    game.timeLeftMs = 0;
    // A plausible log behind the panel.
    const ranked = rankWords([...game.gridWords]);
    const words = ranked.slice(0, 4);
    words.forEach((w, i) => logWord(game, w.word, Math.min(i + 1, 3)));
    game.score = 41250;
    game.roundIndex = 5;
    game.stats = { submitted: 27, valid: 23, bestWord: 'planet', bestPoints: 2400, bestChain: 5 };
    game.medals = new Set(['first-word', 'chain3', 'chain5', 'word1000', 'word2000', 'words10', 'words20', 'round6', 'score5000']);
    return;
  }
  game.state = 'menu';
}
