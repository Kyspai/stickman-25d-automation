import * as THREE from 'three';
import { StickmanCanvasRenderer } from '../characters/canvas-renderer.js';
import { getCharacterSpec } from '../characters/roster.js';
import { buildSetEnvironment, buildProp3D, updateAnimatedItems } from './toon-world.js';
import { updateCameraForShot } from './camera-rig.js';

const params = new URLSearchParams(window.location.search);
const projectPath = params.get('project') || 'projects/demo-ancient-jar';
const width = Number(params.get('w') || 1080);
const height = Number(params.get('h') || 1920);

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(width, height, false);
renderer.setPixelRatio(1);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);

// Rich 3-point toon lighting (affects 3D sets & props; 2D character faces stay pure #FFFFFF)
const hemiLight = new THREE.HemisphereLight(0xfff7ed, 0x334155, 0.85);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
dirLight.position.set(7, 14, 9);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 40;
dirLight.shadow.camera.left = -12;
dirLight.shadow.camera.right = 12;
dirLight.shadow.camera.top = 12;
dirLight.shadow.camera.bottom = -12;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
rimLight.position.set(-8, 6, -10);
scene.add(rimLight);

let storyboard = null;
let words = [];
let envState = null;
let propItems = [];
let characterNodes = new Map();
let activeSetTheme = null;

function createCharacterBillboard(charId) {
  const spec = getCharacterSpec(charId);
  const charRenderer = new StickmanCanvasRenderer(512, 682);
  const texture = new THREE.CanvasTexture(charRenderer.canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  // MeshBasicMaterial keeps faces crisp pure #FFFFFF unaffected by 3D scene lighting (Rule #7)
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
  });
  const planeHeight = 3.35 * spec.scale;
  const planeWidth = planeHeight * (512 / 682);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(planeWidth, planeHeight), mat);
  mesh.position.y = planeHeight / 2;
  mesh.renderOrder = 5;
  scene.add(mesh);

  return { mesh, charRenderer, texture, spec, planeHeight };
}

function rebuildSetIfNeeded(theme) {
  if (activeSetTheme === theme) return;
  if (envState?.envGroup) {
    scene.remove(envState.envGroup);
  }
  envState = buildSetEnvironment(scene, theme);
  activeSetTheme = theme;
}

function clearProps() {
  for (const p of propItems) {
    scene.remove(p.obj);
  }
  propItems = [];
}

let currentShotIndex = -1;

function loadShotObjects(shot, shotIdx) {
  if (shotIdx === currentShotIndex) return;
  currentShotIndex = shotIdx;
  rebuildSetIfNeeded(shot.set || 'museum');
  clearProps();

  for (const propSpec of shot.props || []) {
    const built = buildProp3D(propSpec);
    scene.add(built.obj);
    propItems.push(built);
  }
}

function getMouthOpenAtTime(timeSec) {
  // Smooth single-arc syllable envelope (zero chattering/flickering)
  for (const w of words) {
    if (timeSec >= w.start && timeSec <= w.end) {
      const dur = Math.max(0.08, w.end - w.start);
      const local = (timeSec - w.start) / dur;
      const cycles = dur > 0.32 ? 2 : 1;
      const env = Math.sin(local * Math.PI);
      const wave = 0.5 - 0.5 * Math.cos(local * Math.PI * 2 * cycles);
      return env * (0.28 + wave * 0.65);
    }
  }
  return 0;
}

