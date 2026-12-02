// Tabrakan lingkaran 2D di bidang XZ — murni, tanpa Three.js.

// Dua lingkaran (x, z, radius) bersentuhan?
export function circlesHit(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const r = a.r + b.r;
  return dx * dx + dz * dz <= r * r;
}

// Jarak kuadrat — dipakai untuk near-miss dan target terdekat bot.
export function distSq(a, b) {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  return dx * dx + dz * dz;
}

// Clamp nilai ke [min, max].
export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
