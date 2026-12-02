# Arcade Nusantara — Mesin Waktu

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/hidrasi/arcade-game-3d/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/hidrasi/arcade-game-3d/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Game arcade 3D (Three.js) — kendalikan kapal waktu **WAKTU**, hancurkan drone
paradoks gelombang demi gelombang, dari era Majapahit sampai Masa Depan.

- **Skor di atas layar**, nyawa (kapal) di pojok kiri, nomor gelombang + nama era di pojok kanan, game over menampilkan skor akhir.
- Kombo kill sampai x8, bonus near-miss +25, power-up: Sebar / Cepat / Perisai / Bom.
- 3 nyawa, 3 tipe musuh (drone, penembak, penyelam), gelombang makin cepat dan padat.
- Grafis maksimal: shadow map 2048, env map prosedural, bloom + depth of field, fog, ACES.
- Suara sintetis WebAudio, tanpa file eksternal. Offline penuh — tanpa request jaringan.

## Main

- `WASD` / panah — gerak · `Spasi` / klik — tembak · `P` — jeda · `M` — bisu · `R` — ulang
- Jalankan lokal: `node serve.ts`, buka http://localhost:8080

Entry untuk [make.fun — Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000).
