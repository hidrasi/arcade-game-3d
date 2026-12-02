// Autopilot untuk tes: kejar musuh terdekat, hindari peluru, tembak terus.
// Dipakai lewat ?bot=1 (di browser) dan fastForward() untuk tes headless.
import { CONFIG } from './config.js';
import { distSq } from './collide.js';

export function botDecide(game, input) {
  const { player, enemies, bullets } = game;
  if (!player.alive) return;
  // Ancaman terdekat: peluru musuh yang menuju pemain.
  let dodge = 0;
  let nearestBulletD2 = Infinity;
  for (const b of bullets.enemy) {
    if (b.vz > 0 && b.z < player.z && b.z > player.z - 18) {
      const d2 = distSq({ x: b.x, z: b.z }, { x: player.x, z: player.z });
      if (d2 < nearestBulletD2) { nearestBulletD2 = d2; dodge = b.x < player.x ? 1 : -1; }
    }
  }
  // Target: musuh terdekat.
  let target = null;
  let bestD2 = Infinity;
  for (const e of enemies.list) {
    const d2 = distSq({ x: e.x, z: e.z }, { x: player.x, z: player.z });
    if (d2 < bestD2) { bestD2 = d2; target = e; }
  }
  // Arah: hindari peluru dulu, kalau tidak ada ancaman kejar musuh.
  let moveX = 0;
  if (nearestBulletD2 < 36) {
    moveX = dodge;
  } else if (target) {
    const diff = target.x - player.x;
    moveX = Math.abs(diff) > 1 ? Math.sign(diff) : 0;
  }
  // Tulis ke input sintetis — game.js membaca input.botAxis.
  input.botAxisX = moveX;
  input.botFiring = true;
  // Jaga jarak dari tepi.
  if (player.x < CONFIG.playerMinX + 2) input.botAxisX = 1;
  if (player.x > CONFIG.playerMaxX - 2) input.botAxisX = -1;
}
