// BROKEN TYPE — game.js: the state machine. One clear job: the rules.
// Menu -> playing (6 rounds x 60s) -> round-end intermission -> game over.
// Score: BASE (len^2 x 10) x BAN x CHAIN. Chain climbs while valid words land
// inside 8 seconds of each other and breaks on any bad word or a slow gap.
import { GAME, ROUNDS, MEDALS, wordScore, scoreFormula, fmtMult } from './config.js';
import { loadWords, buildTrie, isWord, findGridWords, spellPath } from './trie.js';
import { dealGrid, adjacent } from './grid.js';
import { rankWords } from './common.js';
import { sfx } from './audio.js';

export const STATES = ['menu', 'playing', 'roundEnd', 'gameOver'];

export class Game {
  constructor() {
    this.state = 'menu';
    this.baseSeed = (Math.random() * 1e9) | 0;
    this.score = 0;
    this.roundIndex = 0;
    this.roundScore = 0;
    this.roundWords = 0;
    this.chain = 0;
    this.lastWordAt = 0;
    this.timeLeftMs = GAME.roundSeconds * 1000;
    this.roundEndMs = 0;
    this.grid = [];
    this.gridWords = [];
    this.found = new Set();
    this.wordLog = []; // [{ word, points, formula, chain, round }]
    this.current = { path: [], word: '' };
    this.hintsLeft = GAME.hintsPerGame;
    this.hintsUsedRound = 0;
    this.bannedHitsRound = 0;
    this.medals = new Set();
    this.newMedal = null; // { name, desc, until } toast
    this.event = null; // { title, sub, kind, until }
    this.shakeUntil = 0;
    this.hintPath = null; // { path, until }
    this.stats = { submitted: 0, valid: 0, bestWord: null, bestPoints: 0, bestChain: 0 };
    this.intermission = null; // { title, lines, until }
    this.muted = false;
    this.ready = false;
  }

  async init() {
    await loadWords();
    buildTrie();
    this.ready = true;
  }

  round() {
    return ROUNDS[this.roundIndex];
  }
  banSet() {
    return new Set(this.round().ban.split(''));
  }

  startGame(seed) {
    this.baseSeed = seed ?? ((Math.random() * 1e9) | 0);
    this.score = 0;
    this.roundIndex = 0;
    this.found = new Set();
    this.wordLog = [];
    this.hintsLeft = GAME.hintsPerGame;
    this.medals = new Set();
    this.stats = { submitted: 0, valid: 0, bestWord: null, bestPoints: 0, bestChain: 0 };
    this.startRound(0);
  }

  startRound(i) {
    this.roundIndex = i;
    this.state = 'playing';
    this.roundScore = 0;
    this.roundWords = 0;
    this.hintsUsedRound = 0;
    this.bannedHitsRound = 0;
    this.chain = 0;
    this.lastWordAt = 0;
    this.timeLeftMs = GAME.roundSeconds * 1000;
    this.current = { path: [], word: '' };
    this.hintPath = null;
    const ban = this.banSet();
    const dealt = dealGrid(this.baseSeed + i * 7919, GAME.gridSize, ban, this.round().ban.length > 1);
    this.grid = dealt.grid;
    this.gridWords = dealt.words;
    this.event = {
      title: `${this.round().label} — BAN: ${this.round().ban.toUpperCase().split('').join(' ')}`,
      sub: `Words without ${this.round().ban.toUpperCase()} pay ${fmtMult(this.round().banMult)} · ${this.round().note}`,
      kind: 'info',
      until: performance.now() + 2600,
    };
  }

  // --- selection ---------------------------------------------------------
  canSelect(cell) {
    if (this.state !== 'playing') return false;
    const path = this.current.path;
    if (path.length === 0) return true;
    if (path.includes(cell)) return path[path.length - 1] === cell; // tap last to undo
    return adjacent(path[path.length - 1], cell, GAME.gridSize);
  }

