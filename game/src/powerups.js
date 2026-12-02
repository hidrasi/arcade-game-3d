// Power-up: jatuh dari musuh, diambil pemain. S = sebar, R = cepat, P = perisai, B = bom.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { circlesHit } from './collide.js';
import { range } from './random.js';

export const POWERUP_TYPES = {
  S: { label: 'SEBAR', color: 0x37e6ff },
  R: { label: 'CEPAT', color: 0xffc93c },
  P: { label: 'PERISAI', color: 0x9d6bff },
  B: { label: 'BOM', color: 0xff5fa2 },
};

export function createPowerups(scene) {
  return { scene, list: [] };
}

export function spawnPowerup(state, x, z, rng) {
  const keys = Object.keys(POWERUP_TYPES);
  const type = keys[Math.floor(rng() * keys.length)];
  const info = POWERUP_TYPES[type];
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.8),
    new THREE.MeshStandardMaterial({ color: info.color, emissive: info.color, emissiveIntensity: 1.4, metalness: 0.4, roughness: 0.2 }),
  );
  group.add(core);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.2, 0.08, 8, 24),
    new THREE.MeshBasicMaterial({ color: info.color }),
  );
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  group.position.set(x, 0, z);
  state.scene.add(group);
  state.list.push({ type, mesh: group, x, z, spin: range(rng, 1, 3) });
}

export function updatePowerups(state, player, dt, time, onPickup) {
  for (let i = state.list.length - 1; i >= 0; i--) {
    const p = state.list[i];
    p.z += 5 * dt; // Jatuh pelan ke arah pemain.
    p.mesh.position.set(p.x, Math.sin(time * 3 + p.z) * 0.3, p.z);
    p.mesh.rotation.y += p.spin * dt;
    if (circlesHit({ x: p.x, z: p.z, r: 1.2 }, { x: player.x, z: player.z, r: CONFIG.playerRadius + 0.6 })) {
      state.scene.remove(p.mesh);
      state.list.splice(i, 1);
      onPickup(p.type);
      continue;
    }
    if (p.z > CONFIG.playerZ + 8) {
      state.scene.remove(p.mesh);
      state.list.splice(i, 1);
    }
  }
}

export function clearPowerups(state) {
  for (const p of state.list) state.scene.remove(p.mesh);
  state.list.length = 0;
}
