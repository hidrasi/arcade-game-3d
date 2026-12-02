// HUD DOM — skor di atas tengah, nyawa di pojok kiri, gelombang di pojok kanan.
export function createHud() {
  const els = {
    score: document.getElementById('score'),
    lives: document.getElementById('lives'),
    wave: document.getElementById('wave'),
    combo: document.getElementById('combo'),
    power: document.getElementById('power'),
    banner: document.getElementById('banner'),
    title: document.getElementById('title-screen'),
    gameover: document.getElementById('gameover-screen'),
    finalScore: document.getElementById('final-score'),
    finalWave: document.getElementById('final-wave'),
    bestScore: document.getElementById('best-score'),
    titleBest: document.getElementById('title-best'),
    pause: document.getElementById('pause-screen'),
  };
  return els;
}

export function renderHud(els, s) {
  els.score.textContent = s.score.toLocaleString('en-US');
  // Nyawa sebagai ikon kapal; perisai aktif ditandai.
  const ships = '🚀'.repeat(Math.max(0, s.lives));
  const shield = s.shield > 0 ? ' 🛡️' : '';
  els.lives.textContent = `NYAWA ${ships}${shield}`;
  els.wave.textContent = `GELOMBANG ${s.wave} · ${s.era}`;
  if (s.combo >= 3) {
    els.combo.textContent = `KOMBO x${s.comboMult} · ${s.combo} kill`;
    els.combo.style.opacity = '1';
  } else {
    els.combo.style.opacity = '0';
  }
  const active = [];
  if (s.spread > 0) active.push(`SEBAR ${Math.ceil(s.spread)}s`);
  if (s.rapid > 0) active.push(`CEPAT ${Math.ceil(s.rapid)}s`);
  els.power.textContent = active.join('  ·  ');
}

export function showBanner(els, text, ms = 1800) {
  els.banner.textContent = text;
  els.banner.style.opacity = '1';
  clearTimeout(showBanner._t);
  showBanner._t = setTimeout(() => { els.banner.style.opacity = '0'; }, ms);
}

export function showTitle(els, best) {
  els.title.style.display = 'flex';
  els.gameover.style.display = 'none';
  els.pause.style.display = 'none';
  els.titleBest.textContent = best > 0 ? `SKOR TERBAIK: ${best.toLocaleString('en-US')}` : '';
}

export function showGameOver(els, score, wave, best) {
  els.title.style.display = 'none';
  els.gameover.style.display = 'flex';
  els.pause.style.display = 'none';
  els.finalScore.textContent = score.toLocaleString('en-US');
  els.finalWave.textContent = `GELOMBANG ${wave}`;
  els.bestScore.textContent = `SKOR TERBAIK: ${best.toLocaleString('en-US')}`;
}

export function showPause(els, paused) {
  els.pause.style.display = paused ? 'flex' : 'none';
}

export function hideScreens(els) {
  els.title.style.display = 'none';
  els.gameover.style.display = 'none';
  els.pause.style.display = 'none';
}
