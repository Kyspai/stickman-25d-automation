/**
 * High-Craft Blender-Free 3D Toon World Builder (Three.js)
 * - Uniform normal-extruded comic ink outlines (ShaderMaterial, zero broken scaling artifacts)
 * - Real soft shadows + gradient sky domes + enclosed architectural sets
 * - Rich museum, street, vault, and lab environments with framed art, velvet ropes, buildings, vault doors
 * - Detailed 3D props (painted Greek amphora, broken jar + gold spill, embossed coins, banded cash stacks)
 */
import * as THREE from 'three';

function createToonGradientTexture() {
  // 4-step smooth cel shading ramp
  const colors = new Uint8Array([
    105, 105, 115, 255,
    170, 170, 178, 255,
    225, 225, 230, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

const TOON_GRADIENT = createToonGradientTexture();

function createOutlineMaterial(thickness = 0.045, colorHex = 0x141418) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(colorHex) },
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec3 displaced = position + normalize(normal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
    side: THREE.BackSide,
  });
}

export function makeToonMaterial(colorHex, extra = {}) {
  return new THREE.MeshToonMaterial({
    color: colorHex,
    gradientMap: TOON_GRADIENT,
    ...extra,
  });
}

export function createOutlinedMesh(geometry, materialOrColor, outlineThickness = 0.045) {
  const group = new THREE.Group();
  const mat =
    typeof materialOrColor === 'number' || typeof materialOrColor === 'string'
      ? makeToonMaterial(materialOrColor)
      : materialOrColor;
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  if (outlineThickness > 0) {
    const outline = new THREE.Mesh(geometry, createOutlineMaterial(outlineThickness));
    group.add(outline);
  }
  return group;
}

