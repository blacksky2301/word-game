// BROKEN TYPE — render.js: everything the player sees, drawn on one canvas.
// One clear job: the look. The top-10 pattern, applied to a word game:
// a dense HUD (~25 numbers a frame), one rule in one line, big event text
// with its formula, a named world (a letterpress print shop), and progression
// everywhere (rounds, medals, chain, hints).
import { GAME, ROUNDS, MEDALS, fmtMult, wordScore } from './config.js';
import { BOARD } from './input.js';
import { isMuted, toggleMute } from './audio.js';

const W = GAME.width;
const H = GAME.height;

// Letterpress palette: ink blue, cream paper, gold, broken red.
const C = {
  bg: '#141a26',
  bg2: '#1b2334',
  paper: '#f4ead5',
  paper2: '#e9dcc0',
  ink: '#1f2430',
  inkSoft: '#4a5160',
  gold: '#e8a33d',
  goldSoft: '#f5c86e',
  red: '#d94848',
  redDark: '#a83232',
  green: '#4caf7d',
  blue: '#5b8dd9',
  cream: '#f4ead5',
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill, stroke) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function text(ctx, s, x, y, font, color, align = 'left', baseline = 'alphabetic') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.fillText(s, x, y);
}

function button(ctx, ui, x, y, w, h, label, font, bg, fg, onClick) {
  rr(ctx, x, y, w, h, 8);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, font, fg, 'center', 'middle');
  ui.buttons.push({ x, y, w, h, onClick });
}

function drawTile(ctx, x, y, size, letter, state, order) {
  // state: 'normal' | 'banned' | 'selected' | 'hint' | 'playable'
  const banned = state === 'banned';
  rr(ctx, x, y, size, size, 12);
  ctx.fillStyle = banned ? C.red : state === 'selected' ? C.gold : C.paper;
  ctx.fill();
  ctx.strokeStyle = banned ? C.redDark : state === 'selected' ? '#b57a1e' : '#c9b995';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Metal-type shading: a darker foot at the bottom of the block.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  rr(ctx, x + 6, y + size - 16, size - 12, 10, 5);
  ctx.fill();
  if (state === 'hint') {
    ctx.strokeStyle = C.blue;
    ctx.lineWidth = 5;
    rr(ctx, x + 3, y + 3, size - 6, size - 6, 10);
    ctx.stroke();
  }
  if (state === 'playable') {
    ctx.strokeStyle = 'rgba(232,163,61,0.55)';
    ctx.lineWidth = 3;
    rr(ctx, x + 5, y + 5, size - 10, size - 10, 9);
    ctx.stroke();
  }
  text(ctx, letter.toUpperCase(), x + size / 2, y + size / 2 + 4, `bold ${Math.floor(size * 0.52)}px Georgia, serif`, banned ? '#fff' : C.ink, 'center', 'middle');
  if (banned) {
    // The crack: two lines across the broken type.
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 14, y + size * 0.3);
    ctx.lineTo(x + size - 18, y + size * 0.62);
    ctx.moveTo(x + 18, y + size * 0.72);
    ctx.lineTo(x + size - 14, y + size * 0.42);
    ctx.stroke();
  }
  if (order > 0) {
    ctx.fillStyle = C.ink;
    ctx.beginPath();
    ctx.arc(x + size - 16, y + 16, 13, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, String(order), x + size - 16, y + 17, 'bold 15px Arial, sans-serif', '#fff', 'center', 'middle');
  }
}