  selectTile(cell) {
    if (!this.canSelect(cell)) return false;
    const path = this.current.path;
    if (path.length > 0 && path[path.length - 1] === cell) {
      path.pop(); // undo last tile
    } else {
      path.push(cell);
    }
    this.current.word = path.map((i) => this.grid[i]).join('');
    sfx.click();
    return true;
  }

  // Type a letter: re-spell the whole typed word on the board, so the typed
  // path is always a real adjacent path (a greedy first-tile pick can trap
  // the player on a dead tile). Ignored when the word cannot be spelled.
  typeLetter(ch) {
    if (this.state !== 'playing') return false;
    const word = this.current.word + ch;
    const path = spellPath(this.grid, GAME.gridSize, word);
    if (!path) return false;
    this.current = { path, word };
    sfx.click();
    return true;
  }

  backspace() {
    this.current.path.pop();
    this.current.word = this.current.path.map((i) => this.grid[i]).join('');
  }

  clearSelection() {
    this.current = { path: [], word: '' };
  }

  // --- submitting --------------------------------------------------------
  submitWord(now) {
    if (this.state !== 'playing') return;
    const word = this.current.word;
    if (word.length < GAME.minWordLen) {
      this.clearSelection();
      return;
    }
    this.stats.submitted++;
    const ban = this.banSet();
    const usesBan = [...word].some((c) => ban.has(c));
    if (usesBan) {
      // A banned letter: the word dies, the chain breaks, the round is dirty.
      this.bannedHitsRound++;
      this.chain = 0;
      this.shakeUntil = now + 350;
      const bad = [...word].filter((c) => ban.has(c)).join(', ').toUpperCase();
      // v4: the death goes in the log too (Roofline pattern) — the log teaches
      // the risk, not just the wins.
      this.wordLog.unshift({ word, points: 0, formula: `has the banned ${bad} — chain broken`, died: true, round: this.roundIndex + 1 });
      if (this.wordLog.length > 7) this.wordLog.pop();
      this.event = {
        title: 'BANNED LETTER!',
        sub: `"${word.toUpperCase()}" uses ${bad} — chain broken`,
        kind: 'bad',
        until: now + 1800,
      };
      sfx.banned();
      this.clearSelection();
      return;
    }
    if (!isWord(word) || this.found.has(word)) {
      this.chain = 0;
      this.shakeUntil = now + 300;
      this.wordLog.unshift({
        word,
        points: 0,
        formula: this.found.has(word) ? 'already in your log' : 'not in the dictionary',
        died: true,
        round: this.roundIndex + 1,
      });
      if (this.wordLog.length > 7) this.wordLog.pop();
      this.event = {
        title: this.found.has(word) ? 'ALREADY FOUND' : 'NOT A WORD',
        sub: this.found.has(word) ? `"${word.toUpperCase()}" is already in your log` : `"${word.toUpperCase()}" is not in the dictionary`,
        kind: 'bad',
        until: now + 1500,
      };
      sfx.invalid();
      this.clearSelection();
      return;
    }
    // Valid: chain climbs while words land inside the window.
    if (now - this.lastWordAt <= GAME.chainWindowMs) this.chain += 1;
    else this.chain = 1;
    this.lastWordAt = now;
    const chainMult = Math.min(this.chain, GAME.chainCap);
    const points = wordScore(word.length, this.round().banMult, chainMult);
    this.score += points;
    this.roundScore += points;
    this.roundWords++;
    this.stats.valid++;
    this.found.add(word);
    if (points > this.stats.bestPoints) {
      this.stats.bestPoints = points;
      this.stats.bestWord = word;
    }
    if (this.chain > this.stats.bestChain) this.stats.bestChain = this.chain;
    const formula = scoreFormula(word.length, this.round().banMult, chainMult, points);
    this.wordLog.unshift({ word, points, formula, chain: chainMult, round: this.roundIndex + 1 });
    if (this.wordLog.length > 7) this.wordLog.pop();
    this.event = {
      title: `${word.toUpperCase()}! +${points.toLocaleString('en-US')}`,
      sub: formula + (chainMult > 1 ? ` · CHAIN x${chainMult}` : ''),
      kind: 'good',
      until: now + 2000,
    };
    if (chainMult >= 3) sfx.chainUp();
    else sfx.valid(this.chain);
    this.checkMedals();
    this.clearSelection();
  }

