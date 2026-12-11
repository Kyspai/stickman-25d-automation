/**
 * Continuous Silky-Smooth 3D Camera Rig
 * Blends smooth sine easing with constant linear drift so the camera never stalls or jerks at shot edges.
 */
import * as THREE from 'three';

function smoothBlend(t) {
  const clamped = Math.max(0, Math.min(1, t));
  const sineEase = 0.5 - 0.5 * Math.cos(Math.PI * clamped);
  // 65% smooth ease + 35% linear keeps motion continuous across shots
  return sineEase * 0.65 + clamped * 0.35;
}

export function updateCameraForShot(camera, shot, localProgress, globalTime) {
  const p = smoothBlend(localProgress);
  const camCfg = shot.camera || {};
  const from = new THREE.Vector3(...(camCfg.from || [0, 2.6, 11.0]));
  const to = new THREE.Vector3(...(camCfg.to || [0.6, 2.4, 8.8]));
  const lookFrom = new THREE.Vector3(...(camCfg.lookFrom || [0, 1.8, 0]));
  const lookTo = new THREE.Vector3(...(camCfg.lookTo || [0, 1.8, 0]));

  const pos = new THREE.Vector3().lerpVectors(from, to, p);
  const look = new THREE.Vector3().lerpVectors(lookFrom, lookTo, p);

  // Ultra-smooth organic handheld float (gentle low-frequency sine)
  pos.x += Math.sin(globalTime * 1.4) * 0.045;
  pos.y += Math.cos(globalTime * 1.1) * 0.032;

  camera.position.copy(pos);
  camera.lookAt(look);

  if (camCfg.roll) {
    camera.rotation.z += camCfg.roll * Math.sin(Math.PI * Math.max(0, Math.min(1, localProgress)));
  }
}
