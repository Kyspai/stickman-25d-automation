/**
 * Blender-Free 3D Toon World Builder (Three.js)
 * Renders real 3D geometry with cel-shading + thick dark ink outlines (inverted hull)
 * and always-alive background particles/props.
 */
import * as THREE from 'three';

function createToonGradientTexture() {
  const colors = new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const TOON_GRADIENT = createToonGradientTexture();
const INK_MATERIAL = new THREE.MeshBasicMaterial({
  color: 0x111111,
  side: THREE.BackSide,
});

export function makeToonMaterial(colorHex) {
  return new THREE.MeshToonMaterial({
    color: colorHex,
    gradientMap: TOON_GRADIENT,
  });
}

export function createOutlinedMesh(geometry, colorHex, outlineScale = 1.055) {
  const group = new THREE.Group();
  const mesh = new THREE.Mesh(geometry, makeToonMaterial(colorHex));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  const outline = new THREE.Mesh(geometry, INK_MATERIAL);
  outline.scale.setScalar(outlineScale);
  group.add(outline);
  return group;
}

function createCheckeredFloorTexture(c1 = '#E7D8C0', c2 = '#D6C2A3') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const step = 64;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = ((x / step + y / step) % 2 === 0) ? c1 : c2;
      ctx.fillRect(x, y, step, step);
      ctx.strokeStyle = 'rgba(17,17,17,0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

export function buildSetEnvironment(scene, theme = 'museum') {
  const envGroup = new THREE.Group();
  const animatedItems = [];

  const palettes = {
    museum: { sky: 0xf4e4c1, floorA: '#E9D8B8', floorB: '#D8C39C', accent: 0x9b5de5, pillar: 0xd6ccc2 },
    vault: { sky: 0x1e293b, floorA: '#334155', floorB: '#1E293B', accent: 0xfacc15, pillar: 0x475569 },
    street: { sky: 0x8ecae6, floorA: '#CBD5E1', floorB: '#94A3B8', accent: 0xfb8500, pillar: 0xe76f51 },
    lab: { sky: 0xdbeafe, floorA: '#E2E8F0', floorB: '#CBD5E1', accent: 0x06b6d4, pillar: 0x64748b },
  };
  const pal = palettes[theme] || palettes.museum;

  scene.background = new THREE.Color(pal.sky);
  scene.fog = new THREE.Fog(pal.sky, 16, 46);

  // Floor
  const floorTex = createCheckeredFloorTexture(pal.floorA, pal.floorB);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    new THREE.MeshToonMaterial({ map: floorTex, gradientMap: TOON_GRADIENT })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  envGroup.add(floor);

  // Architectural 3D pillars / buildings in background
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue;
    const pillar = createOutlinedMesh(new THREE.BoxGeometry(1.4, 7.5, 1.4), pal.pillar, 1.04);
    pillar.position.set(i * 4.2, 3.75, -8.5 - Math.abs(i) * 0.9);
    envGroup.add(pillar);

    // Warm hanging lamp on alternating pillars
    if (Math.abs(i) % 2 === 1) {
      const lampGroup = new THREE.Group();
      lampGroup.position.set(i * 4.2, 6.2, -7.2);
      const cord = createOutlinedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.2, 8), 0x111111, 1.05);
      cord.position.y = -0.6;
      const bulb = createOutlinedMesh(new THREE.SphereGeometry(0.38, 16, 16), 0xfde047, 1.1);
      bulb.position.y = -1.3;
      lampGroup.add(cord, bulb);
      envGroup.add(lampGroup);
      animatedItems.push({ type: 'sway', obj: lampGroup, speed: 1.8 + Math.abs(i) * 0.3, amp: 0.14 });
    }
  }

  // Always-alive floating 3D background particles (dust / sparkles)
  for (let i = 0; i < 36; i++) {
    const size = 0.08 + (i % 4) * 0.04;
    const mote = createOutlinedMesh(new THREE.OctahedronGeometry(size), pal.accent, 1.18);
    const basePos = new THREE.Vector3(
      ((i * 37) % 24) - 12,
      1.0 + ((i * 19) % 70) / 10,
      -2 - ((i * 23) % 14)
    );
    mote.position.copy(basePos);
    envGroup.add(mote);
    animatedItems.push({
      type: 'float',
      obj: mote,
      baseY: basePos.y,
      speed: 1.2 + (i % 5) * 0.35,
      phase: i * 0.7,
    });
  }

  scene.add(envGroup);
  return { envGroup, animatedItems };
}

