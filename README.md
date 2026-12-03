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
- 12 medals, 3 hints per game (H reveals a hidden word), best word, accuracy, and a results screen.
- All art is drawn in code on canvas; all sound is synthesised with WebAudio. No network requests, no external files: `game/index.html` plays offline.
- Dictionary: 28,410 English words (3-8 letters), gzip-packed into one line in `game/src/words.js`, decoded at load into a trie. v2 doubled the dictionary: the v1 base (14,518) missed 100 of 682 common words players try (14.7%); v2 adds inflected forms (-s/-es/-ed/-ing/-ly/-ful/-less/-er/-est) and common base words, and misses 0 of 682.

Play locally: `node serve.ts`, then open http://localhost:8080.

Screenshots: `screenshots/` — 1 cover (a word scored), 2 how-to poster, 3 chain x5, 4 results. Each is a real render of the game's own code, taken with Playwright; deterministic states via `?shot=play|menu|chain|end&seed=9`.
