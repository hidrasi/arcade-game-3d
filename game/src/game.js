// Mesin permainan: state (title/playing/paused/gameover), gelombang, skor,
// tabrakan, power-up, bom. Update(dt) murni logika — bisa di-fast-forward tanpa render.
import * as THREE from 'three';
import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { eraName, waveComposition, spawnInterval, ENEMY_TYPES } from './waves.js';
import { newScoreState, addKill, tickCombo, comboMultiplier, nearMissScore, waveClearScore } from './scoring.js';
import { circlesHit } from './collide.js';
import { createPlayer, updatePlayer, playerCanFire, playerFireInterval } from './ship.js';
import { createEnemies, spawnEnemy, updateEnemies, removeEnemy, clearEnemies } from './enemies.js';
import { createBullets, firePlayerBullet, fireEnemyBullet, updateBullets, playerBulletHits, enemyBulletHits, clearBullets } from './bullets.js';
import { createPowerups, spawnPowerup, updatePowerups, clearPowerups, POWERUP_TYPES } from './powerups.js';
import { Particles } from './effects.js';
import { renderHud, showBanner, showTitle, showGameOver, showPause, hideScreens } from './hud.js';
import { botDecide } from './bot.js';
import { sfx, startMusic, stopMusic, setMuted, isMuted } from './audio.js';

const BEST_KEY = 'arcade-nusantara-best';

export function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY) || 0) || 0; } catch { return 0; }
}

export function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch { /* abaikan */ }
}

