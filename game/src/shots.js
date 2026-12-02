// Preset screenshot (?shot=...): susun keadaan deterministik, lalu render satu frame.
// Dipakai cdp.mjs — bukan bagian permainan normal.
import { spawnEnemy } from './enemies.js';

// Pastikan ada cukup musuh di layar untuk foto: tambah musuh di tengah arena
// bila gelombang hampir bersih saat jepretan.
function topUpEnemies(game) {
  if (game.enemies.list.length >= 5) return;
  const need = 5 - game.enemies.list.length;
  const types = ['drone', 'drone', 'penembak', 'penyelam', 'drone'];
  for (let i = 0; i < need; i++) {
    const e = spawnEnemy(game.enemies, types[i % types.length], game.wave, game.rng);
    e.x = game.player.x + (i - 2) * 4;
    e.z = -6 - i * 4;
  }
}

export async function applyShot(game, name) {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  if (name === 'start') {
    // Layar judul di atas adegan hidup.
    return { note: 'title screen' };
  }
  if (name === 'play') {
    game.startGame();
    game.fastForward(20); // Tengah gelombang 2: spawn masih berjalan, layar ramai.
    topUpEnemies(game);
    await wait(50);
    return { note: 'mid-action wave 2', state: game.state() };
  }
  if (name === 'wave') {
    game.startGame();
    game.fastForward(85);
    topUpEnemies(game);
    await wait(50);
    return { note: 'dense later wave', state: game.state() };
  }
  if (name === 'end') {
    game.startGame();
    game.fastForward(30);
    // Paksa akhir yang dramatis: matikan bot, kirim penyelam ke arah pemain.
    game.botActive = false;
    game.player.lives = 1;
    game.player.power.shield = 0; // tanpa ini satu hit pertama diserap perisai, bukan nyawa
    game.player.invulnerableUntil = 0;
    for (let i = 0; i < 5; i++) {
      const e = spawnEnemy(game.enemies, 'penyelam', game.wave, game.rng);
      e.x = game.player.x + (i - 2) * 1.5;
      e.z = game.player.z - 12 - i;
      e.diving = true;
    }
    const t0 = Date.now();
    while (game.screen === 'playing' && Date.now() - t0 < 15000) {
      game.update(1 / 30);
      await wait(0);
    }
    return { note: 'game over screen', state: game.state() };
  }
  return { note: 'unknown shot' };
}
