// Boot: renderer, kamera, cahaya, env map, post-processing (bloom + DOF),
// loop utama. Mengekspos window.__game untuk tes headless.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CONFIG } from './config.js';
import { createInput } from './input.js';
import { createGame } from './game.js';
import { createHud } from './hud.js';
import { createBackground, makeSkyTexture } from './effects.js';
import { applyShot } from './shots.js';
import { makeRng } from './random.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const botMode = params.get('bot') === '1';

const canvas = document.getElementById('game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.3;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050516);
scene.fog = new THREE.FogExp2(0x0a1030, 0.005);

const camera = new THREE.PerspectiveCamera(CONFIG.cameraFov, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(0, 16, 42);
camera.lookAt(0, 0, -6);

// Environment map prosedural (langit senja antariksa) — pantulan di semua material.
{
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(60, 32, 16),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide }),
  );
  envScene.add(sky);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();
}

// Cahaya: matahari neon + isi dingin + titik di kapal pemain.
const sun = new THREE.DirectionalLight(0xffd9ec, 3.0);
sun.position.set(-18, 30, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -32;
sun.shadow.camera.right = 32;
sun.shadow.camera.top = 32;
sun.shadow.camera.bottom = -32;
sun.shadow.camera.far = 90;
sun.shadow.bias = -0.0002;
sun.shadow.normalBias = 0.03;
scene.add(sun);
scene.add(new THREE.HemisphereLight(0x8a7cff, 0x0a0a20, 1.1));
const playerLight = new THREE.PointLight(0x37e6ff, 30, 26, 1.6);
playerLight.position.set(0, 4, CONFIG.playerZ);
scene.add(playerLight);

const rng = makeRng(seed);
createBackground(scene, rng);

const input = createInput(canvas);
const hud = createHud();
const game = createGame({ scene, input, hud, seed });
if (botMode) game.botActive = true;

// Post-processing: render -> DOF (fokus mengikuti kapal) -> bloom -> output.
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bokehPass = new BokehPass(scene, camera, { focus: 20, aperture: 0.0004, maxblur: 0.006 });
composer.addPass(bokehPass);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.55, 0.45, 0.85);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// Klik pada layar judul / game over = mulai.
canvas.addEventListener('click', () => {
  if (game.screen === 'title') game.startGame();
  else if (game.screen === 'gameover') game.startGame();
});

const clock = new THREE.Clock();
let shotDone = null;
if (shotName) {
  shotDone = applyShot(game, shotName).then((r) => {
    if (game.screen === 'playing') game.botActive = true; // adegan tetap hidup
    window.__shot = r;
    return r;
  });
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  game.update(dt);
  // Fokus DOF mengikuti jarak kamera-kapal.
  bokehPass.uniforms.focus.value = camera.position.distanceTo(game.player.mesh.position);
  playerLight.position.set(game.player.x, 4, game.player.z);
  // Kamera bergoyang halus mengikuti kapal.
  camera.position.x += (game.player.x * 0.35 - camera.position.x) * 0.05;
  camera.lookAt(game.player.x * 0.3, 0, -6);
  composer.render();
}
animate();

window.__game = game;
window.__ready = true;
window.__shotDone = shotDone;