function drawTopBar(ctx, game) {
  panel(ctx, 0, 0, W, 72, C.bg2);
  text(ctx, 'BROKEN TYPE', 20, 30, 'bold 30px Georgia, serif', C.paper);
  text(ctx, 'the banned-letter word game', 20, 56, '15px Georgia, serif', C.goldSoft);
  // Round ladder + timer in the middle. v4: the six bans as chips — past
  // dimmed, current gold, future outline — so the escalation (E x3 ... EA x4)
  // is visible in every frame, not just on the menu.
  const round = game.round();
  const chipW = 46;
  const chipH = 24;
  const chipGap = 6;
  const ladderW = ROUNDS.length * chipW + (ROUNDS.length - 1) * chipGap;
  const rl = game.roundIndex === ROUNDS.length - 1 ? 'FINAL' : `ROUND ${game.roundIndex + 1}`;
  text(ctx, `${rl} · ${game.roundIndex + 1}/6`, 640 - ladderW / 2 - 14, 21, 'bold 15px Arial, sans-serif', C.paper, 'right', 'middle');
  ROUNDS.forEach((r, i) => {
    const cx = 640 - ladderW / 2 + i * (chipW + chipGap);
    const cur = i === game.roundIndex;
    const done = i < game.roundIndex;
    rr(ctx, cx, 8, chipW, chipH, 6);
    if (cur || done) {
      ctx.fillStyle = cur ? C.gold : '#2c3750';
      ctx.fill();
    }
    ctx.strokeStyle = cur ? '#b57a1e' : '#3a4356';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, r.ban.toUpperCase(), cx + chipW / 2, 21, 'bold 14px Arial, sans-serif', cur ? C.ink : done ? '#8b93a5' : C.paper, 'center', 'middle');
  });
  const frac = Math.max(0, game.timeLeftMs / (GAME.roundSeconds * 1000));
  const tw = 360;
  rr(ctx, 640 - tw / 2, 38, tw, 16, 8);
  ctx.fillStyle = '#0d1119';
  ctx.fill();
  const tc = frac > 0.5 ? C.green : frac > 0.2 ? C.gold : C.red;
  if (frac > 0) {
    rr(ctx, 640 - tw / 2, 38, tw * frac, 16, 8);
    ctx.fillStyle = tc;
    ctx.fill();
  }
  const secs = Math.ceil(game.timeLeftMs / 1000);
  text(ctx, `${secs}s`, 840, 52, 'bold 18px Arial, sans-serif', frac <= 0.2 && Math.floor(performance.now() / 300) % 2 === 0 ? C.red : C.paper, 'left', 'middle');
  // Score, huge, right.
  text(ctx, 'SCORE', 1260, 24, 'bold 15px Arial, sans-serif', C.goldSoft, 'right');
  text(ctx, game.score.toLocaleString('en-US'), 1260, 58, 'bold 34px Arial, sans-serif', C.paper, 'right');
}

