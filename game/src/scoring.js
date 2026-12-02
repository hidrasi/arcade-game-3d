// Aturan skor — murni, tanpa Three.js, supaya bisa dites di Node.
// Kill: 100 x pengali gelombang x pengali kombo. Kombo naik tiap kill dalam
// 3 detik, maks x8. Near-miss (peluru musuh lewat dekat): +25.
import { CONFIG } from './config.js';

export function killScore(wave, comboMultiplier, typeScore) {
  const waveMultiplier = 1 + 0.1 * (wave - 1);
  return Math.round(CONFIG.killBase * waveMultiplier * comboMultiplier * typeScore);
}

export function comboMultiplier(comboCount) {
  return Math.min(1 + Math.floor(comboCount / 3), CONFIG.comboMaxMultiplier);
}

export function nearMissScore() {
  return CONFIG.nearMissBonus;
}

export function waveClearScore(wave) {
  return CONFIG.waveClearBonus * wave;
}

// State skor sederhana untuk dites: { score, combo, comboTimer, best }.
export function newScoreState() {
  return { score: 0, combo: 0, comboTimer: 0, best: 0 };
}

export function addKill(state, wave, typeScore) {
  const mult = comboMultiplier(state.combo);
  const gained = killScore(wave, mult, typeScore);
  state.score += gained;
  state.combo += 1;
  state.comboTimer = CONFIG.comboWindowSeconds;
  return gained;
}

export function tickCombo(state, dt) {
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
}
