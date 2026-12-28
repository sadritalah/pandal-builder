import * as THREE from 'three';
import { PALETTES } from '../data/catalog.js';

export function getPaletteById(paletteId) {
  return PALETTES.find((p) => p.id === paletteId) || PALETTES[0];
}

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.12,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
    side: opts.side ?? THREE.FrontSide,
  });
}

function makeGlowMat(color, intensity = 1.6) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.05,
  });
}

/**
 * Generates a procedural Alpona (Bengali folk floor art) texture on an HTMLCanvasElement.
 */
export function createAlponaTexture() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Rich crimson-maroon courtyard base
  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#5a1015');
  grad.addColorStop(0.55, '#3b090d');
  grad.addColorStop(1, '#200507');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  ctx.save();
  ctx.translate(cx, cy);

  // Concentric alpona rings
  const rings = [110, 175, 250, 340, 430];
  rings.forEach((r, idx) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.strokeStyle = idx % 2 === 0 ? 'rgba(247, 239, 226, 0.42)' : 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = idx === 2 ? 4 : 2.5;
    ctx.stroke();
  });

  // Lotus petals around center
  const petalCount = 16;
  for (let i = 0; i < petalCount; i++) {
    ctx.save();
    ctx.rotate((i / petalCount) * Math.PI * 2);
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.quadraticCurveTo(28, -145, 0, -172);
    ctx.quadraticCurveTo(-28, -145, 0, -110);
    ctx.strokeStyle = 'rgba(251, 246, 236, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Outer dot motif
    ctx.beginPath();
    ctx.arc(0, -210, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(244, 214, 124, 0.55)';
    ctx.fill();
    ctx.restore();
  }

  // Subtle grid lines for builder clarity
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.09)';
  ctx.lineWidth = 1.5;
  const step = size / 12;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(i * step, -size / 2);
    ctx.lineTo(i * step, size / 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-size / 2, i * step);
    ctx.lineTo(size / 2, i * step);
    ctx.stroke();
  }

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds the central permanent Vedi (sanctum dais) & Chalchitra backdrop.
 */
export function createSanctumBackdrop() {
  const group = new THREE.Group();
  group.name = 'SanctumBackdrop';

  const ivoryMat = makeMat('#f5ebd9', { roughness: 0.45 });
  const redMat = makeMat('#8a151c', { roughness: 0.48 });
  const goldMat = makeMat('#d4af37', { roughness: 0.28, metalness: 0.72 });
  const flameMat = makeGlowMat('#ffbe55', 2.2);

  // Stepped Vedi platform
  const base1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.28, 2.8), redMat);
  base1.position.set(0, 0.14, 0);
  base1.receiveShadow = true;
  base1.castShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.24, 2.2), ivoryMat);
  base2.position.set(0, 0.4, 0);
  base2.receiveShadow = true;
  base2.castShadow = true;
  group.add(base2);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(3.76, 0.06, 2.26), goldMat);
  trim.position.set(0, 0.53, 0);
  group.add(trim);

  // Ornate Chalchitra Arch Backdrop
  const chalchitra = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.11, 14, 36, Math.PI),
    goldMat
  );
  chalchitra.position.set(0, 1.35, -0.55);
  chalchitra.castShadow = true;
  group.add(chalchitra);

  const innerHalo = new THREE.Mesh(
    new THREE.CircleGeometry(1.36, 36, 0, Math.PI),
    makeMat('#6e0f15', { roughness: 0.55, side: THREE.DoubleSide })
  );
  innerHalo.position.set(0, 1.35, -0.58);
  group.add(innerHalo);

  // Lotus rays inside Chalchitra
  for (let i = -3; i <= 3; i++) {
    const ray = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.55, 6), goldMat);
    const angle = (i / 4) * (Math.PI * 0.42);
    ray.position.set(Math.sin(angle) * 1.15, 1.35 + Math.cos(angle) * 1.15, -0.52);
    ray.rotation.z = -angle;
    group.add(ray);
  }

  // Central Kalash & Sacred Lotus Emblem on Altar
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.55, 16), ivoryMat);
  pedestal.position.set(0, 0.82, -0.1);
  pedestal.castShadow = true;
  group.add(pedestal);

  const kalashBody = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 16), goldMat);
  kalashBody.position.set(0, 1.32, -0.1);
  kalashBody.castShadow = true;
  group.add(kalashBody);

  const kalashNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.18, 16), goldMat);
  kalashNeck.position.set(0, 1.6, -0.1);
  group.add(kalashNeck);

  // Brass Diyas flanking the altar
  const emissiveMeshes = [];
  [-1.25, 1.25].forEach((xPos) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.18, 0.5, 12), goldMat);
    stand.position.set(xPos, 0.78, 0.45);
    stand.castShadow = true;
    group.add(stand);

    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.08, 0.09, 12), goldMat);
    bowl.position.set(xPos, 1.05, 0.45);
    group.add(bowl);

    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 10), flameMat.clone());
    flame.position.set(xPos, 1.18, 0.45);
    group.add(flame);
    emissiveMeshes.push(flame);
  });

  group.userData.emissiveMeshes = emissiveMeshes;
  return group;
}