function drawLeftPanel(ctx, game, ui) {
  const x = 16;
  let y = 88;
  // Banned letter: the broken type, huge.
  const round = game.round();
  panel(ctx, x, y, 328, 148, C.paper);
  text(ctx, 'BANNED THIS ROUND', x + 16, y + 28, 'bold 16px Arial, sans-serif', C.redDark);
  const bans = round.ban.toUpperCase().split('');
  const bw = bans.length === 1 ? 84 : 64;
  bans.forEach((b, i) => {
    const bx = x + 24 + i * (bw + 12);
    rr(ctx, bx, y + 44, bw, 72, 10);
    ctx.fillStyle = C.red;
    ctx.fill();
    text(ctx, b, bx + bw / 2, y + 82, 'bold 52px Georgia, serif', '#fff', 'center', 'middle');
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx + 10, y + 62);
    ctx.lineTo(bx + bw - 12, y + 96);
    ctx.stroke();
  });
  text(ctx, `pays ${fmtMult(round.banMult)}  ·  ${round.note}`, x + 16, y + 132, '15px Georgia, serif', C.inkSoft);
  y += 160;
  // One rule, three lines so it never overflows the panel.
  panel(ctx, x, y, 328, 88, C.gold);
  text(ctx, 'ONE RULE:', x + 16, y + 26, 'bold 17px Arial, sans-serif', C.redDark);
  text(ctx, 'Spell words without', x + 16, y + 50, '16px Georgia, serif', C.ink);
  text(ctx, 'the broken letter.', x + 16, y + 72, '16px Georgia, serif', C.ink);
  y += 100;
  // Word log: last words with their math.
  panel(ctx, x, y, 328, 218, C.bg2, '#2c3750');
  text(ctx, 'WORD LOG — last words, with their math', x + 14, y + 26, 'bold 14px Arial, sans-serif', C.goldSoft);
  if (game.wordLog.length === 0) {
    text(ctx, 'No words yet. Click letters,', x + 14, y + 60, '15px Georgia, serif', '#8b93a5');
    text(ctx, 'then ENTER to score.', x + 14, y + 82, '15px Georgia, serif', '#8b93a5');
  } else {
    game.wordLog.slice(0, 6).forEach((e, i) => {
      const ey = y + 56 + i * 27;
      if (e.died) {
        // v4: deaths and rejects sit in the log in red — the risk, on record.
        const label = `✗ ${e.word.toUpperCase()}`;
        text(ctx, label, x + 14, ey, 'bold 17px Arial, sans-serif', C.red);
        const wWidth = ctx.measureText(label).width;
        text(ctx, e.formula, x + 24 + wWidth, ey, '12px Arial, sans-serif', '#a56a6a');
        return;
      }
      text(ctx, e.word.toUpperCase(), x + 14, ey, 'bold 17px Arial, sans-serif', C.paper);
      const wWidth = ctx.measureText(e.word.toUpperCase()).width;
      text(ctx, e.formula, x + 24 + wWidth, ey, '12px Arial, sans-serif', '#8b93a5');
      text(ctx, `+${e.points.toLocaleString('en-US')}`, x + 314, ey, 'bold 17px Arial, sans-serif', C.goldSoft, 'right');
    });
  }
  y += 230;
  // Medals.
  panel(ctx, x, y, 328, 66, C.bg2, '#2c3750');
  text(ctx, `MEDALS  ${game.medals.size}/${MEDALS.length}`, x + 14, y + 26, 'bold 16px Arial, sans-serif', C.paper);
  for (let i = 0; i < MEDALS.length; i++) {
    const mx = x + 16 + i * 25;
    ctx.beginPath();
    ctx.arc(mx, y + 46, 9, 0, Math.PI * 2);
    ctx.fillStyle = game.medals.has(MEDALS[i].id) ? C.gold : '#2c3750';
    ctx.fill();
    ctx.strokeStyle = '#4a5468';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (game.medals.has(MEDALS[i].id)) {
      text(ctx, '★', mx, y + 47, '11px Arial, sans-serif', C.ink, 'center', 'middle');
    }
  }
  y += 78;
  // Controls.
  text(ctx, 'CLICK / DRAG letters · TYPE to spell · ENTER score', x + 4, y + 18, '13px Arial, sans-serif', '#8b93a5');
  text(ctx, 'BACKSPACE undo · ESC clear · TAB hint', x + 4, y + 38, '13px Arial, sans-serif', '#8b93a5');
}

