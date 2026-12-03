// BROKEN TYPE — config: rounds, bans, scoring, medals. One clear job: the numbers.
// The twist, in one line: ONE LETTER IS BROKEN EACH ROUND — SPELL WORDS WITHOUT IT.
// The rarer the ban, the bigger the pay: banning E (the commonest letter) pays x3.
export const GAME = {
  title: 'BROKEN TYPE',
  subtitle: 'the banned-letter word game',
  width: 1280,
  height: 720,
  gridSize: 4,
  roundSeconds: 60,
  minWordLen: 3,
  maxWordLen: 8,
  chainWindowMs: 8000,
  chainCap: 5,
  hintsPerGame: 3,
};

// One ban per round. banMult is the pay for spelling without that letter:
// the more common the letter in English, the harder the round, the bigger the pay.
export const ROUNDS = [
  { ban: 'e', banMult: 3.0, label: 'ROUND 1', note: 'E is in half of all words' },
  { ban: 'a', banMult: 2.5, label: 'ROUND 2', note: 'A is everywhere too' },
  { ban: 'i', banMult: 2.0, label: 'ROUND 3', note: 'No I, no -ING, no -TION' },
  { ban: 'o', banMult: 2.0, label: 'ROUND 4', note: 'No O, no -OO-, no -OU-' },
  { ban: 't', banMult: 1.8, label: 'ROUND 5', note: 'No T, no -TION, no -EST' },
  { ban: 'ea', banMult: 4.0, label: 'FINAL ROUND', note: 'DOUBLE BAN: no E and no A' },
];

// Word score, shown as its formula on every score event:
//   BASE (len^2 x 10) x BAN x CHAIN = POINTS
export function wordScore(len, banMult, chainMult) {
  const base = len * len * 10;
  return Math.round((base * banMult * chainMult) / 10) * 10;
}
export function scoreFormula(len, banMult, chainMult, points) {
  const base = len * len * 10;
  return `${base} x ${fmtMult(banMult)} x ${fmtMult(chainMult)} = ${points.toLocaleString('en-US')}`;
}
export function fmtMult(m) {
  return 'x' + (Number.isInteger(m) ? m : m.toFixed(1));
}

// 12 medals: the progression the HUD counts. Each has an id, a name and a test.
export const MEDALS = [
  { id: 'first-word', name: 'FIRST WORD', desc: 'Spell your first word' },
  { id: 'chain3', name: 'CHAIN x3', desc: '3 words in a row, fast' },
  { id: 'chain5', name: 'CHAIN x5', desc: '5 words in a row, fast' },
  { id: 'word1000', name: '1,000+ WORD', desc: 'One word worth 1,000+' },
  { id: 'word2000', name: '2,000+ WORD', desc: 'One word worth 2,000+' },
  { id: 'words10', name: '10 WORDS', desc: 'Find 10 words in one game' },
  { id: 'words20', name: '20 WORDS', desc: 'Find 20 words in one game' },
  { id: 'round6', name: 'PERFECT ROUND', desc: '6+ words in one round' },
  { id: 'clean-round', name: 'CLEAN ROUND', desc: 'A round with no banned word' },
  { id: 'no-hint', name: 'NO HINTS', desc: 'Finish a round using no hint' },
  { id: 'score5000', name: '5,000 POINTS', desc: 'Reach 5,000 total' },
  { id: 'score10000', name: '10,000 POINTS', desc: 'Reach 10,000 total' },
];

// Letter frequency for grid generation (English, most common first).
export const LETTER_FREQ = 'etaoinshrdlcumwfgypbvkjxqz';
// How many valid words a fresh grid must hold (re-rolled until it does).
export const MIN_GRID_WORDS = 8;
export const MIN_GRID_WORDS_DOUBLE = 6;