/**
 * Factory for all placeable 3D pandal pieces.
 */
export function createPieceMesh(type, paletteId = 'sindoor-gold') {
  const pal = getPaletteById(paletteId);
  const group = new THREE.Group();
  const emissiveMeshes = [];

  const primaryMat = makeMat(pal.primary, { roughness: 0.48, metalness: 0.1 });
  const goldMat = makeMat(pal.secondary, { roughness: 0.28, metalness: 0.7 });
  const ivoryMat = makeMat(pal.ivory, { roughness: 0.45, metalness: 0.05 });
  const darkMat = makeMat(pal.dark, { roughness: 0.58, metalness: 0.12 });
  const glowMat = makeGlowMat(pal.glow, 1.75);

  if (type === 'arch-traditional') {
    [-1.15, 1.15].forEach((x) => {
      const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.5, 0.38), primaryMat);
      jamb.position.set(x, 1.25, 0);
      jamb.castShadow = true;
      jamb.receiveShadow = true;
      group.add(jamb);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.44), goldMat);
      trim.position.set(x, 0.08, 0);
      group.add(trim);
    });

    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.19, 12, 28, Math.PI), primaryMat);
    arch.position.set(0, 2.45, 0);
    arch.castShadow = true;
    group.add(arch);

    const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.055, 10, 28, Math.PI), goldMat);
    goldTrim.position.set(0, 2.45, 0);
    group.add(goldTrim);

    // Finial Kalash
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 12), goldMat);
    finial.position.set(0, 3.85, 0);
    group.add(finial);

    // Hanging Brass Bell
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.2, 12), goldMat);
    bell.position.set(0, 3.35, 0);
    group.add(bell);
  } else if (type === 'arch-village') {
    const bambooMat = makeMat('#b88946', { roughness: 0.68 });
    const caneMat = makeMat('#6b4226', { roughness: 0.72 });

    [-1.15, 1.15].forEach((x) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.45, 10), bambooMat);
      post.position.set(x, 1.225, 0);
      post.castShadow = true;
      group.add(post);

      const potBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 12), primaryMat);
      potBase.position.set(x, 0.11, 0);
      group.add(potBase);
    });

    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.11, 10, 24, Math.PI), bambooMat);
    arch.position.set(0, 2.4, 0);
    arch.castShadow = true;
    group.add(arch);

    const innerArch = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.05, 8, 22, Math.PI), caneMat);
    innerArch.position.set(0, 2.4, 0);
    group.add(innerArch);

    // Terracotta bells
    [-0.5, 0, 0.5].forEach((x, idx) => {
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 10), primaryMat);
      bell.position.set(x, 3.22 - Math.abs(idx - 1) * 0.12, 0);
      group.add(bell);
    });
  } else if (type === 'arch-futuristic') {
    [-1.2, 1.2].forEach((x) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 2.5, 6), darkMat);
      leg.position.set(x, 1.25, 0);
      leg.castShadow = true;
      group.add(leg);
    });

    const portal = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.14, 6, 12, Math.PI), primaryMat);
    portal.position.set(0, 2.45, 0);
    portal.castShadow = true;
    group.add(portal);

    const lightStrip = new THREE.Mesh(new THREE.TorusGeometry(1.03, 0.045, 8, 24, Math.PI), glowMat);
    lightStrip.position.set(0, 2.45, 0);
    group.add(lightStrip);
    emissiveMeshes.push(lightStrip);

    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), goldMat);
    crown.position.set(0, 3.88, 0);
    group.add(crown);
  } else if (type === 'pillar-traditional') {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.68), primaryMat);
    plinth.position.y = 0.14;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.6, 12), ivoryMat);
    shaft.position.y = 1.58;
    shaft.castShadow = true;
    group.add(shaft);

    [0.34, 1.55, 2.86].forEach((y) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 16), goldMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      group.add(ring);
    });

    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.2, 0.28, 12), primaryMat);
    capital.position.y = 3.02;
    capital.castShadow = true;
    group.add(capital);
  } else if (type === 'pillar-village') {
    const bambooMat = makeMat('#b88946', { roughness: 0.68 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.34, 12), primaryMat);
    base.position.y = 0.17;
    base.castShadow = true;
    group.add(base);

    const angles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];
    angles.forEach((a) => {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.75, 8), bambooMat);
      pole.position.set(Math.cos(a) * 0.1, 1.7, Math.sin(a) * 0.1);
      pole.castShadow = true;
      group.add(pole);
    });

    [0.8, 1.7, 2.6].forEach((y) => {
      const tie = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 6, 14), goldMat);
      tie.rotation.x = Math.PI / 2;
      tie.position.y = y;
      group.add(tie);
    });
  } else if (type === 'pillar-futuristic') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.24, 6), darkMat);
    base.position.y = 0.12;
    group.add(base);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 2.85, 6), primaryMat);
    spire.position.y = 1.66;
    spire.castShadow = true;
    group.add(spire);

    [0.9, 1.75, 2.6].forEach((y, i) => {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.28 - i * 0.03, 0.03, 8, 20),
        glowMat
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.y = y;
      group.add(halo);
      emissiveMeshes.push(halo);
    });
  } else if (type === 'roof-traditional') {
    // Aatchala double-tiered Bengali curved roof
    const lower = new THREE.Mesh(new THREE.ConeGeometry(2.85, 1.15, 4), primaryMat);
    lower.rotation.y = Math.PI / 4;
    lower.position.y = 3.75;
    lower.castShadow = true;
    group.add(lower);

    const eave = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.1, 4.15), goldMat);
    eave.position.y = 3.2;
    group.add(eave);

    const upper = new THREE.Mesh(new THREE.ConeGeometry(1.65, 0.95, 4), ivoryMat);
    upper.rotation.y = Math.PI / 4;
    upper.position.y = 4.6;
    upper.castShadow = true;
    group.add(upper);

    const kalash = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, 0.55, 12), goldMat);
    kalash.position.y = 5.3;
    group.add(kalash);
  } else if (type === 'roof-village') {
    const strawMat = makeMat('#c4964c', { roughness: 0.85 });
    const thatch = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.35, 4), strawMat);
    thatch.rotation.y = Math.PI / 4;
    thatch.position.y = 3.85;
    thatch.castShadow = true;
    group.add(thatch);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.08, 4.15), primaryMat);
    trim.position.y = 3.2;
    group.add(trim);

    const pot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), primaryMat);
    pot.position.y = 4.62;
    group.add(pot);
  } else if (type === 'roof-futuristic') {
    const dome = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.15, 1),
      makeMat(pal.primary, { roughness: 0.25, metalness: 0.6, transparent: true, opacity: 0.72 })
    );
    dome.scale.set(1.15, 0.58, 1.15);
    dome.position.y = 3.55;
    group.add(dome);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.07, 8, 32), glowMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 3.38;
    group.add(ring);
    emissiveMeshes.push(ring);

    const apex = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
    apex.position.y = 4.9;
    group.add(apex);
  } else if (type === 'light-lantern') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.75, 8), goldMat);
    pole.position.y = 1.375;
    pole.castShadow = true;
    group.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.05), goldMat);
    arm.position.set(0.2, 2.72, 0);
    group.add(arm);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 12), primaryMat);
    cap.position.set(0.4, 2.48, 0);
    group.add(cap);

    const lanternBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), glowMat);
    lanternBody.scale.set(1, 1.35, 1);
    lanternBody.position.set(0.4, 2.2, 0);
    group.add(lanternBody);
    emissiveMeshes.push(lanternBody);
  } else if (type === 'light-fairy') {
    [-1.2, 1.2].forEach((x) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.5, 8), goldMat);
      post.position.set(x, 1.25, 0);
      group.add(post);
    });

    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.2, 2.45, 0),
      new THREE.Vector3(0, 1.9, 0),
      new THREE.Vector3(1.2, 2.45, 0)
    );
    const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.018, 6, false), darkMat);
    group.add(wire);

    for (let i = 1; i <= 7; i++) {
      const pt = curve.getPoint(i / 8);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), glowMat);
      bulb.position.copy(pt);
      bulb.position.y -= 0.05;
      group.add(bulb);
      emissiveMeshes.push(bulb);
    }
  } else if (type === 'light-deepa') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 0.25, 12), goldMat);
    base.position.y = 0.125;
    base.castShadow = true;
    group.add(base);

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.35, 10), goldMat);
    stem.position.y = 0.9;
    stem.castShadow = true;
    group.add(stem);

    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.15, 0.1, 12), goldMat);
    plate.position.y = 1.62;
    group.add(plate);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 8), glowMat);
      flame.position.set(Math.cos(a) * 0.22, 1.75, Math.sin(a) * 0.22);
      group.add(flame);
      emissiveMeshes.push(flame);
    }
  }

  group.userData = {
    type,
    paletteId,
    emissiveMeshes,
  };

  return group;
}