function drawRightPanel(ctx, game, ui, now) {
  const x = 936;
  let y = 88;
  // Chain, huge.
  const chainMult = Math.min(game.chain, GAME.chainCap);
  panel(ctx, x, y, 328, 110, C.bg2, '#2c3750');
  text(ctx, 'CHAIN', x + 16, y + 28, 'bold 16px Arial, sans-serif', C.goldSoft);
  text(ctx, `x${chainMult}`, x + 16, y + 82, 'bold 56px Arial, sans-serif', chainMult >= 3 ? C.gold : C.paper);
  text(ctx, game.chain > 0 ? `${game.chain} words in a row` : 'words inside 8s climb it', x + 150, y + 52, '15px Georgia, serif', '#8b93a5');
  text(ctx, game.chain > 0 ? 'keep it alive!' : 'a bad word breaks it', x + 150, y + 76, '15px Georgia, serif', '#8b93a5');
  y += 122;
  // Hints.
  panel(ctx, x, y, 328, 84, C.bg2, '#2c3750');
  text(ctx, `HINTS  ${game.hintsLeft}/${GAME.hintsPerGame}`, x + 16, y + 28, 'bold 16px Arial, sans-serif', C.paper);
  text(ctx, 'reveals a hidden word', x + 16, y + 52, '14px Georgia, serif', '#8b93a5');
  button(ctx, ui, x + 216, y + 14, 96, 56, 'HINT (TAB)', 'bold 16px Arial, sans-serif', game.hintsLeft > 0 ? C.blue : '#3a4356', '#fff', () => game.useHint(performance.now()));
  y += 96;
  // Best word + words left.
  panel(ctx, x, y, 328, 110, C.bg2, '#2c3750');
  text(ctx, 'BEST WORD', x + 16, y + 28, 'bold 16px Arial, sans-serif', C.goldSoft);
  text(ctx, game.stats.bestWord ? game.stats.bestWord.toUpperCase() : '—', x + 16, y + 62, 'bold 26px Georgia, serif', C.paper);
  text(ctx, game.stats.bestWord ? `+${game.stats.bestPoints.toLocaleString('en-US')}` : '', x + 312, y + 62, 'bold 22px Arial, sans-serif', C.goldSoft, 'right');
  text(ctx, `${game.wordsLeft()} words still hidden in this grid`, x + 16, y + 92, '14px Georgia, serif', '#8b93a5');
  y += 122;
  // Next round preview.
  panel(ctx, x, y, 328, 84, C.bg2, '#2c3750');
  if (game.roundIndex < ROUNDS.length - 1) {
    const next = ROUNDS[game.roundIndex + 1];
    text(ctx, 'NEXT ROUND', x + 16, y + 28, 'bold 16px Arial, sans-serif', C.goldSoft);
    text(ctx, `${next.label} — BAN ${next.ban.toUpperCase().split('').join(' ')} pays ${fmtMult(next.banMult)}`, x + 16, y + 56, '16px Georgia, serif', C.paper);
  } else {
    text(ctx, 'FINAL ROUND', x + 16, y + 28, 'bold 16px Arial, sans-serif', C.goldSoft);
    text(ctx, 'Finish strong — no round after this', x + 16, y + 56, '16px Georgia, serif', C.paper);
  }
  y += 96;
  // Sound (button only — v3 removed the M shortcut: M is a letter, and any
  // word containing it could not be typed).
  button(ctx, ui, x, y, 328, 44, isMuted() ? 'SOUND: OFF' : 'SOUND: ON', 'bold 15px Arial, sans-serif', C.bg2, C.paper, () => toggleMute());
}

