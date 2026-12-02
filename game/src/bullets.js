// Peluru pemain dan musuh — gerak, tabrakan, near-miss.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { circlesHit, distSq } from './collide.js';

function bulletMesh(color, big = false) {
  const geo = new THREE.SphereGeometry(big ? 0.55 : 0.35, 8, 6);
  const mat = new THREE.MeshBasicMaterial({ color });
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(1, 1, 2.2);
  return m;
}

export function createBullets(scene) {
  return { scene, player: [], enemy: [] };
}

export function firePlayerBullet(state, x, z, spread) {
  const mesh = bulletMesh(0x66e0ff);
  mesh.position.set(x, 0, z - 1.5);
  state.scene.add(mesh);
  state.player.push({ mesh, x, z: z - 1.5, vx: 0, vz: -CONFIG.bulletSpeed, r: CONFIG.bulletRadius });
  if (spread) {
    for (const angle of [-0.16, 0.16]) {
      const m2 = bulletMesh(0x66e0ff);
      m2.position.set(x, 0, z - 1.5);
      state.scene.add(m2);
      state.player.push({ mesh: m2, x, z: z - 1.5, vx: Math.sin(angle) * CONFIG.bulletSpeed, vz: -Math.cos(angle) * CONFIG.bulletSpeed, r: CONFIG.bulletRadius });
    }
  }
}

export function fireEnemyBullet(state, from, target) {
  const mesh = bulletMesh(0xff3355, true);
  mesh.position.set(from.x, 0, from.z + 1.5);
  state.scene.add(mesh);
  const dx = target.x - from.x;
  const dz = target.z - from.z;
  const len = Math.hypot(dx, dz) || 1;
  state.enemy.push({
    mesh,
    x: from.x,
    z: from.z + 1.5,
    vx: (dx / len) * CONFIG.enemyBulletSpeed,
    vz: (dz / len) * CONFIG.enemyBulletSpeed,
    r: 0.55,
    passed: false,
  });
}

export function updateBullets(state, dt) {
  for (const list of [state.player, state.enemy]) {
    for (let i = list.length - 1; i >= 0; i--) {
      const b = list[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.mesh.position.set(b.x, 0, b.z);
      if (b.z < -CONFIG.arenaDepth || b.z > CONFIG.playerZ + 12 || Math.abs(b.x) > CONFIG.arenaWidth) {
        state.scene.remove(b.mesh);
        list.splice(i, 1);
      }
    }
  }
}

// Peluru pemain vs musuh — kembalikan daftar { bullet, enemy } yang kena.
export function playerBulletHits(state, enemies) {
  const hits = [];
  for (let i = state.player.length - 1; i >= 0; i--) {
    const b = state.player[i];
    for (const e of enemies.list) {
      if (circlesHit({ x: b.x, z: b.z, r: b.r }, { x: e.x, z: e.z, r: CONFIG.enemyRadius })) {
        hits.push({ bullet: b, enemy: e });
        state.scene.remove(b.mesh);
        state.player.splice(i, 1);
        break;
      }
    }
  }
  return hits;
}

// Peluru musuh vs pemain — kembalikan true bila ada yang kena.
// Near-miss: peluru yang baru lewat dekat pemain (sekali per peluru).
export function enemyBulletHits(state, player, onNearMiss) {
  for (let i = state.enemy.length - 1; i >= 0; i--) {
    const b = state.enemy[i];
    if (circlesHit({ x: b.x, z: b.z, r: b.r }, { x: player.x, z: player.z, r: CONFIG.playerRadius })) {
      state.scene.remove(b.mesh);
      state.enemy.splice(i, 1);
      return true;
    }
    if (!b.passed && b.z > player.z + 1) {
      b.passed = true;
      const d2 = distSq({ x: b.x, z: b.z }, { x: player.x, z: player.z });
      if (d2 < CONFIG.nearMissDistance * CONFIG.nearMissDistance) onNearMiss?.();
    }
  }
  return false;
}

export function clearBullets(state) {
  for (const list of [state.player, state.enemy]) {
    for (const b of list) state.scene.remove(b.mesh);
    list.length = 0;
  }
}
