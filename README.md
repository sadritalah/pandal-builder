# Pandal Builder

An interactive 3D Durga Puja pandal architecture studio built as a static web application with **Three.js**, **GSAP**, and **Vite**. All 3D architectural models, sanctum details, and alpona courtyard textures are generated procedurally in code.

## Features

- **Lit Hero Showcase**: Opens on an illuminated night pandal with a permanent *Vedi* & *Chalchitra* sanctum backdrop, floating sky lanterns, cursor-driven spotlight, subtle camera parallax, and a glowing lantern-spark pointer trail.
- **Interactive 3D Studio**:
  - **Place, Select, Rotate & Delete**: Snap pieces onto a `1.5`-unit courtyard grid with a springy GSAP elastic bounce, rotate in `45°` steps, or remove pieces.
  - **Undo History**: Step backward through placements, rotations, deletions, and theme switches via the Undo button or `Ctrl+Z` / `Cmd+Z`.
- **12 Procedural Architectural Pieces**:
  - **Arches**: *Sabeki Cusped Arch*, *Bamboo Toran*, *Naba-Alok Portal*
  - **Pillars**: *Carved Stambha*, *Bundled Bamboo Post*, *Prism Spire*
  - **Roofs**: *Aatchala Canopy*, *Thatched Chala*, *Lattice Dome*
  - **Lights**: *Brass Fanush Lantern*, *Fairy Light Swag*, *Deepa Stambha*
- **3 Starter Themes**: Switch between **Traditional** (*Sabeki Dalan Mandap*), **Village** (*Gram Bangla Chala*), and **Futuristic** (*Naba-Alok Pavilion*).
- **5 Colour Palettes**: *Sindoor & Gold*, *Royal Ivory & Brass*, *Terracotta & Ochre*, *Midnight & Gold*, and *Temple Green & Red*.
- **Day & Night View**: Smoothly transitions sky/fog tones, directional sunlight vs. moonlight, spotlight intensity, and emissive lantern glow.
- **Save & Share**:
  - Saves custom layouts, pandal name, palette, and time-of-day state locally in `localStorage`.
  - Exports a `1200×630` PNG **Share Card** combining a 3D snapshot with festival typography.
- **Accessibility & Resilience**:
  - Supports both mouse and touch interactions.
  - Respects `prefers-reduced-motion` (disables pointer trail particles, camera parallax, and bounce/transition animations).
  - Includes a lotus loading screen and an interactive 2D SVG fallback when WebGL is unavailable.

## Tech Stack

- **Build Tool**: [Vite](https://vite.dev/) (`vite`)
- **3D Engine**: [Three.js](https://threejs.org/) (`three`)
- **Animation**: [GSAP](https://gsap.com/) (`gsap`)
- **Frontend**: Vanilla HTML, CSS, and ES Modules (no backend, no external `.glb`/`.gltf` assets)

## Project Structure

```text
pandal-builder/
├── index.html                  # App shell, loading screen, Hero & Studio HUD, 2D fallback container
├── package.json                # Dependencies and npm scripts
├── vite.config.js              # Vite config with Three.js & GSAP manual chunk splitting
└── src/
    ├── main.js                 # App bootstrap, UI state, localStorage persistence, keyboard shortcuts
    ├── style.css               # Crimson, gold, and ivory theme styling + responsive & reduced-motion rules
    ├── data/
    │   └── catalog.js          # Colour palettes, 12 piece definitions, and 3 starter theme layouts
    ├── three/
    │   ├── PandalModels.js     # Procedural 3D geometry builders, sanctum backdrop, and alpona canvas texture
    │   └── PandalScene.js      # Three.js scene, OrbitControls, raycasting, grid snap, Day/Night & undo
    ├── effects/
    │   └── LanternTrail.js     # 2D canvas pointer lantern-spark trail
    └── ui/
        ├── ShareCard.js        # 1200x630 PNG festival share card generator
        └── Fallback2D.js       # Interactive 2D SVG preview when WebGL is unsupported
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended) and `npm`

### Install & Run Locally

```bash
# Install dependencies
npm install

# Start the development server
npm run dev
```

### Build for Production

```bash
# Build static files into dist/
npm run build

# Preview the production build locally
npm run preview
```

The production bundle in `dist/` is 100% static and can be hosted on any static host (GitHub Pages, Netlify, Vercel, Cloudflare Pages, or Embarko).
