/**
 * Continuous Cinematic 3D Camera Rig
 * Supports smooth cubic easing, subtle handheld micro-sway, and dramatic Dutch tilt (roll).
 */
import * as THREE from 'three';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function updateCameraForShot(camera, shot, localProgress, globalTime) {
  const p = easeInOutCubic(Math.max(0, Math.min(1, localProgress)));
  const camCfg = shot.camera || {};
  const from = new THREE.Vector3(...(camCfg.from || [0, 2.6, 11.0]));
  const to = new THREE.Vector3(...(camCfg.to || [0.6, 2.4, 8.8]));
  const lookFrom = new THREE.Vector3(...(camCfg.lookFrom || [0, 1.8, 0]));
  const lookTo = new THREE.Vector3(...(camCfg.lookTo || [0, 1.8, 0]));

  const pos = new THREE.Vector3().lerpVectors(from, to, p);
  const look = new THREE.Vector3().lerpVectors(lookFrom, lookTo, p);

  // Subtle organic handheld micro-sway so camera never feels frozen
  pos.x += Math.sin(globalTime * 2.2) * 0.055;
  pos.y += Math.cos(globalTime * 1.7) * 0.04;

  camera.position.copy(pos);
  camera.lookAt(look);

  // Optional dramatic Dutch tilt on shock/impact shots
  if (camCfg.roll) {
    camera.rotation.z += camCfg.roll * Math.sin(p * Math.PI);
  }
}