function makeSkyGradientTexture(topHex, midHex, botHex) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, topHex);
  g.addColorStop(0.55, midHex);
  g.addColorStop(1, botHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeTileFloorTexture(c1, c2, grout = 'rgba(20,20,24,0.18)', repeat = 14) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const step = 128;
  for (let y = 0; y < 512; y += step) {
    for (let x = 0; x < 512; x += step) {
      ctx.fillStyle = (x / step + y / step) % 2 === 0 ? c1 : c2;
      ctx.fillRect(x, y, step, step);
      // Subtle marble/tile sheen
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(x + 8, y + 8, step - 16, 18);
      ctx.strokeStyle = grout;
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}

function makePaintingTexture(variant = 0) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d');
  if (variant === 0) {
    // Sunset mountain landscape
    const g = ctx.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, '#1D4ED8');
    g.addColorStop(0.6, '#FB923C');
    g.addColorStop(1, '#FDE047');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(170, 90, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#312E81';
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.lineTo(80, 150);
    ctx.lineTo(165, 240);
    ctx.lineTo(220, 175);
    ctx.lineTo(256, 320);
    ctx.fill();
  } else if (variant === 1) {
    // Classical portrait silhouette
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(0, 0, 256, 320);
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.ellipse(128, 120, 48, 60, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(128, 280, 88, 95, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Starry night swirl
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 256, 320);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(120, 120, 56, 0, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    for (const [x, y, r] of [[60, 60, 14], [195, 80, 18], [160, 190, 11], [75, 220, 12]]) {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAmphoraTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#C2591A';
  ctx.fillRect(0, 0, 512, 256);
  // Decorative dark Greek bands & geometric chevron pattern
  ctx.fillStyle = '#29150A';
  ctx.fillRect(0, 40, 512, 18);
  ctx.fillRect(0, 180, 512, 22);
  ctx.fillStyle = '#F59E0B';
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x + 16, 98);
    ctx.lineTo(x + 32, 128);
    ctx.lineTo(x + 16, 158);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeBuildingFacadeTexture(wallColor, windowGlow) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 512);
  // Subtle brick/panel horizontal lines
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 512; y += 32) {
    ctx.fillRect(0, y, 256, 3);
  }
  // Windows grid
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 2; col++) {
      const x = 36 + col * 112;
      const y = 44 + row * 104;
      ctx.fillStyle = '#141418';
      ctx.fillRect(x - 6, y - 6, 84, 72);
      ctx.fillStyle = (row + col) % 2 === 0 ? windowGlow : '#93C5FD';
      ctx.fillRect(x, y, 72, 60);
      // Window cross mullions
      ctx.fillStyle = '#141418';
      ctx.fillRect(x + 33, y, 6, 60);
      ctx.fillRect(x, y + 27, 72, 6);
      // Window sill
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(x - 10, y + 62, 92, 10);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildSetEnvironment(scene, theme = 'museum') {
  const envGroup = new THREE.Group();
  const animatedItems = [];

  if (theme === 'museum') {
    scene.background = makeSkyGradientTexture('#2C1E1A', '#5C4033', '#D6B98C');
    scene.fog = new THREE.Fog(0x3b2a22, 18, 42);

    // Polished marble gallery floor
    const floorTex = makeTileFloorTexture('#EFE3CC', '#DFCFAF', 'rgba(60,40,20,0.18)', 16);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      makeToonMaterial(0xffffff, { map: floorTex })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    envGroup.add(floor);

    // Enclosed architectural back wall + wood wainscot molding
    const backWall = createOutlinedMesh(new THREE.BoxGeometry(36, 12, 0.8), 0x8d3b32, 0.03);
    backWall.position.set(0, 6, -8.5);
    envGroup.add(backWall);

    const wainscot = createOutlinedMesh(new THREE.BoxGeometry(36, 2.6, 0.95), 0x4a2c1d, 0.03);
    wainscot.position.set(0, 1.3, -8.45);
    envGroup.add(wainscot);

    const goldTrim = createOutlinedMesh(new THREE.BoxGeometry(36, 0.28, 1.1), 0xeab308, 0.025);
    goldTrim.position.set(0, 2.65, -8.4);
    envGroup.add(goldTrim);

    // Side gallery walls for true enclosed room depth
    for (const sx of [-10.5, 10.5]) {
      const sideWall = createOutlinedMesh(new THREE.BoxGeometry(0.8, 12, 26), 0x7c342c, 0.03);
      sideWall.position.set(sx, 6, 2);
      envGroup.add(sideWall);
    }

    // Framed museum oil paintings on back wall
    for (let i = -1; i <= 1; i++) {
      const frame = createOutlinedMesh(new THREE.BoxGeometry(2.6, 3.2, 0.25), 0xd97706, 0.035);
      frame.position.set(i * 4.4, 5.4, -7.95);
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 2.7),
        new THREE.MeshBasicMaterial({ map: makePaintingTexture(i + 1) })
      );
      art.position.set(i * 4.4, 5.4, -7.8);
      envGroup.add(frame, art);
    }

    // Classical fluted marble columns with bases & capitals
    for (const cx of [-6.4, -2.2, 2.2, 6.4]) {
      const base = createOutlinedMesh(new THREE.BoxGeometry(1.15, 0.55, 1.15), 0xe7e5e4, 0.03);
      base.position.set(cx, 0.275, -6.8);
      const shaft = createOutlinedMesh(new THREE.CylinderGeometry(0.38, 0.44, 7.6, 14), 0xf5f5f4, 0.035);
      shaft.position.set(cx, 4.3, -6.8);
      const cap = createOutlinedMesh(new THREE.BoxGeometry(1.25, 0.5, 1.25), 0xe7e5e4, 0.03);
      cap.position.set(cx, 8.2, -6.8);
      envGroup.add(base, shaft, cap);
    }

    // Velvet rope stanchions in mid-background
    for (const rx of [-3.4, -1.6, 1.6, 3.4]) {
      const postBase = createOutlinedMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.14, 14), 0xeab308, 0.02);
      postBase.position.set(rx, 0.07, -3.4);
      const post = createOutlinedMesh(new THREE.CylinderGeometry(0.06, 0.06, 1.15, 10), 0xfacc15, 0.02);
      post.position.set(rx, 0.65, -3.4);
      const finial = createOutlinedMesh(new THREE.SphereGeometry(0.12, 12, 12), 0xfacc15, 0.02);
      finial.position.set(rx, 1.28, -3.4);
      envGroup.add(postBase, post, finial);
    }
    for (const [x1, x2] of [[-3.4, -1.6], [1.6, 3.4]]) {
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(x1, 1.12, -3.4),
        new THREE.Vector3((x1 + x2) / 2, 0.72, -3.4),
        new THREE.Vector3(x2, 1.12, -3.4)
      );
      const rope = createOutlinedMesh(new THREE.TubeGeometry(curve, 16, 0.055, 8, false), 0xb91c1c, 0.02);
      envGroup.add(rope);
    }

    // Floating warm dust motes
    for (let i = 0; i < 28; i++) {
      const mote = new THREE.Mesh(
        new THREE.SphereGeometry(0.055 + (i % 3) * 0.02, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.75 })
      );
      const bx = ((i * 29) % 14) - 7;
      const by = 1.2 + ((i * 17) % 55) / 10;
      const bz = -1.5 - ((i * 13) % 6);
      mote.position.set(bx, by, bz);
      envGroup.add(mote);
      animatedItems.push({ type: 'float', obj: mote, baseY: by, speed: 1.0 + (i % 4) * 0.3, phase: i * 0.9 });
    }
  } else if (theme === 'street') {
    scene.background = makeSkyGradientTexture('#1D4ED8', '#60A5FA', '#BAE6FD');
    scene.fog = new THREE.Fog(0x93c5fd, 22, 55);

    // Asphalt road + tiled sidewalks
    const roadTex = makeTileFloorTexture('#475569', '#3F4C5E', 'rgba(15,23,42,0.22)', 12);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      makeToonMaterial(0xffffff, { map: roadTex })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    envGroup.add(road);

    // Yellow dashed road center markings
    for (let z = -12; z <= 8; z += 3.0) {
      const dash = new THREE.Mesh(
        new THREE.PlaneGeometry(0.28, 1.4),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.02, z);
      envGroup.add(dash);
    }

    // Raised sidewalks on left and right
    for (const sx of [-6.2, 6.2]) {
      const walk = createOutlinedMesh(new THREE.BoxGeometry(5.6, 0.26, 36), 0xcbd5e1, 0.03);
      walk.position.set(sx, 0.13, -4);
      envGroup.add(walk);
    }

    // Colorful multi-story cartoon buildings lining the street + skyline
    const bColors = ['#E76F51', '#F4A261', '#2A9D8F', '#E9C46A', '#6366F1'];
    const placements = [
      [-6.8, 4.6, -5.5, 4.2, 9.2, 4.5, 0],
      [-6.8, 5.4, -11.5, 4.4, 10.8, 4.8, 1],
      [6.8, 4.8, -5.5, 4.2, 9.6, 4.5, 2],
      [6.8, 5.8, -11.5, 4.4, 11.6, 4.8, 3],
      [-2.8, 6.2, -16.5, 5.2, 12.4, 4.2, 4],
      [2.8, 5.2, -16.5, 5.2, 10.4, 4.2, 0],
    ];
    for (const [x, y, z, w, h, d, ci] of placements) {
      const tex = makeBuildingFacadeTexture(bColors[ci % bColors.length], '#FEF08A');
      const bldg = createOutlinedMesh(
        new THREE.BoxGeometry(w, h, d),
        makeToonMaterial(0xffffff, { map: tex }),
        0.06
      );
      bldg.position.set(x, y, z);
      envGroup.add(bldg);
    }

    // Vintage streetlamps with warm glowing lanterns
    for (const [lx, lz] of [[-3.7, -3.2], [3.7, -3.2], [-3.7, -9.5], [3.7, -9.5]]) {
      const pole = createOutlinedMesh(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 10), 0x1e293b, 0.025);
      pole.position.set(lx, 2.3, lz);
      const globe = createOutlinedMesh(new THREE.SphereGeometry(0.32, 14, 14), 0xfef08a, 0.03);
      globe.position.set(lx, 4.75, lz);
      envGroup.add(pole, globe);
    }

    // Fluffy drifting cartoon clouds
    for (let i = 0; i < 6; i++) {
      const cloud = new THREE.Group();
      for (const [ox, oy, r] of [[-0.8, 0, 0.7], [0, 0.3, 0.95], [0.85, 0, 0.68]]) {
        const puff = createOutlinedMesh(new THREE.SphereGeometry(r, 12, 12), 0xffffff, 0.035);
        puff.position.set(ox, oy, 0);
        cloud.add(puff);
      }
      const cx = (i - 2.5) * 4.5;
      cloud.position.set(cx, 8.8 + (i % 2) * 1.4, -14 - (i % 3) * 3);
      envGroup.add(cloud);
      animatedItems.push({ type: 'drift_x', obj: cloud, baseX: cx, speed: 0.35 + (i % 3) * 0.15, phase: i });
    }
  } else if (theme === 'vault') {
    scene.background = makeSkyGradientTexture('#020617', '#0F172A', '#1E293B');
    scene.fog = new THREE.Fog(0x0f172a, 18, 42);

    // Dark reinforced steel tile floor
    const floorTex = makeTileFloorTexture('#1E293B', '#0F172A', 'rgba(250,204,21,0.12)', 16);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      makeToonMaterial(0xffffff, { map: floorTex })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    envGroup.add(floor);

    // Reinforced steel vault back wall
    const wall = createOutlinedMesh(new THREE.BoxGeometry(34, 12, 1.0), 0x334155, 0.04);
    wall.position.set(0, 6, -7.8);
    envGroup.add(wall);

    // MASSIVE circular bank vault door on back wall with spoked wheel!
    const doorOuter = createOutlinedMesh(new THREE.CylinderGeometry(3.4, 3.4, 0.6, 28), 0x64748b, 0.05);
    doorOuter.rotation.x = Math.PI / 2;
    doorOuter.position.set(0, 3.8, -7.1);
    const doorInner = createOutlinedMesh(new THREE.CylinderGeometry(2.7, 2.7, 0.72, 24), 0x475569, 0.04);
    doorInner.rotation.x = Math.PI / 2;
    doorInner.position.set(0, 3.8, -7.05);
    envGroup.add(doorOuter, doorInner);

    // Rotating spoked vault wheel
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 3.8, -6.55);
    const wheelRim = createOutlinedMesh(new THREE.TorusGeometry(1.15, 0.12, 10, 24), 0xfacc15, 0.03);
    wheelGroup.add(wheelRim);
    for (let a = 0; a < 4; a++) {
      const spoke = createOutlinedMesh(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 8), 0xfacc15, 0.025);
      spoke.rotation.z = (a * Math.PI) / 4;
      wheelGroup.add(spoke);
    }
    envGroup.add(wheelGroup);
    animatedItems.push({ type: 'spin_z', obj: wheelGroup, speed: 0.7 });

    // Glowing red security laser beams framing the upper vault door (clear of cast faces)
    for (let i = 0; i < 3; i++) {
      const laser = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 16, 8),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      laser.rotation.z = Math.PI / 2 + (i % 2 === 0 ? 0.12 : -0.12);
      laser.position.set(0, 4.3 + i * 1.15, -5.6 - i * 0.25);
      envGroup.add(laser);
    }

    // Gold bullion pyramids on both sides in background
    for (const bx of [-3.6, 3.6]) {
      for (let row = 0; row < 3; row++) {
        for (let k = 0; k < 3 - row; k++) {
          const bar = createOutlinedMesh(new THREE.BoxGeometry(0.75, 0.34, 0.42), 0xfacc15, 0.028);
          bar.position.set(bx + (k - (2 - row) / 2) * 0.82, 0.18 + row * 0.35, -4.4);
          envGroup.add(bar);
        }
      }
    }

    // Celebratory floating gold sparkles
    for (let i = 0; i < 36; i++) {
      const spark = createOutlinedMesh(new THREE.OctahedronGeometry(0.11), 0xfde047, 0.02);
      const sx = ((i * 31) % 12) - 6;
      const sy = 1.0 + ((i * 23) % 65) / 10;
      const sz = -1.2 - ((i * 19) % 5);
      spark.position.set(sx, sy, sz);
      envGroup.add(spark);
      animatedItems.push({ type: 'float', obj: spark, baseY: sy, speed: 1.8 + (i % 4) * 0.4, phase: i });
    }
  } else {
    // Lab / default bright studio
    scene.background = makeSkyGradientTexture('#0EA5E9', '#BAE6FD', '#F8FAFC');
    const floorTex = makeTileFloorTexture('#F1F5F9', '#E2E8F0', 'rgba(15,23,42,0.14)', 16);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      makeToonMaterial(0xffffff, { map: floorTex })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    envGroup.add(floor);
  }

  scene.add(envGroup);
  return { envGroup, animatedItems };
}