function drawBoard(ctx, game, now) {
  const size = GAME.gridSize;
  if (!game.grid || game.grid.length !== size * size) return BOARD.y + size * (BOARD.cell + BOARD.gap) + 8;
  const ban = game.banSet();
  const last = game.current.path.length > 0 ? game.current.path[game.current.path.length - 1] : -1;
  const hintSet = new Set(game.hintPath && now < game.hintPath.until ? game.hintPath.path : []);
  // v3: the current word no longer draws here — it lives in the strip above
  // the board (drawStrip), so it never collides with the top bar.
  // Tiles, with a shake when a bad word lands.
  const shake = now < game.shakeUntil ? (Math.random() - 0.5) * 10 : 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const i = r * size + c;
      const x = BOARD.x + c * (BOARD.cell + BOARD.gap) + shake;
      const y = BOARD.y + r * (BOARD.cell + BOARD.gap);
      const letter = game.grid[i];
      const selIdx = game.current.path.indexOf(i);
      let state = 'normal';
      if (ban.has(letter)) state = 'banned';
      if (selIdx >= 0) state = 'selected';
      else if (hintSet.has(i)) state = 'hint';
      else if (last >= 0 && game.current.path.length > 0) {
        // Playable next tiles glow faintly.
        const lr = Math.floor(last / size);
        const lc = last % size;
        if (Math.abs(lr - r) <= 1 && Math.abs(lc - c) <= 1) state = 'playable';
      }
      drawTile(ctx, x, y, BOARD.cell, letter, state, selIdx >= 0 ? selIdx + 1 : 0);
    }
  }
  // Selection path lines.
  if (game.current.path.length > 1) {
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    game.current.path.forEach((cell, i) => {
      const px = BOARD.x + (cell % size) * (BOARD.cell + BOARD.gap) + BOARD.cell / 2;
      const py = BOARD.y + Math.floor(cell / size) * (BOARD.cell + BOARD.gap) + BOARD.cell / 2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }
  // Submit / clear buttons under the board.
  const by = BOARD.y + size * (BOARD.cell + BOARD.gap) + 8;
  return by;
}

// v3: ONE strip above the board that carries both jobs — the current word with
// its points preview, and the score event when one is live. The old design drew
// a giant event pill (108px tall, 64px type) over the middle of the board,
// hiding 4-6 tiles in the two most important screenshots; every neighbour puts
// its big moment in a strip that never covers the play area (WORDWELD's "Ready"
// strip, WORD REACTOR's gold formula strip). The board moved down (BOARD.y
// 96 -> 148) so the strip fits without covering any tile. The strip is one
// line: title left, formula right, shrunk/truncated to fit.
function drawStrip(ctx, game, now) {
  const x = BOARD.x;
  const w = GAME.gridSize * (BOARD.cell + BOARD.gap) - BOARD.gap;
  const y = 84;
  const h = 52;
  const mid = y + h / 2 + 1;
  const ev = game.event && now < game.event.until ? game.event : null;
  if (ev) {
    const fill = ev.kind === 'good' ? C.gold : ev.kind === 'bad' ? C.red : C.blue;
    const fg = ev.kind === 'good' ? C.ink : '#fff';
    const fade = Math.min(1, (ev.until - now) / 400);
    ctx.save();
    ctx.globalAlpha = fade;
    rr(ctx, x, y, w, h, 10);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.font = 'bold 26px Georgia, serif';
    const tw = ctx.measureText(ev.title).width;
    let sub = ev.sub;
    let subFont = 15;
    ctx.font = `bold ${subFont}px Arial, sans-serif`;
    while (subFont > 11 && tw + 32 + ctx.measureText(sub).width > w - 32) {
      subFont -= 1;
      ctx.font = `bold ${subFont}px Arial, sans-serif`;
    }
    while (tw + 32 + ctx.measureText(sub).width > w - 32 && sub.length > 4) {
      sub = sub.slice(0, -2) + '…';
    }
    text(ctx, ev.title, x + 16, mid, 'bold 26px Georgia, serif', fg, 'left', 'middle');
    text(ctx, sub, x + w - 16, mid, `bold ${subFont}px Arial, sans-serif`, fg, 'right', 'middle');
    ctx.restore();
    return;
  }
  // No event: the strip shows the word being spelled, with a points preview.
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = C.bg2;
  ctx.fill();
  ctx.strokeStyle = '#2c3750';
  ctx.lineWidth = 2;
  ctx.stroke();
  const cur = game.current.word;
  if (cur) {
    const ban = game.banSet();
    const usesBan = [...cur].some((c) => ban.has(c));
    text(ctx, cur.toUpperCase().split('').join(' '), x + 16, mid, 'bold 27px Georgia, serif', usesBan ? C.red : C.paper, 'left', 'middle');
    if (cur.length >= GAME.minWordLen && !usesBan) {
      const preview = wordScore(cur.length, game.round().banMult, Math.min(game.chain + 1, GAME.chainCap));
      text(ctx, `worth ~${preview.toLocaleString('en-US')} — ENTER to score`, x + w - 16, mid, '15px Arial, sans-serif', C.goldSoft, 'right', 'middle');
    } else if (usesBan) {
      text(ctx, 'uses the banned letter!', x + w - 16, mid, 'bold 15px Arial, sans-serif', C.red, 'right', 'middle');
    }
  } else {
    text(ctx, 'Click letters to spell a word', x + 16, mid, '16px Georgia, serif', '#8b93a5', 'left', 'middle');
  }
}

function drawMedalToast(ctx, game, now) {
  if (!game.newMedal || now > game.newMedal.until) return;
  const m = game.newMedal;
  // v3: moved below the strip (was y=84, overlapping it) — it now sits over
  // the top row of tiles for 2.8s after a medal. Never in the screenshots.
  panel(ctx, 440, 140, 400, 64, C.gold);
  text(ctx, `★ MEDAL: ${m.name}`, 640, 166, 'bold 20px Arial, sans-serif', C.ink, 'center');
  text(ctx, m.desc, 640, 192, '15px Georgia, serif', C.inkSoft, 'center');
}

function drawIntermission(ctx, game) {
  const it = game.intermission;
  if (!it) return;
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 340, 230, 600, 220, C.paper);
  text(ctx, it.title, 640, 290, 'bold 40px Georgia, serif', C.ink, 'center');
  it.lines.forEach((line, i) => {
    text(ctx, line, 640, 340 + i * 34, '20px Georgia, serif', C.inkSoft, 'center');
  });
  text(ctx, 'Next round starts soon…', 640, 420, 'bold 16px Arial, sans-serif', C.redDark, 'center');
}

