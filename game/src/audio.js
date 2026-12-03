// BROKEN TYPE — audio.js: every sound is synthesised with WebAudio, no files.
// One clear job: the bleeps. Mute with M.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}
export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

// A short tone: frequency, seconds, shape, volume, optional slide to another pitch.
function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function chord(notes, dur, type, vol, gap) {
  notes.forEach((f, i) => {
    setTimeout(() => tone(f, dur, type, vol), i * (gap ?? 70));
  });
}

export const sfx = {
  // Click a tile: a soft wooden tick.
  click() {
    tone(720, 0.05, 'square', 0.05);
  },
  // A valid word: a rising major arpeggio, higher with the chain.
  valid(chain) {
    const base = 523 + Math.min(chain, 5) * 40;
    chord([base, base * 1.25, base * 1.5, base * 2], 0.16, 'triangle', 0.09);
  },
  // Not a word: a low buzz.
  invalid() {
    tone(140, 0.18, 'sawtooth', 0.08, 90);
  },
  // A word used the banned letter: a dull thud, chain lost.
  banned() {
    tone(220, 0.25, 'sawtooth', 0.1, 70);
    setTimeout(() => tone(110, 0.3, 'square', 0.07), 90);
  },
  // Chain climbed: a bright ping.
  chainUp() {
    tone(880, 0.1, 'sine', 0.08, 1320);
  },
  // Hint spent: a soft shimmer.
  hint() {
    chord([660, 990], 0.12, 'sine', 0.06);
  },
  // Round over: a little fanfare.
  roundEnd() {
    chord([523, 659, 784, 1047], 0.22, 'triangle', 0.09, 110);
  },
  // Game over: a longer fanfare.
  gameOver() {
    chord([392, 523, 659, 784, 1047, 1319], 0.28, 'triangle', 0.09, 130);
  },
  // Last 5 seconds: a tick.
  tick() {
    tone(980, 0.04, 'square', 0.045);
  },
  // Medal earned: a sparkle.
  medal() {
    chord([1047, 1319, 1568], 0.14, 'sine', 0.07, 60);
  },
};
