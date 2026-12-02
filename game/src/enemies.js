// Musuh "Paradoks": drone, penembak, penyelam — mesh dari kode, pola gerak, tembakan.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { ENEMY_TYPES, waveSpeed, eraColor } from './waves.js';
import { range } from './random.js';

function buildDroneMesh(color) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.6, roughness: 0.3, emissive: color, emissiveIntensity: 0.5 });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), mat);
  core.castShadow = true;
  group.add(core);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.12, 8, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 1.2 }));
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  group.userData.spin = ring;
  return group;
}

function buildShooterMesh(color) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.7, roughness: 0.25, emissive: color, emissiveIntensity: 0.5 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.2, 2.2), mat);
  body.castShadow = true;
  group.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2233 }));
  eye.position.set(0, 0, 1.2);
  group.add(eye);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.2, 8), mat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, -0.2, 1.4);
  group.add(barrel);
  return group;
}

function buildDiverMesh(color) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.2, emissive: color, emissiveIntensity: 0.7 });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.8, 3, 4), mat);
  body.rotation.x = Math.PI / 2;
  body.rotation.y = Math.PI / 4;
  body.castShadow = true;
  group.add(body);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.9), mat);
  fin.position.set(0, 0, 0.6);
  group.add(fin);
  return group;
}

const BUILDERS = { drone: buildDroneMesh, penembak: buildShooterMesh, penyelam: buildDiverMesh };

export function createEnemies(scene) {
  return {
    list: [],
    scene,
  };
}

// Munculkan satu musuh tipe tertentu di posisi acak atas arena.
export function spawnEnemy(state, type, wave, rng) {
  const color = eraColor(wave);
  const mesh = BUILDERS[type](color);
  mesh.scale.setScalar(1.25); // Musuh terbaca jelas di screenshot.
  const x = range(rng, CONFIG.playerMinX, CONFIG.playerMaxX);
  const z = range(rng, -CONFIG.arenaDepth / 2, -10);
  mesh.position.set(x, 0, z);
  state.scene.add(mesh);
  const base = ENEMY_TYPES[type];
  const enemy = {
    type,
    mesh,
    x,
    z,
    hp: base.hp,
    speed: waveSpeed(wave, base.speed),
    shootTimer: range(rng, 1, base.shootInterval || 3),
    diveTimer: 0,
    diving: false,
    phase: rng() * Math.PI * 2,
    drift: range(rng, -2, 2),
    flash: 0,
  };
  state.list.push(enemy);
  return enemy;
}

// Gerak musuh: drone bergoyang turun, penembak melayang sambil menembak,
// penyelam menunggu lalu menukik ke arah pemain.
export function updateEnemies(state, player, dt, time, onEnemyShoot) {
  const toRemove = [];
  for (const e of state.list) {
    e.flash = Math.max(0, e.flash - dt);
    if (e.type === 'drone') {
      e.z += e.speed * dt;
      e.x += Math.sin(time * 1.5 + e.phase) * e.drift * dt;
      e.mesh.rotation.y += dt * 1.5;
      if (e.mesh.userData.spin) e.mesh.userData.spin.rotation.z += dt * 3;
    } else if (e.type === 'penembak') {
      e.z += e.speed * 0.4 * dt;
      e.x += Math.sin(time * 0.9 + e.phase) * 2.2 * dt;
      e.shootTimer -= dt;
      if (e.shootTimer <= 0 && e.z < player.z - 6) {
        e.shootTimer = ENEMY_TYPES.penembak.shootInterval;
        onEnemyShoot(e);
      }
    } else if (e.type === 'penyelam') {
      if (!e.diving) {
        e.z += e.speed * 0.5 * dt;
        e.diveTimer += dt;
        if (e.diveTimer > 2.2) e.diving = true;
      } else {
        // Menukik: cepat ke arah posisi pemain.
        const dx = player.x - e.x;
        const dz = player.z - e.z;
        const len = Math.hypot(dx, dz) || 1;
        e.x += (dx / len) * e.speed * 2.4 * dt;
        e.z += (dz / len) * e.speed * 2.4 * dt;
        e.mesh.rotation.x = Math.PI / 2;
      }
    }
    e.mesh.position.set(e.x, 0, e.z);
    // Lewat garis pemain = lolos (tidak merusak, hanya hilang).
    if (e.z > CONFIG.playerZ + 8) toRemove.push(e);
  }
  for (const e of toRemove) removeEnemy(state, e);
}

export function removeEnemy(state, enemy) {
  state.scene.remove(enemy.mesh);
  const i = state.list.indexOf(enemy);
  if (i >= 0) state.list.splice(i, 1);
}

export function clearEnemies(state) {
  for (const e of [...state.list]) removeEnemy(state, e);
}