export function buildProp3D(propSpec) {
  const { type = 'ancient_jar', position = [0, 0, 0], scale = 1, color } = propSpec;
  const group = new THREE.Group();
  let animType = 'bob';

  if (type === 'ancient_jar') {
    const ped = createOutlinedMesh(new THREE.BoxGeometry(1.5, 1.3, 1.5), 0xd6d3d1, 1.04);
    ped.position.y = 0.65;
    const jarBody = createOutlinedMesh(new THREE.LatheGeometry([
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.42, 0.08),
      new THREE.Vector2(0.62, 0.55),
      new THREE.Vector2(0.55, 1.05),
      new THREE.Vector2(0.28, 1.28),
      new THREE.Vector2(0.36, 1.48),
      new THREE.Vector2(0.24, 1.52),
    ], 20), color || 0xd97706, 1.06);
    jarBody.position.y = 1.32;
    group.add(ped, jarBody);
    animType = 'spin_slow';
  } else if (type === 'gold_coins') {
    for (let i = 0; i < 6; i++) {
      const coin = createOutlinedMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.1, 20), color || 0xfacc15, 1.08);
      coin.position.set(Math.cos(i * 1.1) * 0.55, 0.2 + i * 0.22, Math.sin(i * 1.1) * 0.45);
      coin.rotation.x = Math.PI / 2;
      group.add(coin);
    }
    animType = 'spin';
  } else if (type === 'money_stack') {
    for (let i = 0; i < 4; i++) {
      const bill = createOutlinedMesh(new THREE.BoxGeometry(1.2, 0.18, 0.65), color || 0x22c55e, 1.06);
      bill.position.y = 0.1 + i * 0.2;
      bill.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.12;
      group.add(bill);
    }
    animType = 'bob';
  } else if (type === 'crate') {
    const box = createOutlinedMesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), color || 0xb45309, 1.05);
    box.position.y = 0.7;
    group.add(box);
    animType = 'none';
  } else if (type === 'spotlight') {
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 7, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
    );
    cone.position.y = 3.5;
    group.add(cone);
    animType = 'pulse';
  } else {
    const sphere = createOutlinedMesh(new THREE.IcosahedronGeometry(0.65, 1), color || 0xec4899, 1.08);
    sphere.position.y = 1.0;
    group.add(sphere);
    animType = 'spin';
  }

  group.position.set(position[0], position[1], position[2]);
  group.scale.setScalar(scale);
  return { obj: group, animType, baseY: position[1] };
}

export function updateAnimatedItems(items, timeSec) {
  for (const item of items) {
    if (item.type === 'sway') {
      item.obj.rotation.z = Math.sin(timeSec * item.speed) * item.amp;
    } else if (item.type === 'float') {
      item.obj.position.y = item.baseY + Math.sin(timeSec * item.speed + item.phase) * 0.45;
      item.obj.rotation.y = timeSec * 1.4 + item.phase;
    } else if (item.animType === 'spin') {
      item.obj.rotation.y = timeSec * 2.2;
      item.obj.position.y = item.baseY + Math.sin(timeSec * 3.0) * 0.14;
    } else if (item.animType === 'spin_slow') {
      item.obj.rotation.y = Math.sin(timeSec * 0.9) * 0.35;
    } else if (item.animType === 'bob') {
      item.obj.position.y = item.baseY + Math.sin(timeSec * 2.8) * 0.1;
    } else if (item.animType === 'pulse') {
      item.obj.scale.x = 1 + Math.sin(timeSec * 3.5) * 0.06;
      item.obj.scale.z = 1 + Math.sin(timeSec * 3.5) * 0.06;
    }
  }
}
