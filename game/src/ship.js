// Kapal pemain "WAKTU" — mesh dari kode, gerak, tembak, dan nyawa.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { clamp } from './collide.js';

export function buildShipMesh() {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xff5fa2, metalness: 0.7, roughness: 0.25, emissive: 0x881133, emissiveIntensity: 0.4 });
  const wingMat = new THREE.MeshStandardMaterial({ color: 0x37e6ff, metalness: 0.8, roughness: 0.2, emissive: 0x0a4a66, emissiveIntensity: 0.6 });
  // Badan: kerucut pipih menghadap -Z (ke arah musuh).
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.4, 4), hullMat);
  body.rotation.x = -Math.PI / 2;
  body.rotation.y = Math.PI / 4;
  body.scale.set(1, 1, 0.5);
  body.castShadow = true;
  group.add(body);
  // Sayap.
  const wingGeo = new THREE.BoxGeometry(3.4, 0.12, 1.4);
  const wing = new THREE.Mesh(wingGeo, wingMat);
  wing.position.set(0, -0.1, 0.7);
  wing.castShadow = true;
  group.add(wing);
  // Kokpit bercahaya.
  const cockpit = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 8),
    new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x66e0ff, emissiveIntensity: 2.2 }),
  );
  cockpit.position.set(0, 0.25, -0.3);
  cockpit.scale.set(1, 0.6, 1.6);
  group.add(cockpit);
  // Api mesin.
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.6, 8),
    new THREE.MeshBasicMaterial({ color: 0xffc93c, transparent: true, opacity: 0.9 }),
  );
  flame.rotation.x = Math.PI / 2;
  flame.position.set(0, 0, 1.9);
  group.add(flame);
  group.userData.flame = flame;
  return group;
}

export function createPlayer(scene) {
  const mesh = buildShipMesh();
  mesh.position.set(0, 0, CONFIG.playerZ);
  scene.add(mesh);
  return {
    mesh,
    x: 0,
    z: CONFIG.playerZ,
    lives: CONFIG.playerLives,
    invulnerableUntil: 0,
    fireCooldown: 0,
    // Power-up aktif: { spread: t, rapid: t, shield: t } (sisa detik).
    power: { spread: 0, rapid: 0, shield: 0 },
    alive: true,
  };
}

// Gerak: keyboard (WASD/panah) atau mouse (kapal mengikuti X mouse).
export function updatePlayer(player, input, dt, time) {
  const speed = CONFIG.playerSpeed;
  let dx = input.axisX();
  let dz = -input.axisZ(); // W = maju (-Z), S = mundur (+Z)
  if (dx === 0 && dz === 0 && input.mouseActive) {
    const targetX = (input.mouseX - 0.5) * CONFIG.arenaWidth;
    const targetZ = CONFIG.playerZ + (input.mouseY - 0.5) * 10;
    const diffX = targetX - player.x;
    const diffZ = targetZ - player.z;
    if (Math.abs(diffX) > 0.4) dx = clamp(diffX / 6, -1, 1);
    if (Math.abs(diffZ) > 0.4) dz = clamp(diffZ / 4, -1, 1);
  }
  player.x = clamp(player.x + dx * speed * dt, CONFIG.playerMinX, CONFIG.playerMaxX);
  player.z = clamp(player.z + dz * speed * 0.6 * dt, CONFIG.playerMinZ, CONFIG.playerMaxZ);
  player.mesh.position.set(player.x, 0, player.z);
  // Miring saat belok, api mesin berdenyut.
  player.mesh.rotation.z = -dx * 0.35;
  player.mesh.rotation.x = dz * 0.12;
  const flame = player.mesh.userData.flame;
  flame.scale.set(1, 1, 0.8 + Math.sin(time * 22) * 0.25);
  // Kedip saat tak terkalahkan.
  player.mesh.visible = time < player.invulnerableUntil ? Math.sin(time * 30) > -0.4 : true;
  // Power-up berkurang.
  for (const k of Object.keys(player.power)) {
    if (player.power[k] > 0) player.power[k] = Math.max(0, player.power[k] - dt);
  }
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
}

export function playerCanFire(player) {
  return player.fireCooldown <= 0;
}

export function playerFireInterval(player) {
  return player.power.rapid > 0 ? CONFIG.playerFireInterval * 0.55 : CONFIG.playerFireInterval;
}