function drawMenu(ctx, game, ui, now) {
  // Letterpress poster: title, one rule, how to play, the bans, play button.
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  // Decorative type blocks along the top.
  const letters = 'BROKENTYPE';
  for (let i = 0; i < letters.length; i++) {
    drawTile(ctx, 90 + i * 108, 24, 92, letters[i], i === 5 ? 'banned' : 'normal', 0);
  }
  text(ctx, 'BROKEN TYPE', 640, 210, 'bold 84px Georgia, serif', C.paper, 'center');
  text(ctx, 'the banned-letter word game', 640, 252, '28px Georgia, serif', C.goldSoft, 'center');
  panel(ctx, 290, 280, 700, 58, C.gold);
  text(ctx, 'ONE RULE: SPELL WORDS WITHOUT THE BROKEN LETTER', 640, 316, 'bold 19px Arial, sans-serif', C.redDark, 'center');
  const how = [
    '1 · CLICK letters on the board (or TYPE them) to spell a word, 3+ letters.',
    '2 · ENTER scores it: length² × 10 × BAN × CHAIN. Fast words CHAIN up to x5.',
    '3 · A word with the banned letter dies — and breaks your chain.',
    '4 · Hints (TAB) reveal a hidden word. 3 per game. 6 rounds, 60 seconds each.',
  ];
  how.forEach((line, i) => {
    text(ctx, line, 640, 380 + i * 32, '19px Georgia, serif', C.paper, 'center');
  });
  // The bans table.
  text(ctx, 'THE BANS — rarer ban, bigger pay', 640, 540, 'bold 19px Arial, sans-serif', C.goldSoft, 'center');
  ROUNDS.forEach((r, i) => {
    const x = 300 + i * 120;
    text(ctx, r.ban.toUpperCase(), x + 50, 580, 'bold 30px Georgia, serif', r.ban.length > 1 ? C.red : C.paper, 'center');
    text(ctx, `pays ${fmtMult(r.banMult)}`, x + 50, 606, '15px Arial, sans-serif', '#8b93a5', 'center');
  });
  button(ctx, ui, 490, 630, 300, 64, '▶  PLAY', 'bold 28px Arial, sans-serif', C.gold, C.ink, () => ui.start());
  // v4 demo chips flanking PLAY: the twist as a picture — a clean word
  // scores, a word with the banned letter dies (DOVETAIL's cover demo).
  panel(ctx, 110, 630, 340, 64, '#1d2b22', C.green);
  text(ctx, 'GLUE ✓', 132, 658, 'bold 24px Georgia, serif', C.paper);
  text(ctx, 'clean word · scores +1,200', 132, 684, '14px Arial, sans-serif', '#9fd8b4');
  panel(ctx, 830, 630, 340, 64, '#2e1d22', C.red);
  text(ctx, 'BOAT ✗', 852, 658, 'bold 24px Georgia, serif', C.paper);
  text(ctx, 'banned O inside · the word dies', 852, 684, '14px Arial, sans-serif', '#e8a0a0');
  text(ctx, 'CLICK letters · TYPE to spell · ENTER score · TAB hint', 640, 716 - 8, '14px Arial, sans-serif', '#8b93a5', 'center');
}