  // --- hints ---------------------------------------------------------------
  useHint(now) {
    if (this.state !== 'playing' || this.hintsLeft <= 0) return false;
    const remaining = findGridWords(this.grid, GAME.gridSize, this.banSet(), GAME.minWordLen, this.found);
    if (remaining.length === 0) return false;
    // v3: hint a word the player will actually recognize — common words first,
    // so the hint never points at an obscure entry like HEWER.
    const pick = rankWords(remaining)[0];
    this.hintsLeft--;
    this.hintsUsedRound++;
    this.hintPath = { path: pick.path, word: pick.word, until: now + 2500 };
    this.current = { path: [...pick.path], word: pick.word };
    sfx.hint();
    return true;
  }

  // --- medals ---------------------------------------------------------------
  award(id) {
    if (this.medals.has(id)) return;
    this.medals.add(id);
    const m = MEDALS.find((x) => x.id === id);
    this.newMedal = { name: m.name, desc: m.desc, until: performance.now() + 2800 };
    sfx.medal();
  }

  checkMedals() {
    if (this.stats.valid >= 1) this.award('first-word');
    if (this.chain >= 3) this.award('chain3');
    if (this.chain >= 5) this.award('chain5');
    if (this.stats.bestPoints >= 1000) this.award('word1000');
    if (this.stats.bestPoints >= 2000) this.award('word2000');
    if (this.stats.valid >= 10) this.award('words10');
    if (this.stats.valid >= 20) this.award('words20');
    if (this.score >= 5000) this.award('score5000');
    if (this.score >= 10000) this.award('score10000');
  }

  endRoundMedals() {
    if (this.roundWords >= 6) this.award('round6');
    if (this.bannedHitsRound === 0) this.award('clean-round');
    if (this.hintsUsedRound === 0) this.award('no-hint');
  }

  // --- flow -----------------------------------------------------------------
  endRound(now) {
    this.endRoundMedals();
    const last = this.roundIndex === ROUNDS.length - 1;
    sfx.roundEnd();
    if (last) {
      this.state = 'gameOver';
      sfx.gameOver();
      return;
    }
    this.state = 'roundEnd';
    const next = ROUNDS[this.roundIndex + 1];
    this.intermission = {
      title: `ROUND ${this.roundIndex + 1} DONE`,
      lines: [
        `Round score ${this.roundScore.toLocaleString('en-US')} · ${this.roundWords} words`,
        `NEXT: ${next.label} — BAN ${next.ban.toUpperCase().split('').join(' ')} pays ${fmtMult(next.banMult)}`,
        next.note,
      ],
      until: now + 4000,
    };
    this.roundEndMs = 4000;
  }

  update(dt, now) {
    if (this.state === 'playing') {
      this.timeLeftMs -= dt;
      const secs = Math.ceil(this.timeLeftMs / 1000);
      if (this.timeLeftMs <= 5000 && this.timeLeftMs + dt > 5000) sfx.tick();
      if (this.timeLeftMs <= 0) {
        this.timeLeftMs = 0;
        this.endRound(now);
      }
    } else if (this.state === 'roundEnd') {
      this.roundEndMs -= dt;
      if (this.roundEndMs <= 0) this.startRound(this.roundIndex + 1);
    }
    if (this.event && now > this.event.until) this.event = null;
    if (this.newMedal && now > this.newMedal.until) this.newMedal = null;
    if (this.hintPath && now > this.hintPath.until) this.hintPath = null;
  }

  // Accuracy: valid words over submitted words.
  accuracy() {
    if (this.stats.submitted === 0) return 100;
    return Math.round((this.stats.valid / this.stats.submitted) * 100);
  }

  // How many words are still hidden in this grid?
  wordsLeft() {
    return Math.max(0, this.gridWords.length - this.found.size);
  }
}
