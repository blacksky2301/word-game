// BROKEN TYPE — trie.js: decode the packed word list, build a trie, look words up,
// and find every word hidden in a grid. One clear job: the dictionary.
import { WORDS_B64 } from './words.js';

let WORDS = null; // string[] once decoded
let TRIE = null; // root node once built

// Decompress the gzip-packed word list (DecompressionStream, built into browsers).
export async function loadWords() {
  if (WORDS) return WORDS;
  const bytes = Uint8Array.from(atob(WORDS_B64), (c) => c.charCodeAt(0));
  const stream = new DecompressionStream('gzip');
  const text = await new Response(new Blob([bytes]).stream().pipeThrough(stream)).text();
  WORDS = text.split(' ');
  return WORDS;
}

export function wordCount() {
  return WORDS ? WORDS.length : 0;
}

// A trie node: { end: bool, next: Map<char, node> }.
function newNode() {
  return { end: false, next: new Map() };
}

export function buildTrie() {
  if (TRIE) return TRIE;
  const root = newNode();
  for (const w of WORDS) {
    let node = root;
    for (const ch of w) {
      if (!node.next.has(ch)) node.next.set(ch, newNode());
      node = node.next.get(ch);
    }
    node.end = true;
  }
  TRIE = root;
  return root;
}

export function isWord(word) {
  let node = TRIE;
  for (const ch of word) {
    node = node.next.get(ch);
    if (!node) return false;
  }
  return node.end;
}

// Is `word` a prefix of any dictionary word (for pruning the grid search)?
function isPrefix(word) {
  let node = TRIE;
  for (const ch of word) {
    node = node.next.get(ch);
    if (!node) return false;
  }
  return true;
}

const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

// Find every dictionary word hidden in a 4x4 grid (adjacent letters, 8 ways),
// skipping any word that uses a banned letter. Returns [{ word, path: [cellIndex] }].
// `found` is a Set of words already played, so hints never repeat them.
export function findGridWords(grid, size, banSet, minLen, found) {
  const out = [];
  const seen = new Set();
  const used = new Array(size * size).fill(false);
  function dfs(r, c, cur, path) {
    if (cur.length >= minLen && TRIE && isWord(cur) && !seen.has(cur)) {
      seen.add(cur);
      if (!found || !found.has(cur)) out.push({ word: cur, path: [...path] });
    }
    if (cur.length >= 8) return;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const k = nr * size + nc;
      if (used[k]) continue;
      const ch = grid[k];
      if (banSet.has(ch)) continue;
      if (!isPrefix(cur + ch)) continue;
      used[k] = true;
      path.push(k);
      dfs(nr, nc, cur + ch, path);
      path.pop();
      used[k] = false;
    }
  }
  for (let i = 0; i < size * size; i++) {
    const ch = grid[i];
    if (banSet.has(ch)) continue;
    if (!isPrefix(ch)) continue;
    used[i] = true;
    dfs(Math.floor(i / size), i % size, ch, [i]);
    used[i] = false;
  }
  return out;
}

// Can `word` be spelled on this grid by adjacent tiles? Returns a path or null.
export function spellPath(grid, size, word) {
  const path = [];
  const used = new Array(size * size).fill(false);
  function dfs(r, c, idx) {
    if (idx === word.length) return true;
    for (const [dr, dc] of DIRS) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      const k = nr * size + nc;
      if (used[k] || grid[k] !== word[idx]) continue;
      used[k] = true;
      path.push(k);
      if (dfs(nr, nc, idx + 1)) return true;
      path.pop();
      used[k] = false;
    }
    return false;
  }
  for (let i = 0; i < size * size; i++) {
    if (grid[i] !== word[0]) continue;
    used[i] = true;
    path.push(i);
    if (word.length === 1 || dfs(Math.floor(i / size), i % size, 1)) return path;
    path.pop();
    used[i] = false;
  }
  return null;
}