function drawGameOver(ctx, game, ui) {
  ctx.fillStyle = 'rgba(10,14,22,0.82)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 260, 70, 760, 580, C.paper);
  // v4: the results are a newspaper edition — masthead, rules, medal pills —
  // the letterpress world the menu promises, paid off at the end.
  text(ctx, 'T H E   B R O K E N   T Y P E   G A Z E T T E', 640, 108, 'bold 17px Georgia, serif', C.inkSoft, 'center');
  ctx.fillStyle = C.ink;
  ctx.fillRect(320, 120, 640, 3);
  ctx.fillRect(320, 127, 640, 1);
  text(ctx, 'GAME OVER', 640, 182, 'bold 56px Georgia, serif', C.ink, 'center');
  text(ctx, 'Six rounds · the press stops · here is your edition.', 640, 214, '20px Georgia, serif', C.inkSoft, 'center');
  text(ctx, game.score.toLocaleString('en-US'), 640, 292, 'bold 72px Arial, sans-serif', C.redDark, 'center');
  text(ctx, 'TOTAL SCORE', 640, 322, 'bold 16px Arial, sans-serif', C.inkSoft, 'center');
  const rows = [
    ['Words found', String(game.stats.valid)],
    ['Best word', game.stats.bestWord ? `${game.stats.bestWord.toUpperCase()}  +${game.stats.bestPoints.toLocaleString('en-US')}` : '—'],
    ['Best chain', `x${Math.min(game.stats.bestChain, GAME.chainCap)}`],
    ['Accuracy', `${game.accuracy()}%  (${game.stats.valid}/${game.stats.submitted} words)`],
    ['Medals', `${game.medals.size}/${MEDALS.length}`],
  ];
  rows.forEach((r, i) => {
    const y = 362 + i * 34;
    text(ctx, r[0], 420, y, '19px Georgia, serif', C.inkSoft);
    text(ctx, r[1], 860, y, 'bold 19px Arial, sans-serif', C.ink, 'right');
  });
  // Medal pills, packed into centered rows.
  const names = MEDALS.filter((m) => game.medals.has(m.id)).map((m) => `★ ${m.name}`);
  if (names.length > 0) {
    ctx.font = 'bold 14px Arial, sans-serif';
    const pillRows = [[]];
    let rowW = 0;
    names.forEach((n) => {
      const w = Math.ceil(ctx.measureText(n).width) + 26;
      if (rowW + w > 680 && pillRows[pillRows.length - 1].length > 0) {
        pillRows.push([]);
        rowW = 0;
      }
      pillRows[pillRows.length - 1].push({ n, w });
      rowW += w + 8;
    });
    pillRows.slice(0, 2).forEach((row, ri) => {
      const tw = row.reduce((s, p) => s + p.w, 0) + (row.length - 1) * 8;
      let px = 640 - tw / 2;
      const py = 512 + ri * 38;
      row.forEach((p) => {
        rr(ctx, px, py, p.w, 30, 15);
        ctx.fillStyle = C.gold;
        ctx.fill();
        text(ctx, p.n, px + p.w / 2, py + 16, 'bold 14px Arial, sans-serif', C.ink, 'center', 'middle');
        px += p.w + 8;
      });
    });
  } else {
    text(ctx, 'No medals this time — the type was unkind.', 640, 540, '15px Georgia, serif', C.gold, 'center');
  }
  button(ctx, ui, 490, 592, 300, 48, 'PLAY AGAIN  (R)', 'bold 20px Arial, sans-serif', C.gold, C.ink, () => ui.start());
}

export function draw(ctx, game, ui, now) {
  ui.buttons.length = 0;
  // Background: ink blue with a faint paper grain of dots.
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(244,234,213,0.03)';
  for (let x = 20; x < W; x += 46) {
    for (let y = 90; y < H; y += 46) {
      ctx.fillRect(x, y, 2, 2);
    }
  }
  if (game.state === 'menu') {
    drawMenu(ctx, game, ui, now);
    return;
  }
  drawTopBar(ctx, game);
  drawLeftPanel(ctx, game, ui);
  drawRightPanel(ctx, game, ui, now);
  drawStrip(ctx, game, now);
  const by = drawBoard(ctx, game, now);
  // Submit / clear under the board.
  button(ctx, ui, BOARD.x + 60, by, 200, 52, 'SCORE  (ENTER)', 'bold 18px Arial, sans-serif', C.gold, C.ink, () => game.submitWord(performance.now()));
  button(ctx, ui, BOARD.x + 280, by, 140, 52, 'CLEAR  (ESC)', 'bold 18px Arial, sans-serif', C.bg2, C.paper, () => game.clearSelection());
  drawMedalToast(ctx, game, now);
  if (game.state === 'roundEnd') drawIntermission(ctx, game);
  if (game.state === 'gameOver') drawGameOver(ctx, game, ui);
}