export function buildProp3D(propSpec) {
  const { type = 'ancient_jar', position = [0, 0, 0], scale = 1, color } = propSpec;
  const group = new THREE.Group();
  let animType = 'bob';

  if (type === 'ancient_jar') {
    // Stepped marble museum pedestal with golden nameplate
    const pedBase = createOutlinedMesh(new THREE.BoxGeometry(1.7, 0.22, 1.7), 0xd6d3d1, 0.03);
    pedBase.position.y = 0.11;
    const ped = createOutlinedMesh(new THREE.BoxGeometry(1.38, 1.25, 1.38), 0xe7e5e4, 0.035);
    ped.position.y = 0.84;
    const pedTop = createOutlinedMesh(new THREE.BoxGeometry(1.56, 0.16, 1.56), 0xf5f5f4, 0.03);
    pedTop.position.y = 1.54;
    const plaque = createOutlinedMesh(new THREE.BoxGeometry(0.68, 0.22, 0.08), 0xeab308, 0.02);
    plaque.position.set(0, 0.92, 0.72);

    // Sculpted Greek amphora with painted band texture & twin handles
    const jarGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.36, 0.06),
        new THREE.Vector2(0.28, 0.22),
        new THREE.Vector2(0.62, 0.68),
        new THREE.Vector2(0.60, 1.05),
        new THREE.Vector2(0.26, 1.32),
        new THREE.Vector2(0.24, 1.52),
        new THREE.Vector2(0.38, 1.66),
        new THREE.Vector2(0.26, 1.70),
      ],
      28
    );
    const jarMat = makeToonMaterial(0xffffff, { map: makeAmphoraTexture() });
    const jarBody = createOutlinedMesh(jarGeo, jarMat, 0.04);
    jarBody.position.y = 1.62;

    // Twin amphora handles
    for (const side of [-1, 1]) {
      const handle = createOutlinedMesh(
        new THREE.TorusGeometry(0.24, 0.055, 8, 16, Math.PI),
        0xc2591a,
        0.025
      );
      handle.position.set(side * 0.42, 2.75, 0);
      handle.rotation.z = side * -Math.PI / 2;
      group.add(handle);
    }

    group.add(pedBase, ped, pedTop, plaque, jarBody);
    animType = 'spin_slow';
  } else if (type === 'broken_jar') {
    // Shattered terracotta shards + glowing golden treasure spilling out!
    const glowPool = new THREE.Mesh(
      new THREE.CircleGeometry(1.45, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.42 })
    );
    glowPool.rotation.x = -Math.PI / 2;
    glowPool.position.y = 0.04;
    group.add(glowPool);

    for (let i = 0; i < 7; i++) {
      const shard = createOutlinedMesh(new THREE.ConeGeometry(0.32, 0.55, 4), 0xc2591a, 0.03);
      const ang = (i / 7) * Math.PI * 2;
      shard.position.set(Math.cos(ang) * 0.85, 0.18, Math.sin(ang) * 0.72);
      shard.rotation.set(1.2, ang, 0.6);
      group.add(shard);
    }
    for (let i = 0; i < 10; i++) {
      const coin = createOutlinedMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 16), 0xfacc15, 0.02);
      const ang = i * 1.7;
      const rad = 0.25 + (i % 4) * 0.26;
      coin.position.set(Math.cos(ang) * rad, 0.1 + (i % 3) * 0.18, Math.sin(ang) * rad);
      coin.rotation.set(i * 0.4, ang, 0.3);
      group.add(coin);
    }
    animType = 'bob';
  } else if (type === 'gold_coins') {
    // Gleaming spinning coin fountain + stacked coins
    for (let i = 0; i < 9; i++) {
      const coin = createOutlinedMesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 20), color || 0xfacc15, 0.03);
      const ang = (i / 9) * Math.PI * 2;
      coin.position.set(Math.cos(ang) * 0.65, 0.25 + (i % 4) * 0.36, Math.sin(ang) * 0.55);
      coin.rotation.set(Math.PI / 2, ang, 0.25);
      group.add(coin);
    }
    animType = 'spin';
  } else if (type === 'money_stack') {
    for (let i = 0; i < 5; i++) {
      const bill = createOutlinedMesh(new THREE.BoxGeometry(1.18, 0.18, 0.62), color || 0x22c55e, 0.025);
      bill.position.y = 0.1 + i * 0.2;
      bill.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.1;
      const band = createOutlinedMesh(new THREE.BoxGeometry(0.24, 0.2, 0.65), 0xfef08a, 0.015);
      band.position.y = 0.1 + i * 0.2;
      band.rotation.y = bill.rotation.y;
      group.add(bill, band);
    }
    animType = 'bob';
  } else if (type === 'crate') {
    const box = createOutlinedMesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), color || 0xb45309, 0.04);
    box.position.y = 0.7;
    const strap = createOutlinedMesh(new THREE.BoxGeometry(1.48, 0.22, 1.48), 0x78350f, 0.025);
    strap.position.y = 0.7;
    group.add(box, strap);
    animType = 'none';
  } else if (type === 'floor_glow') {
    // Ground-only warm spotlight pool (NEVER overlaps character faces!)
    const pool = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 32),
      new THREE.MeshBasicMaterial({ color: color || 0xfef08a, transparent: true, opacity: 0.32 })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.03;
    group.add(pool);
    animType = 'pulse';
  } else {
    const gem = createOutlinedMesh(new THREE.IcosahedronGeometry(0.6, 0), color || 0xec4899, 0.04);
    gem.position.y = 1.0;
    group.add(gem);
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
      item.obj.position.y = item.baseY + Math.sin(timeSec * item.speed + item.phase) * 0.4;
      item.obj.rotation.y = timeSec * 1.4 + item.phase;
    } else if (item.type === 'drift_x') {
      item.obj.position.x = item.baseX + Math.sin(timeSec * item.speed + item.phase) * 1.8;
    } else if (item.type === 'spin_z') {
      item.obj.rotation.z = timeSec * item.speed;
    } else if (item.animType === 'spin') {
      item.obj.rotation.y = timeSec * 2.1;
      item.obj.position.y = item.baseY + Math.sin(timeSec * 3.0) * 0.14;
    } else if (item.animType === 'spin_slow') {
      item.obj.rotation.y = Math.sin(timeSec * 0.85) * 0.35;
    } else if (item.animType === 'bob') {
      item.obj.position.y = item.baseY + Math.sin(timeSec * 2.8) * 0.08;
    } else if (item.animType === 'pulse') {
      const s = 1 + Math.sin(timeSec * 3.2) * 0.06;
      item.obj.scale.set(s, 1, s);
    }
  }
}