export function createGame({ scene, input, hud, seed = 7 }) {
  const rng = makeRng(seed);
  const particles = new Particles(scene);
  const player = createPlayer(scene);
  const enemies = createEnemies(scene);
  const bullets = createBullets(scene);
  const powerups = createPowerups(scene);

  const game = {
    scene,
    input,
    hud,
    rng,
    particles,
    player,
    enemies,
    bullets,
    powerups,
    screen: 'title', // title | playing | paused | gameover
    time: 0,
    wave: 1,
    scoreState: newScoreState(),
    best: loadBest(),
    spawnQueue: [],
    spawnTimer: 0,
    waveBreakTimer: 0,
    botActive: false,
    botSpeed: 1,
    kills: 0,
    shotsFired: 0,
  };

  function startWave(n) {
    game.wave = n;
    const comp = waveComposition(n);
    const queue = [];
    for (let i = 0; i < comp.drone; i++) queue.push('drone');
    for (let i = 0; i < comp.penembak; i++) queue.push('penembak');
    for (let i = 0; i < comp.penyelam; i++) queue.push('penyelam');
    // Acak urutan spawn.
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    game.spawnQueue = queue;
    game.spawnTimer = 0.5;
    showBanner(hud, `GELOMBANG ${n} · ${eraName(n)}`);
    if (n > 1) sfx.waveClear();
  }

  function startGame() {
    clearEnemies(enemies);
    clearBullets(bullets);
    clearPowerups(powerups);
    game.scoreState = newScoreState();
    game.kills = 0;
    game.shotsFired = 0;
    player.lives = CONFIG.playerLives;
    player.alive = true;
    player.x = 0;
    player.z = CONFIG.playerZ;
    player.power = { spread: 0, rapid: 0, shield: 0 };
    player.invulnerableUntil = 0;
    player.mesh.visible = true;
    game.screen = 'playing';
    hideScreens(hud);
    startWave(1);
    startMusic();
  }

  function gameOver() {
    game.screen = 'gameover';
    player.alive = false;
    stopMusic();
    sfx.gameOver();
    if (game.scoreState.score > game.best) {
      game.best = game.scoreState.score;
      saveBest(game.best);
    }
    showGameOver(hud, game.scoreState.score, game.wave, game.best);
  }

  function damagePlayer() {
    if (game.time < player.invulnerableUntil || !player.alive) return;
    if (player.power.shield > 0) {
      player.power.shield = 0;
      player.invulnerableUntil = game.time + 1.5;
      particles.burst(player.x, 0, player.z, 0x9d6bff, 24, 10);
      sfx.hit();
      showBanner(hud, 'PERISAI MENAHAN SERANGAN!', 1200);
      return;
    }
    player.lives -= 1;
    game.scoreState.combo = 0;
    particles.burst(player.x, 0, player.z, 0xff5fa2, 40, 14);
    sfx.explosion();
    if (player.lives <= 0) {
      player.mesh.visible = false;
      gameOver();
    } else {
      player.invulnerableUntil = game.time + CONFIG.invulnerableSeconds;
      showBanner(hud, `KAPAL HANCUR! SISA ${player.lives} NYAWA`, 1500);
    }
  }

  function applyPowerup(type) {
    const dur = CONFIG.powerupDurationSeconds;
    if (type === 'S') { player.power.spread = dur; showBanner(hud, 'POWER-UP: TEMBAKAN SEBAR!'); }
    else if (type === 'R') { player.power.rapid = dur; showBanner(hud, 'POWER-UP: TEMBAK CEPAT!'); }
    else if (type === 'P') { player.power.shield = dur; showBanner(hud, 'POWER-UP: PERISAI AKTIF!'); }
    else if (type === 'B') {
      // Bom: hancurkan semua musuh di layar dengan skor.
      let gained = 0;
      for (const e of [...enemies.list]) {
        gained += addKill(game.scoreState, game.wave, ENEMY_TYPES[e.type].score);
        particles.burst(e.x, 0, e.z, 0xff5fa2, 20, 12);
        removeEnemy(enemies, e);
      }
      game.kills += 1;
      particles.burst(player.x, 0, player.z - 6, 0xffffff, 60, 20);
      sfx.bomb();
      showBanner(hud, `BOM WAKTU! +${gained.toLocaleString('en-US')}`);
    }
    if (type !== 'B') sfx.powerup();
  }

  function killEnemy(e) {
    const gained = addKill(game.scoreState, game.wave, ENEMY_TYPES[e.type].score);
    game.kills += 1;
    particles.burst(e.x, 0, e.z, 0xffc93c, 26, 12);
    sfx.explosion();
    if (rng() < CONFIG.powerupDropChance) spawnPowerup(powerups, e.x, e.z, rng);
    removeEnemy(enemies, e);
    return gained;
  }

  function update(dt) {
    game.time += dt;
    particles.update(dt);
    if (game.screen === 'title') {
      // Latar hidup di balik layar judul: kapal melayang, bintang bergerak.
      player.mesh.position.set(Math.sin(game.time * 0.3) * 3, 0, CONFIG.playerZ);
      player.mesh.rotation.z = Math.sin(game.time * 0.3) * 0.2;
      return;
    }
    if (game.screen !== 'playing') return;

    tickCombo(game.scoreState, dt);
    // Bot mengisi input sintetis.
    let effInput = input;
    if (game.botActive) {
      botDecide(game, input);
      effInput = {
        ...input,
        axisX: () => input.botAxisX ?? 0,
        axisZ: () => 0,
        firing: () => true,
        mouseActive: false,
        mouseDown: false,
      };
    }
    updatePlayer(player, effInput, dt, game.time);

    // Tembak.
    if (player.alive && effInput.firing() && playerCanFire(player)) {
      firePlayerBullet(bullets, player.x, player.z, player.power.spread > 0);
      player.fireCooldown = playerFireInterval(player);
      game.shotsFired += 1;
      sfx.shoot();
    }

    // Spawn gelombang.
    if (game.spawnQueue.length > 0) {
      game.spawnTimer -= dt;
      if (game.spawnTimer <= 0) {
        game.spawnTimer = spawnInterval(game.wave);
        spawnEnemy(enemies, game.spawnQueue.shift(), game.wave, rng);
      }
    }

    updateEnemies(enemies, player, dt, game.time, (e) => {
      fireEnemyBullet(bullets, e, player);
      sfx.enemyShoot();
    });
    updateBullets(bullets, dt);

    // Peluru pemain kena musuh.
    for (const { enemy } of playerBulletHits(bullets, enemies)) killEnemy(enemy);

    // Peluru musuh kena pemain / near-miss.
    if (enemyBulletHits(bullets, player, () => {
      game.scoreState.score += nearMissScore();
      sfx.nearMiss();
    })) damagePlayer();

    // Musuh menabrak pemain.
    for (const e of [...enemies.list]) {
      if (circlesHit({ x: e.x, z: e.z, r: CONFIG.enemyRadius }, { x: player.x, z: player.z, r: CONFIG.playerRadius })) {
        particles.burst(e.x, 0, e.z, 0xff5fa2, 26, 12);
        removeEnemy(enemies, e);
        damagePlayer();
        break;
      }
    }

    // Power-up.
    updatePowerups(powerups, player, dt, game.time, applyPowerup);

    // Gelombang selesai?
    if (game.spawnQueue.length === 0 && enemies.list.length === 0 && game.screen === 'playing') {
      game.waveBreakTimer += dt;
      if (game.waveBreakTimer > 0.1 && game.waveBreakTimer < 0.2) {
        const bonus = waveClearScore(game.wave);
        game.scoreState.score += bonus;
        showBanner(hud, `GELOMBANG ${game.wave} BERSIH! +${bonus.toLocaleString('en-US')}`);
      }
      if (game.waveBreakTimer > 2.2) {
        game.waveBreakTimer = 0;
        startWave(game.wave + 1);
      }
    } else {
      game.waveBreakTimer = 0;
    }

    // HUD.
    renderHud(hud, {
      score: game.scoreState.score,
      lives: player.lives,
      wave: game.wave,
      era: eraName(game.wave),
      combo: game.scoreState.combo,
      comboMult: comboMultiplier(game.scoreState.combo),
      spread: player.power.spread,
      rapid: player.power.rapid,
      shield: player.power.shield,
    });
  }

  // Jalankan logika tanpa render — untuk tes headless (bot main sampai game over).
  function fastForward(seconds, step = 1 / 30) {
    const wasBot = game.botActive;
    game.botActive = true;
    const n = Math.ceil(seconds / step);
    for (let i = 0; i < n && game.screen === 'playing'; i++) update(step);
    game.botActive = wasBot;
    return { screen: game.screen, score: game.scoreState.score, wave: game.wave, lives: player.lives, kills: game.kills };
  }

  // Input sekali tekan.
  input.onPress = (code) => {
    if (code === 'KeyM') { setMuted(!isMuted()); return; }
    if (game.screen === 'title' && (code === 'Enter' || code === 'Space')) { startGame(); return; }
    if (game.screen === 'gameover' && (code === 'KeyR' || code === 'Enter' || code === 'Space')) { startGame(); return; }
    if (code === 'KeyP' && game.screen === 'playing') { game.screen = 'paused'; showPause(hud, true); return; }
    if (code === 'KeyP' && game.screen === 'paused') { game.screen = 'playing'; showPause(hud, false); return; }
  };

  showTitle(hud, game.best);
  renderHud(hud, { score: 0, lives: CONFIG.playerLives, wave: 1, era: eraName(1), combo: 0, comboMult: 1, spread: 0, rapid: 0, shield: 0 });

  // Kembalikan objek game yang sama (bukan salinan) supaya perubahan
  // properti dari luar — mis. botActive — terbaca di update().
  game.startGame = startGame;
  game.gameOver = gameOver;
  game.startWave = startWave;
  game.update = update;
  game.fastForward = fastForward;
  game.damagePlayer = damagePlayer;
  game.state = () => ({
    screen: game.screen,
    score: game.scoreState.score,
    wave: game.wave,
    lives: player.lives,
    kills: game.kills,
    combo: game.scoreState.combo,
    best: game.best,
    enemies: enemies.list.length,
    bullets: bullets.player.length + bullets.enemy.length,
  });
  return game;
}
