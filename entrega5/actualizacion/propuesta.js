const viewer = document.querySelector('#arcade');
const canvas = document.querySelector('#pantalla');
const context = canvas.getContext('2d', { alpha: false });
const stateLabel = document.querySelector('#screen-state');
const modelStatus = document.querySelector('#model-status');
const buttons = [...document.querySelectorAll('button[data-scene]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const names = { inicio: 'Camioneta', scooby: 'Scooby', shaggy: 'Shaggy', vilma: 'Vilma', daphne: 'Daphne', fred: 'Fred' };
let scenes = new Map();
let selected = 'inicio';
let animationId = 0;
let screenTexture;
let modelCanvas;
let modelContext;

function syncModelScreen() {
  if (!screenTexture) return;
  modelContext.imageSmoothingEnabled = false;
  modelContext.drawImage(canvas, 0, 0);
  screenTexture.source.update();
}

function drawFrame(scene, frame, playing) {
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#0b132b';
  context.fillRect(0, 0, 320, 240);
  context.strokeStyle = '#5bc0be';
  context.lineWidth = 2;
  context.strokeRect(2, 2, 316, 236);
  const x = (frame % scene.columns) * scene.width;
  const y = Math.floor(frame / scene.columns) * scene.height;
  const displayWidth = scene.width * 3;
  const displayHeight = scene.height * 3;
  context.drawImage(scene.image, x, y, scene.width, scene.height, (320 - displayWidth) / 2, 9, displayWidth, displayHeight);
  context.fillStyle = '#9cf2d8';
  context.font = 'bold 17px monospace';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(scene.id === 'inicio' ? 'ELIGE PERSONAJE' : names[scene.id].toUpperCase(), 160, 220);
  canvas.dataset.scene = scene.id;
  canvas.dataset.frame = String(frame + 1);
  canvas.dataset.playing = String(playing);
  canvas.setAttribute('aria-label', `Pantalla: ${names[scene.id]}. ${playing ? 'Animación en curso' : 'Imagen final fija'}.`);
  syncModelScreen();
}

function selectScene(id) {
  const scene = scenes.get(id);
  if (!scene) return;
  cancelAnimationFrame(animationId);
  selected = id;
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.scene === id)));
  stateLabel.textContent = `${names[id]} · ${reducedMotion.matches ? 'imagen fija' : 'animando…'}`;
  if (reducedMotion.matches) {
    drawFrame(scene, scene.frames - 1, false);
    return;
  }
  const start = performance.now();
  let lastFrame = -1;
  const tick = now => {
    const frame = Math.min(scene.frames - 1, Math.floor((now - start) / scene.frameMs));
    const playing = now - start < scene.frames * scene.frameMs;
    if (frame !== lastFrame || !playing) {
      drawFrame(scene, frame, playing);
      lastFrame = frame;
    }
    if (playing) animationId = requestAnimationFrame(tick);
    else stateLabel.textContent = `${names[id]} · imagen fija`;
  };
  animationId = requestAnimationFrame(tick);
}

async function loadAnimations() {
  const response = await fetch('./assets/animaciones.json');
  if (!response.ok) throw new Error('No se pudo cargar la lista de animaciones');
  const manifest = await response.json();
  await Promise.all(manifest.map(async item => {
    const image = new Image();
    image.src = item.src;
    await image.decode();
    scenes.set(item.id, { ...item, image });
  }));
  buttons.forEach(button => {
    button.disabled = false;
    button.addEventListener('click', () => selectScene(button.dataset.scene));
  });
  selectScene(selected);
}

async function attachScreen() {
  try {
    const material = viewer.model.materials.find(item => item.name === 'Pantalla_TFT_dinamica');
    if (!material) throw new Error('No se encontró el material de la pantalla');
    screenTexture = viewer.createCanvasTexture();
    modelCanvas = screenTexture.source.element;
    modelCanvas.width = 320;
    modelCanvas.height = 240;
    modelContext = modelCanvas.getContext('2d', { alpha: false });
    screenTexture.sampler.setMinFilter(9728);
    screenTexture.sampler.setMagFilter(9728);
    material.pbrMetallicRoughness.baseColorTexture.setTexture(screenTexture);
    material.pbrMetallicRoughness.setBaseColorFactor([1, 1, 1, 1]);
    syncModelScreen();
    viewer.dataset.screenReady = 'true';
    modelStatus.textContent = 'Modelo listo';
    setTimeout(() => { modelStatus.hidden = true; }, 1600);
  } catch (error) {
    viewer.dataset.screenReady = 'false';
    modelStatus.textContent = 'La ampliación muestra la animación';
    console.error(error);
  }
}

viewer.addEventListener('load', attachScreen);
viewer.addEventListener('error', () => {
  modelStatus.hidden = false;
  modelStatus.textContent = 'No se pudo cargar el 3D. Puedes ver las imágenes y la ampliación.';
});
document.querySelectorAll('[data-orbit]').forEach(button => button.addEventListener('click', () => {
  viewer.cameraOrbit = button.dataset.orbit;
  viewer.jumpCameraToGoal();
}));
reducedMotion.addEventListener('change', () => selectScene(selected));
loadAnimations().catch(error => {
  stateLabel.textContent = 'No se pudieron cargar las animaciones. Recarga para intentarlo de nuevo.';
  console.error(error);
});
