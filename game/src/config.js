// Arcade Nusantara — Mesin Waktu: semua konstanta permainan di satu tempat.
// Satuan dunia: meter di bidang XZ; kapal pemain bergerak di X (lebar) dan Z (depan-belakang).
export const CONFIG = {
  // Arena: lebar (X) dan kedalaman (Z) area tempur.
  arenaWidth: 46,
  arenaDepth: 60,
  playerZ: 24,
  playerMinX: -20,
  playerMaxX: 20,
  playerMinZ: 14,
  playerMaxZ: 30,
  // Kapal pemain.
  playerSpeed: 26,
  playerRadius: 1.6,
  playerFireInterval: 0.16,
  playerLives: 3,
  invulnerableSeconds: 2.5,
  // Peluru pemain.
  bulletSpeed: 55,
  bulletRadius: 0.45,
  // Musuh.
  enemyBulletSpeed: 22,
  enemyRadius: 1.7,
  // Skor.
  killBase: 100,
  nearMissBonus: 25,
  nearMissDistance: 2.6,
  waveClearBonus: 250,
  comboWindowSeconds: 3,
  comboMaxMultiplier: 8,
  // Power-up.
  powerupDropChance: 0.16,
  powerupDurationSeconds: 12,
  bombRadius: 26,
  // Gelombang: nama era per gelombang (berputar).
  eras: ['MAJAPAHIT', 'SAMUDRA', 'KEMERDEKAAN', 'MILENIUM', 'MASA DEPAN'],
  // Kamera.
  cameraFov: 55,
};

// Warna neon per era — dipakai untuk musuh, peluru, dan grid lantai.
export const ERA_COLORS = [0xff5fa2, 0x37e6ff, 0xffc93c, 0x9d6bff, 0x3cff7a];
