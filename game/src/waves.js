// Komposisi gelombang — murni, tanpa Three.js, supaya bisa dites di Node.
// Tiga tipe musuh: drone (dasar), penembak (menembak ke arah pemain),
// penyelam (menukik cepat ke arah pemain). Jumlah dan kecepatan naik per gelombang.
import { CONFIG } from './config.js';

export const ENEMY_TYPES = {
  drone: { hp: 1, speed: 6, score: 1, shootInterval: 0, dive: false },
  penembak: { hp: 2, speed: 4.5, score: 2, shootInterval: 2.4, dive: false },
  penyelam: { hp: 1, speed: 9, score: 2, shootInterval: 0, dive: true },
};

// Nama era untuk gelombang n (1-based), berputar tiap 5 gelombang.
export function eraName(wave) {
  return CONFIG.eras[(wave - 1) % CONFIG.eras.length];
}

// Warna neon era untuk gelombang n.
export function eraColor(wave) {
  const colors = [0xff5fa2, 0x37e6ff, 0xffc93c, 0x9d6bff, 0x3cff7a];
  return colors[(wave - 1) % colors.length];
}

// Berapa musuh di gelombang n, dan campuran tipenya.
export function waveComposition(wave) {
  const total = 6 + wave * 3;
  const shooters = Math.min(2 + Math.floor(wave / 2), Math.floor(total / 3));
  const divers = Math.min(1 + Math.floor(wave / 3), Math.floor(total / 4));
  const drones = total - shooters - divers;
  return { total, drone: drones, penembak: shooters, penyelam: divers };
}

// Kecepatan gerak musuh di gelombang n (naik 8% per gelombang).
export function waveSpeed(wave, baseSpeed) {
  return baseSpeed * (1 + 0.08 * (wave - 1));
}

// Interval spawn antar musuh dalam satu gelombang (makin rapat makin tinggi gelombang).
export function spawnInterval(wave) {
  return Math.max(0.35, 1.1 - 0.07 * wave);
}
