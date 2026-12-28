import gsap from 'gsap';
import { PALETTES, PIECE_CATALOG, STARTER_THEMES } from './data/catalog.js';
import { LanternTrail } from './effects/LanternTrail.js';
import { PandalScene } from './three/PandalScene.js';
import { downloadShareCard } from './ui/ShareCard.js';
import { initWebGLFallback } from './ui/Fallback2D.js';

const STORAGE_KEY = 'pandal-builder-save-v1';

function hasWebGLSupport() {
  try {
    const testCanvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (testCanvas.getContext('webgl2') || testCanvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.hidden = false;
  gsap.killTweensOf(toast);
  gsap.fromTo(
    toast,
    { opacity: 0, y: -8 },
    { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' }
  );
  gsap.to(toast, {
    opacity: 0,
    delay: 2.2,
    duration: 0.35,
    onComplete: () => {
      toast.hidden = true;
    },
  });
}

function dismissLoadingScreen(reducedMotion) {
  const screen = document.getElementById('loading-screen');
  const fill = document.getElementById('loading-bar-fill');
  const status = document.getElementById('loading-status');

  fill.style.width = '100%';
  status.textContent = 'Mandap illuminated';

  const delay = reducedMotion ? 0.05 : 0.45;
  if (reducedMotion) {
    setTimeout(() => {
      screen.hidden = true;
    }, 60);
  } else {
    gsap.to(screen, {
      opacity: 0,
      duration: 0.55,
      delay,
      ease: 'power2.out',
      onComplete: () => {
        screen.hidden = true;
      },
    });
  }
}

function bootstrap() {
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = motionQuery.matches;

  const loadingFill = document.getElementById('loading-bar-fill');
  loadingFill.style.width = '45%';

  if (!hasWebGLSupport()) {
    document.getElementById('app-viewport').hidden = true;
    initWebGLFallback(document.getElementById('webgl-fallback'));
    dismissLoadingScreen(reducedMotion);
    return;
  }

  const pandalCanvas = document.getElementById('pandal-canvas');
  const trailCanvas = document.getElementById('trail-canvas');
  const trail = new LanternTrail(trailCanvas, reducedMotion);

  const heroOverlay = document.getElementById('hero-overlay');
  const studioUI = document.getElementById('studio-ui');
  const enterStudioBtn = document.getElementById('enter-studio-btn');
  const backHeroBtn = document.getElementById('back-hero-btn');
  const heroDayNightBtn = document.getElementById('hero-daynight-btn');
  const heroDayNightLabel = document.getElementById('hero-daynight-label');

  const pandalNameInput = document.getElementById('pandal-name-input');
  const dayNightBtn = document.getElementById('daynight-btn');
  const dayNightIcon = document.getElementById('daynight-icon');
  const dayNightText = document.getElementById('daynight-text');
  const undoBtn = document.getElementById('undo-btn');
  const saveBtn = document.getElementById('save-btn');
  const shareBtn = document.getElementById('share-btn');

  const actionPill = document.getElementById('action-pill');
  const actionPillLabel = document.getElementById('action-pill-label');
  const rotateLeftBtn = document.getElementById('rotate-left-btn');
  const rotateRightBtn = document.getElementById('rotate-right-btn');
  const deletePieceBtn = document.getElementById('delete-piece-btn');
  const cancelModeBtn = document.getElementById('cancel-mode-btn');

  const pieceListEl = document.getElementById('piece-list');
  const paletteSwatchesEl = document.getElementById('palette-swatches');
  const categoryTabs = document.querySelectorAll('.cat-tab');
  const themeChips = document.querySelectorAll('.theme-chip');

  let activeCategory = 'arch';
  let activePieceType = null;
  let activePaletteId = 'sindoor-gold';

  const scene = new PandalScene(pandalCanvas, {
    reducedMotion,
    onHistoryChange: (len) => {
      undoBtn.disabled = len === 0;
    },
    onSelectionChange: (piece) => {
      updateActionPill(piece);
    },
    onPlacePiece: () => {
      showToast('Piece placed on courtyard');
    },
  });

  loadingFill.style.width = '82%';

  function updateActionPill(selectedPiece) {
    if (activePieceType) {
      const item = PIECE_CATALOG.find((p) => p.id === activePieceType);
      actionPillLabel.textContent = `Tap courtyard to place: ${item?.name || 'Piece'}`;
      deletePieceBtn.hidden = true;
      actionPill.hidden = false;
    } else if (selectedPiece) {
      const item = PIECE_CATALOG.find((p) => p.id === selectedPiece.type);
      actionPillLabel.textContent = `Selected: ${item?.name || 'Piece'}`;
      deletePieceBtn.hidden = false;
      actionPill.hidden = false;
    } else {
      actionPill.hidden = true;
    }
  }

  function renderPaletteSwatches() {
    paletteSwatchesEl.innerHTML = '';
    PALETTES.forEach((pal) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `swatch-btn ${pal.id === activePaletteId ? 'active' : ''}`;
      btn.style.background = `linear-gradient(135deg, ${pal.primary} 55%, ${pal.secondary} 55%)`;
      btn.title = pal.name;
      btn.setAttribute('aria-label', pal.name);
      btn.addEventListener('click', () => {
        activePaletteId = pal.id;
        scene.setPalette(pal.id);
        renderPaletteSwatches();
      });
      paletteSwatchesEl.appendChild(btn);
    });
  }

  function renderPieceCatalog() {
    pieceListEl.innerHTML = '';
    const items = PIECE_CATALOG.filter((p) => p.category === activeCategory);
    items.forEach((item) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `piece-card ${activePieceType === item.id ? 'active' : ''}`;
      card.innerHTML = `
        <span class="piece-icon" aria-hidden="true">${item.icon}</span>
        <span class="piece-meta">
          <span class="piece-name">${item.name}</span>
          <span class="piece-sub">${item.subtitle}</span>
        </span>
      `;
      card.addEventListener('click', () => {
        if (activePieceType === item.id) {
          activePieceType = null;
          scene.setPlacementMode(null);
        } else {
          activePieceType = item.id;
          scene.setPlacementMode(item.id, activePaletteId);
        }
        renderPieceCatalog();
        updateActionPill(scene.selectedPiece);
      });
      pieceListEl.appendChild(card);
    });
  }

  function syncThemeChips(themeId) {
    themeChips.forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.theme === themeId);
    });
  }

  function syncDayNightLabels(isDay) {
    dayNightIcon.textContent = isDay ? '☾' : '☀';
    dayNightText.textContent = isDay ? 'Night' : 'Day';
    heroDayNightLabel.textContent = isDay ? 'Switch to Night View' : 'Switch to Day View';
  }

  function enterStudio() {
    heroOverlay.hidden = true;
    studioUI.hidden = false;
    scene.setMode('studio');
  }

  function enterHero() {
    activePieceType = null;
    scene.setPlacementMode(null);
    renderPieceCatalog();
    updateActionPill(null);
    studioUI.hidden = true;
    heroOverlay.hidden = false;
    scene.setMode('hero');
  }

  enterStudioBtn.addEventListener('click', enterStudio);
  backHeroBtn.addEventListener('click', enterHero);

  const toggleDayNight = () => {
    const next = !scene.isDay;
    scene.setDayMode(next);
    syncDayNightLabels(next);
  };
  dayNightBtn.addEventListener('click', toggleDayNight);
  heroDayNightBtn.addEventListener('click', toggleDayNight);

  themeChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const themeId = chip.dataset.theme;
      const theme = scene.loadTheme(themeId, {
        recordUndo: scene.mode === 'studio',
        animate: true,
      });
      activePaletteId = theme.paletteId;
      pandalNameInput.value = theme.title;
      syncThemeChips(themeId);
      renderPaletteSwatches();
      showToast(`Loaded ${theme.label} theme`);
    });
  });

  categoryTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      activeCategory = tab.dataset.category;
      categoryTabs.forEach((t) => {
        const isActive = t === tab;
        t.classList.toggle('active', isActive);
        t.setAttribute('aria-selected', String(isActive));
      });
      renderPieceCatalog();
    });
  });

  rotateLeftBtn.addEventListener('click', () => scene.rotateSelected(Math.PI / 4));
  rotateRightBtn.addEventListener('click', () => scene.rotateSelected(-Math.PI / 4));
  deletePieceBtn.addEventListener('click', () => {
    scene.deleteSelected();
    showToast('Piece removed');
  });
  cancelModeBtn.addEventListener('click', () => {
    activePieceType = null;
    scene.setPlacementMode(null);
    scene._selectPiece(null);
    renderPieceCatalog();
    updateActionPill(null);
  });

  undoBtn.addEventListener('click', () => {
    if (scene.undo()) {
      showToast('Undid last action');
    }
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      if (scene.undo()) showToast('Undid last action');
    } else if (e.key === 'Escape' && scene.mode === 'studio') {
      cancelModeBtn.click();
    }
  });

  saveBtn.addEventListener('click', () => {
    const payload = {
      name: pandalNameInput.value.trim() || 'Sharadiya Mandap',
      themeId: scene.currentThemeId,
      paletteId: activePaletteId,
      isDay: scene.isDay,
      pieces: scene.serializePieces(),
      savedAt: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    showToast('Design saved locally');
  });

  shareBtn.addEventListener('click', async () => {
    shareBtn.disabled = true;
    try {
      const snapshotDataUrl = scene.captureSnapshot();
      const themeObj = STARTER_THEMES[scene.currentThemeId];
      await downloadShareCard({
        snapshotDataUrl,
        pandalName: pandalNameInput.value.trim() || 'Sharadiya Mandap',
        themeLabel: themeObj ? themeObj.label : 'Custom',
        isDay: scene.isDay,
        pieceCount: scene.placedPieces.length,
      });
      showToast('Share card downloaded');
    } finally {
      shareBtn.disabled = false;
    }
  });

  motionQuery.addEventListener('change', (e) => {
    reducedMotion = e.matches;
    trail.setReducedMotion(reducedMotion);
    scene.setReducedMotion(reducedMotion);
  });

  // Restore saved design if available
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (Array.isArray(saved.pieces) && saved.pieces.length > 0) {
        scene.currentThemeId = saved.themeId || 'traditional';
        activePaletteId = saved.paletteId || 'sindoor-gold';
        pandalNameInput.value = saved.name || 'Sharadiya Mandap';
        scene.restoreLayout(saved.pieces, { animate: false });
        if (saved.isDay) {
          scene.setDayMode(true);
          syncDayNightLabels(true);
        }
        syncThemeChips(scene.currentThemeId);
      }
    }
  } catch {
    // Ignore malformed localStorage
  }

  renderPaletteSwatches();
  renderPieceCatalog();
  syncDayNightLabels(scene.isDay);
  dismissLoadingScreen(reducedMotion);
}

bootstrap();
