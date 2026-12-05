[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/blacksky2301/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/blacksky2301/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# BROKEN TYPE — the banned-letter word game

A word game for the Make.Fun "Build a Word Game People Want to Play" bounty.

**ONE RULE: one letter is broken each round — spell words without it. The rarer the ban, the bigger the pay.**

- A 4x4 board of metal type. Click letters (or type them) to spell a word, 3+ letters, then ENTER to score.
- 6 rounds, 60 seconds each. Round bans: E pays x3, A x2.5, I x2, O x2, T x1.8, and a final DOUBLE BAN (E+A) pays x4.
- Score is shown as its formula on every word: BASE (len^2 x 10) x BAN x CHAIN.
- Words landed inside 8 seconds of each other CHAIN up to x5. A word with the banned letter dies and breaks the chain.
- 12 medals, 3 hints per game (TAB reveals a hidden word), best word, accuracy, and a results screen.
- All art is drawn in code on canvas; all sound is synthesised with WebAudio. No network requests, no external files: `game/index.html` plays offline.
- Dictionary: 28,458 English words (3-8 letters), gzip-packed into one line in `game/src/words.js`, decoded at load into a trie. v2 doubled the dictionary: the v1 base (14,518) missed 100 of 682 common words players try (14.7%); v2 adds inflected forms (-s/-es/-ed/-ing/-ly/-ful/-less/-er/-est) and common base words, and misses 0 of 682. v3 adds 49 more common words v2 was missing (toast, torch, steak, sweep, shout, skate, habit, reign, scent, thirsty, sleepy, clever, scissors, caramel, popcorn, biscuit, dessert, awake, goodbye, weekday, backpack, suitcase, umbrella...) — the v2 coverage test only tested 3-4 letter words and inflections, so it never saw the 5-8 letter gap. v3 also ranks words by how recognizable they are (`game/src/common.js`, ~1,190 everyday words): the word log, hints and screenshots now show real words (PLANET, CASTLE, BAKING) instead of the longest dictionary entries, and boards are dealt to be rich in common words. The score event now lives in a strip above the board instead of a giant pill over the tiles.

Play locally: `node serve.ts`, then open http://localhost:8080.

Screenshots: `screenshots/` — 1 cover (title poster: one rule, the bans ladder, a clean word scores, a banned word dies), 2 a word scored with its formula, 3 chain x5 rebuilt after a banned word died, 4 results edition. v4 also puts the six bans as a ladder in the top bar, logs banned/rejected words in red, and sets the results screen as a newspaper edition with medal pills. Each is a real render of the game's own code, taken with Playwright; deterministic states via `?shot=play|menu|chain|end&seed=9`.
