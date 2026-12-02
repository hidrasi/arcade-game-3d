// Latar dan efek visual: bintang, nebula prosedural, lantai grid neon, partikel ledakan.
import * as THREE from 'three';
import { makeRng, range } from './random.js';

function canvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Tekstur nebula lembut (radial gradient) untuk sprite latar.
function nebulaTexture(hue) {
  return canvasTexture(256, (g, s) => {
    const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    grad.addColorStop(0, `hsla(${hue}, 90%, 65%, 0.55)`);
    grad.addColorStop(0.5, `hsla(${hue + 40}, 80%, 45%, 0.18)`);
    grad.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
}

// Peta langit prosedural untuk environment map (PMREM).
export function makeSkyTexture() {
  return canvasTexture(512, (g, s) => {
    const grad = g.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, '#050516');
    grad.addColorStop(0.45, '#0a1030');
    grad.addColorStop(0.7, '#3a1040');
    grad.addColorStop(1, '#12041f');
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
    // Bintang-bintang kecil di langit.
    const rng = makeRng(42);
    for (let i = 0; i < 220; i++) {
      g.fillStyle = `rgba(255,255,255,${0.3 + rng() * 0.7})`;
      const r = rng() * 1.6 + 0.3;
      g.beginPath();
      g.arc(rng() * s, rng() * s, r, 0, Math.PI * 2);
      g.fill();
    }
  });
}

export function createBackground(scene, rng) {
  const group = new THREE.Group();
  // Bintang jauh — 900 titik di kubah langit.
  const starGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(900 * 3);
  for (let i = 0; i < 900; i++) {
    const a = rng() * Math.PI * 2;
    const r = range(rng, 90, 160);
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = range(rng, -10, 70);
    positions[i * 3 + 2] = Math.sin(a) * r - 40;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, sizeAttenuation: false, fog: false }));
  group.add(stars);
  // Nebula besar di kejauhan.
  const nebulas = [];
  [[280, 30, -120, 150], [300, 60, -140, 120], [200, 40, -90, 90]].forEach(([hue, x, y, z], i) => {
    const mat = new THREE.SpriteMaterial({ map: nebulaTexture(hue), transparent: true, opacity: 0.5, fog: false, depthWrite: false });
    const spr = new THREE.Sprite(mat);
    spr.position.set(x, y, z);
    spr.scale.setScalar(90 + i * 20);
    group.add(spr);
    nebulas.push(spr);
  });
  // Lantai grid neon — memberi kedalaman dan menerima bayangan kapal.
  const grid = new THREE.GridHelper(140, 70, 0x37e6ff, 0x14324a);
  grid.position.set(0, -3.2, -10);
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  group.add(grid);
  scene.add(group);
  return { group, nebulas, grid };
}

// Partikel ledakan: satu Points dengan pool, dipakai ulang.
export class Particles {
  constructor(scene, max = 600) {
    this.max = max;
    this.positions = new Float32Array(max * 3);
    this.velocities = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.mat = new THREE.PointsMaterial({ color: 0xffc93c, size: 0.5, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    this.points = new THREE.Points(this.geo, this.mat);
    this.points.frustumCulled = false;
    this.cursor = 0;
    scene.add(this.points);
  }

  burst(x, y, z, color, count, speed) {
    this.mat.color.setHex(color);
    for (let i = 0; i < count; i++) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;
      this.positions[idx * 3] = x;
      this.positions[idx * 3 + 1] = y;
      this.positions[idx * 3 + 2] = z;
      const a = Math.random() * Math.PI * 2;
      const b = Math.random() * Math.PI - Math.PI / 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.velocities[idx * 3] = Math.cos(a) * Math.cos(b) * s;
      this.velocities[idx * 3 + 1] = Math.sin(b) * s;
      this.velocities[idx * 3 + 2] = Math.sin(a) * Math.cos(b) * s;
      this.life[idx] = 0.7 + Math.random() * 0.5;
    }
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
      if (this.life[i] <= 0) this.positions[i * 3 + 1] = -999;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}
