import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import gsap from 'gsap';
import {
  createAlponaTexture,
  createPieceMesh,
  createSanctumBackdrop,
} from './PandalModels.js';
import { GRID_HALF_EXTENT, GRID_SIZE, STARTER_THEMES } from '../data/catalog.js';

export class PandalScene {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.onSelectionChange = options.onSelectionChange || (() => {});
    this.onHistoryChange = options.onHistoryChange || (() => {});
    this.onPlacePiece = options.onPlacePiece || (() => {});

    this.mode = 'hero'; // 'hero' | 'studio'
    this.isDay = false;
    this.currentThemeId = 'traditional';
    this.currentPaletteId = 'sindoor-gold';

    this.placedPieces = []; // [{ id, type, x, z, rot, paletteId, mesh }]
    this.undoStack = [];
    this.selectedPiece = null;
    this.placementSpec = null; // { type, paletteId }
    this.ghostMesh = null;

    this.pointerNDC = new THREE.Vector2(0, 0);
    this.pointerDownPos = { x: 0, y: 0 };
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.clock = new THREE.Clock();
    this.rafId = null;

    this._initRenderer();
    this._initScene();
    this._initLights();
    this._initEnvironment();
    this._initControls();
    this._initSelectionRing();
    this._bindEvents();

    this.loadTheme('traditional', { recordUndo: false, animate: false });
    this._animate();
  }

  _initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.nightColor = new THREE.Color('#100409');
    this.dayColor = new THREE.Color('#e6d2b5');
    this.scene.background = this.nightColor.clone();
    this.scene.fog = new THREE.FogExp2(this.nightColor.getHex(), 0.022);

    this.camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      120
    );
    this.heroCamPos = new THREE.Vector3(0, 5.2, 13.8);
    this.heroTarget = new THREE.Vector3(0, 1.8, -0.8);
    this.camera.position.copy(this.heroCamPos);
  }

  _initLights() {
    this.hemiLight = new THREE.HemisphereLight('#ffdca8', '#2a080d', 0.48);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight('#b9c8ff', 0.65);
    this.dirLight.position.set(8, 14, 9);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 40;
    const d = 12;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.scene.add(this.dirLight);

    // Warm Sanctum Fill Light
    this.sanctumLight = new THREE.PointLight('#ffae42', 10, 14, 1.6);
    this.sanctumLight.position.set(0, 2.8, -2.2);
    this.scene.add(this.sanctumLight);

    // Cursor-driven Spotlight
    this.cursorSpot = new THREE.SpotLight('#ffd88a', 42, 34, Math.PI / 5.2, 0.58, 1.15);
    this.cursorSpot.position.set(0, 11, 7);
    this.cursorSpot.target.position.set(0, 0, 0);
    this.scene.add(this.cursorSpot);
    this.scene.add(this.cursorSpot.target);
  }

  _initEnvironment() {
    // Alpona Courtyard Floor
    const alponaTex = createAlponaTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: alponaTex,
      roughness: 0.78,
      metalness: 0.08,
    });
    this.floor = new THREE.Mesh(new THREE.CircleGeometry(16, 64), floorMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    // Outer ground apron
    const outerGround = new THREE.Mesh(
      new THREE.RingGeometry(16, 48, 64),
      new THREE.MeshStandardMaterial({ color: '#170609', roughness: 0.95 })
    );
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.02;
    this.scene.add(outerGround);

    // Permanent Sanctum Vedi Backdrop
    this.sanctum = createSanctumBackdrop();
    this.sanctum.position.set(0, 0, -3.6);
    this.scene.add(this.sanctum);

    // Container for user & theme pieces
    this.piecesGroup = new THREE.Group();
    this.scene.add(this.piecesGroup);

    // Floating night sky lanterns / warm stars
    const starCount = 110;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 10 + Math.random() * 22;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = 4.5 + Math.random() * 14;
      positions[i * 3 + 2] = Math.sin(angle) * radius - 4;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.skyLanternMat = new THREE.PointsMaterial({
      color: '#ffd77a',
      size: 0.24,
      transparent: true,
      opacity: 0.85,
    });
    this.skyLanterns = new THREE.Points(starGeo, this.skyLanternMat);
    this.scene.add(this.skyLanterns);
  }

  _initControls() {
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.target.copy(this.heroTarget);
    this.controls.minDistance = 5.5;
    this.controls.maxDistance = 24;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04;
    this.controls.enablePan = true;
    this.controls.update();
  }

  _initSelectionRing() {
    this.selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.15, 32),
      new THREE.MeshBasicMaterial({
        color: '#f4d67c',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
    );
    this.selectionRing.rotation.x = -Math.PI / 2;
    this.selectionRing.position.y = 0.03;
    this.selectionRing.visible = false;
    this.scene.add(this.selectionRing);
  }

  _bindEvents() {
    this._onResize = () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    };

    this._onPointerMove = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      this._updateCursorSpotlight();
      if (this.placementSpec && this.ghostMesh) {
        this._updateGhostPosition();
      }
    };

    this._onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    this._onPointerUp = (e) => {
      if (this.mode !== 'studio') return;
      const dist = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (dist > 6) return; // Ignore camera drag gestures

      const rect = this.canvas.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (this.placementSpec) {
        this._commitGhostPlacement();
      } else {
        this._pickExistingPiece();
      }
    };

    window.addEventListener('resize', this._onResize);
    this.canvas.addEventListener('pointermove', this._onPointerMove);
    this.canvas.addEventListener('pointerdown', this._onPointerDown);
    this.canvas.addEventListener('pointerup', this._onPointerUp);
  }

  _updateCursorSpotlight() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      hit.x = THREE.MathUtils.clamp(hit.x, -9, 9);
      hit.z = THREE.MathUtils.clamp(hit.z, -9, 9);
      if (this.reducedMotion) {
        this.cursorSpot.target.position.set(hit.x, 0, hit.z);
      } else {
        gsap.to(this.cursorSpot.target.position, {
          x: hit.x,
          z: hit.z,
          duration: 0.45,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }
    }
  }

  _snapToGrid(val) {
    return THREE.MathUtils.clamp(
      Math.round(val / GRID_SIZE) * GRID_SIZE,
      -GRID_HALF_EXTENT,
      GRID_HALF_EXTENT
    );
  }

  _updateGhostPosition() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      const gx = this._snapToGrid(hit.x);
      const gz = this._snapToGrid(hit.z);
      this.ghostMesh.position.set(gx, 0, gz);
      this.ghostMesh.visible = true;
    }
  }

  _commitGhostPlacement() {
    if (!this.placementSpec || !this.ghostMesh) return;
    const { x, z } = this.ghostMesh.position;
    const rot = this.ghostMesh.rotation.y;
    const { type, paletteId } = this.placementSpec;

    this._pushUndo();
    const piece = this._addPieceToScene({ type, x, z, rot, paletteId }, true);
    this._selectPiece(piece);
    this.onPlacePiece(piece);
  }

  _pickExistingPiece() {
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObjects(this.piecesGroup.children, true);
    if (hits.length === 0) {
      this._selectPiece(null);
      return;
    }

    let obj = hits[0].object;
    while (obj && obj.parent !== this.piecesGroup) {
      obj = obj.parent;
    }
    const found = this.placedPieces.find((p) => p.mesh === obj) || null;
    this._selectPiece(found);
  }

  _selectPiece(piece) {
    this.selectedPiece = piece;
    if (piece) {
      this.selectionRing.position.set(piece.x, 0.03, piece.z);
      this.selectionRing.visible = true;
    } else {
      this.selectionRing.visible = false;
    }
    this.onSelectionChange(piece);
  }

  _addPieceToScene(spec, animateBounce = true) {
    const mesh = createPieceMesh(spec.type, spec.paletteId);
    mesh.position.set(spec.x, 0, spec.z);
    mesh.rotation.y = spec.rot || 0;
    this._applyEmissiveForTimeOfDay(mesh, this.isDay ? 0.25 : 1.75);
    this.piecesGroup.add(mesh);

    const record = {
      id: `${spec.type}-${Math.random().toString(36).slice(2, 8)}`,
      type: spec.type,
      x: spec.x,
      z: spec.z,
      rot: spec.rot || 0,
      paletteId: spec.paletteId,
      mesh,
    };
    this.placedPieces.push(record);

    if (animateBounce && !this.reducedMotion) {
      mesh.scale.set(0.01, 0.01, 0.01);
      gsap.to(mesh.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.65,
        ease: 'elastic.out(1, 0.55)',
      });
    }

    return record;
  }

  _applyEmissiveForTimeOfDay(mesh, intensity) {
    const list = mesh.userData?.emissiveMeshes || [];
    list.forEach((m) => {
      if (m.material) {
        m.material.emissiveIntensity = intensity;
      }
    });
  }

  _pushUndo() {
    const snapshot = this.serializePieces();
    this.undoStack.push(snapshot);
    if (this.undoStack.length > 30) this.undoStack.shift();
    this.onHistoryChange(this.undoStack.length);
  }

  serializePieces() {
    return this.placedPieces.map(({ type, x, z, rot, paletteId }) => ({
      type,
      x,
      z,
      rot,
      paletteId,
    }));
  }

  clearPieces() {
    this.placedPieces.forEach((p) => this.piecesGroup.remove(p.mesh));
    this.placedPieces = [];
    this._selectPiece(null);
  }

  restoreLayout(pieces, { animate = false } = {}) {
    this.clearPieces();
    pieces.forEach((spec) => this._addPieceToScene(spec, animate));
  }

  loadTheme(themeId, { recordUndo = true, animate = true } = {}) {
    const theme = STARTER_THEMES[themeId] || STARTER_THEMES.traditional;
    if (recordUndo) this._pushUndo();
    this.currentThemeId = theme.id;
    this.currentPaletteId = theme.paletteId;
    this.restoreLayout(theme.pieces, { animate });
    return theme;
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'hero') {
      this.setPlacementMode(null);
      this._selectPiece(null);
      this._animateCamera(this.heroCamPos, this.heroTarget);
    } else {
      this._animateCamera(new THREE.Vector3(0, 8.2, 13.5), new THREE.Vector3(0, 1.2, 0));
    }
  }

  _animateCamera(pos, target) {
    if (this.reducedMotion) {
      this.camera.position.copy(pos);
      this.controls.target.copy(target);
      this.controls.update();
      return;
    }
    gsap.to(this.camera.position, {
      x: pos.x,
      y: pos.y,
      z: pos.z,
      duration: 0.9,
      ease: 'power3.inOut',
    });
    gsap.to(this.controls.target, {
      x: target.x,
      y: target.y,
      z: target.z,
      duration: 0.9,
      ease: 'power3.inOut',
    });
  }

  setPlacementMode(type, paletteId = this.currentPaletteId) {
    if (this.ghostMesh) {
      this.scene.remove(this.ghostMesh);
      this.ghostMesh = null;
    }

    if (!type) {
      this.placementSpec = null;
      return;
    }

    this._selectPiece(null);
    this.placementSpec = { type, paletteId };
    this.ghostMesh = createPieceMesh(type, paletteId);
    this.ghostMesh.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material = child.material.clone();
        child.material.transparent = true;
        child.material.opacity = 0.55;
      }
    });
    this.ghostMesh.position.set(0, 0, 3);
    this.scene.add(this.ghostMesh);
  }

  updateGhostRotation(deltaRad) {
    if (this.ghostMesh) {
      this.ghostMesh.rotation.y += deltaRad;
    }
  }

  setPalette(paletteId) {
    this.currentPaletteId = paletteId;
    if (this.placementSpec) {
      const rot = this.ghostMesh ? this.ghostMesh.rotation.y : 0;
      this.setPlacementMode(this.placementSpec.type, paletteId);
      if (this.ghostMesh) this.ghostMesh.rotation.y = rot;
    } else if (this.selectedPiece) {
      this._pushUndo();
      const { type, x, z, rot } = this.selectedPiece;
      this.deleteSelected({ recordUndo: false });
      const updated = this._addPieceToScene({ type, x, z, rot, paletteId }, true);
      this._selectPiece(updated);
    }
  }

  rotateSelected(deltaRad) {
    if (this.placementSpec && this.ghostMesh) {
      this.updateGhostRotation(deltaRad);
      return;
    }
    if (!this.selectedPiece) return;
    this._pushUndo();
    this.selectedPiece.rot += deltaRad;
    if (this.reducedMotion) {
      this.selectedPiece.mesh.rotation.y = this.selectedPiece.rot;
    } else {
      gsap.to(this.selectedPiece.mesh.rotation, {
        y: this.selectedPiece.rot,
        duration: 0.35,
        ease: 'back.out(1.7)',
      });
    }
  }

  deleteSelected({ recordUndo = true } = {}) {
    if (!this.selectedPiece) return;
    if (recordUndo) this._pushUndo();
    const target = this.selectedPiece;
    this.placedPieces = this.placedPieces.filter((p) => p.id !== target.id);
    this.piecesGroup.remove(target.mesh);
    this._selectPiece(null);
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const prev = this.undoStack.pop();
    this.restoreLayout(prev, { animate: false });
    this.onHistoryChange(this.undoStack.length);
    return true;
  }

  setDayMode(isDay) {
    this.isDay = isDay;
    const targetBg = isDay ? this.dayColor : this.nightColor;
    const dur = this.reducedMotion ? 0.01 : 0.85;

    gsap.to(this.scene.background, {
      r: targetBg.r,
      g: targetBg.g,
      b: targetBg.b,
      duration: dur,
    });
    gsap.to(this.scene.fog.color, {
      r: targetBg.r,
      g: targetBg.g,
      b: targetBg.b,
      duration: dur,
    });
    gsap.to(this.hemiLight, { intensity: isDay ? 1.35 : 0.48, duration: dur });
    gsap.to(this.dirLight, { intensity: isDay ? 1.85 : 0.65, duration: dur });
    gsap.to(this.cursorSpot, { intensity: isDay ? 10 : 42, duration: dur });
    gsap.to(this.sanctumLight, { intensity: isDay ? 3 : 10, duration: dur });
    gsap.to(this.skyLanternMat, { opacity: isDay ? 0 : 0.85, duration: dur });

    const emissiveVal = isDay ? 0.25 : 1.75;
    this.placedPieces.forEach((p) => this._applyEmissiveForTimeOfDay(p.mesh, emissiveVal));
  }

  setReducedMotion(flag) {
    this.reducedMotion = flag;
  }

  captureSnapshot() {
    const prevRing = this.selectionRing.visible;
    const prevGhost = this.ghostMesh ? this.ghostMesh.visible : false;
    this.selectionRing.visible = false;
    if (this.ghostMesh) this.ghostMesh.visible = false;

    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.canvas.toDataURL('image/png');

    this.selectionRing.visible = prevRing;
    if (this.ghostMesh) this.ghostMesh.visible = prevGhost;
    return dataUrl;
  }

  _animate() {
    this.rafId = requestAnimationFrame(() => this._animate());
    const t = this.clock.getElapsedTime();

    // Subtle Hero camera parallax from cursor
    if (this.mode === 'hero' && !this.reducedMotion) {
      const targetX = this.heroCamPos.x + this.pointerNDC.x * 1.1;
      const targetY = this.heroCamPos.y + this.pointerNDC.y * 0.45;
      this.camera.position.x += (targetX - this.camera.position.x) * 0.04;
      this.camera.position.y += (targetY - this.camera.position.y) * 0.04;
    }

    // Gentle festive diya/lantern shimmer at night
    if (!this.isDay && !this.reducedMotion) {
      this.sanctumLight.intensity = 9.5 + Math.sin(t * 4.2) * 0.9;
      this.skyLanterns.rotation.y = t * 0.015;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this._onResize);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