function smoothStep(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function springPop(elapsedSec, dur = 0.22) {
  if (elapsedSec >= dur) return 1.0;
  const t = Math.max(0, elapsedSec / dur);
  // Subtle cartoon overshoot pop-in
  return 0.88 + 0.12 * (1 + Math.sin(t * Math.PI * 0.85) * 0.35 * (1 - t)) * smoothStep(t);
}

function pickExpression(charCfg, timeSec) {
  if (Array.isArray(charCfg.expressions) && charCfg.expressions.length > 0) {
    // Natural ~0.75s expression holds (no rapid strobing)
    const idx = Math.floor(timeSec / 0.75) % charCfg.expressions.length;
    return charCfg.expressions[idx];
  }
  return charCfg.expression || 'neutral';
}

function renderAtTime(timeSec) {
  if (!storyboard || !storyboard.shots.length) return;

  let shotIdx = storyboard.shots.findIndex((s) => timeSec >= s.start && timeSec < s.end);
  if (shotIdx === -1) {
    shotIdx = storyboard.shots.length - 1;
  }
  const shot = storyboard.shots[shotIdx];
  loadShotObjects(shot, shotIdx);

  const shotDur = Math.max(0.01, shot.end - shot.start);
  const localProgress = (timeSec - shot.start) / shotDur;
  updateCameraForShot(camera, shot, localProgress, timeSec);

  if (envState?.animatedItems) {
    updateAnimatedItems(envState.animatedItems, timeSec);
  }
  updateAnimatedItems(propItems, timeSec);

  for (const node of characterNodes.values()) {
    node.mesh.visible = false;
  }

  const speakingMouth = getMouthOpenAtTime(timeSec);

  for (const charCfg of shot.characters || []) {
    const key = charCfg.name || charCfg.archetype;
    if (!characterNodes.has(key)) {
      characterNodes.set(key, createCharacterBillboard(charCfg.archetype || 'narrator'));
    }
    const node = characterNodes.get(key);
    node.mesh.visible = true;

    const easeP = 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, localProgress)));
    const fromPos = charCfg.from || charCfg.position || [0, 0, 0];
    const toPos = charCfg.to || fromPos;
    const x = fromPos[0] + (toPos[0] - fromPos[0]) * easeP;
    const y = fromPos[1] + (toPos[1] - fromPos[1]) * easeP;
    const z = fromPos[2] + (toPos[2] - fromPos[2]) * easeP;

    node.mesh.position.set(x, node.planeHeight / 2 + y, z);
    node.mesh.lookAt(camera.position.x, node.mesh.position.y, camera.position.z);

    // Natural eye saccade: hold gaze, then smooth glide
    const saccadePeriod = 1.4;
    const sIdx = Math.floor(timeSec / saccadePeriod);
    const sFrac = (timeSec % saccadePeriod) / saccadePeriod;
    const sBlend = smoothStep(Math.min(1, sFrac * 5.0));
    const prevLook = Math.sin(sIdx * 2.1 + x) * 0.55;
    const nextLook = Math.sin((sIdx + 1) * 2.1 + x) * 0.55;
    const lookX = prevLook + (nextLook - prevLook) * sBlend;
    const lookY = Math.cos(sIdx * 1.5 + z) * 0.18;

    node.charRenderer.draw({
      archetype: charCfg.archetype || 'narrator',
      expression: pickExpression(charCfg, timeSec),
      pose: charCfg.pose || 'idle',
      mouthOpen: charCfg.speaking ? speakingMouth : 0,
      lookX,
      lookY,
      phase: timeSec + (charCfg.phaseOffset || 0),
      facing: charCfg.facing ?? 1,
      badge: charCfg.badge || null,
      entryScale: springPop(timeSec - shot.start),
    });
    node.texture.needsUpdate = true;
  }

  renderer.render(scene, camera);
}

async function init() {
  const sbResp = await fetch(`/${projectPath}/storyboard.json`);
  storyboard = await sbResp.json();

  try {
    const wResp = await fetch(`/${projectPath}/build/words.json`);
    if (wResp.ok) {
      words = await wResp.json();
    }
  } catch {
    words = [];
  }

  window.__ENGINE_READY__ = true;
  window.__STORYBOARD_DURATION__ = storyboard.duration || storyboard.shots[storyboard.shots.length - 1].end;
  window.__RENDER_FRAME__ = (t) => {
    renderAtTime(t);
    return true;
  };

  if (params.get('preview') === '1') {
    const startTs = performance.now();
    const loop = (now) => {
      const elapsed = ((now - startTs) / 1000) % window.__STORYBOARD_DURATION__;
      renderAtTime(elapsed);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    renderAtTime(0);
  }
}

init();
