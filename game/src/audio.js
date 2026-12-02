// Suara sintetis WebAudio — tanpa file audio, semua dibuat di kode.
let ctx = null;
let muted = false;
let musicTimer = null;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) {
  muted = m;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, vol, lowpass) {
  if (muted || !ensureAudio()) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  shoot() { tone(880, 0.08, 'square', 0.05, 220); },
  enemyShoot() { tone(320, 0.12, 'sawtooth', 0.04, 140); },
  explosion() { noise(0.35, 0.22, 900); tone(120, 0.3, 'sine', 0.18, 40); },
  hit() { noise(0.2, 0.15, 1400); },
  powerup() { tone(523, 0.09, 'sine', 0.12); setTimeout(() => tone(659, 0.09, 'sine', 0.12), 80); setTimeout(() => tone(784, 0.14, 'sine', 0.12), 160); },
  waveClear() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.12, 'triangle', 0.12), i * 90)); },
  gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.25, 'triangle', 0.14), i * 160)); },
  nearMiss() { tone(1568, 0.05, 'sine', 0.05); },
  bomb() { noise(0.6, 0.25, 500); tone(90, 0.5, 'sine', 0.2, 30); },
};

// Bass pulse sederhana sebagai musik latar — dimulai saat permainan jalan.
export function startMusic() {
  if (!ensureAudio() || musicTimer) return;
  const notes = [55, 55, 65.4, 49];
  let i = 0;
  musicTimer = setInterval(() => {
    if (muted) return;
    tone(notes[i % notes.length], 0.4, 'triangle', 0.05);
    i++;
  }, 500);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
