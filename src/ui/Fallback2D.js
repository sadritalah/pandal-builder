import { downloadShareCard } from './ShareCard.js';

export function initWebGLFallback(container) {
  container.hidden = false;

  const svg = document.getElementById('fallback-svg');
  const dayNightBtn = document.getElementById('fallback-daynight');
  const shareBtn = document.getElementById('fallback-share');
  const themeButtons = document.querySelectorAll('[data-fallback-theme]');

  let currentTheme = 'traditional';
  let isDay = false;

  const themeColors = {
    traditional: { primary: '#9e1b22', accent: '#d4af37', roof: '#7a1218', label: 'Traditional' },
    village: { primary: '#b34725', accent: '#d99b26', roof: '#8f6430', label: 'Village' },
    futuristic: { primary: '#1d2b53', accent: '#e5b94c', roof: '#2c4178', label: 'Futuristic' },
  };

  function render() {
    const t = themeColors[currentTheme];
    const sky = isDay ? '#e8d5b7' : '#13050a';
    const ground = isDay ? '#732125' : '#2a070b';
    const glow = isDay ? 'rgba(255,210,120,0.25)' : 'rgba(255,206,96,0.9)';

    svg.innerHTML = `
      <rect width="800" height="460" fill="${sky}" />
      <rect y="360" width="800" height="100" fill="${ground}" />
      <ellipse cx="400" cy="368" rx="260" ry="26" fill="none" stroke="#d4af37" stroke-opacity="0.45" stroke-width="2" />
      <!-- Roof -->
      <polygon points="400,72 190,190 610,190" fill="${t.roof}" stroke="${t.accent}" stroke-width="3" />
      <polygon points="400,42 290,115 510,115" fill="${t.primary}" stroke="${t.accent}" stroke-width="2.5" />
      <!-- Pillars -->
      <rect x="220" y="190" width="28" height="170" fill="#f5ebd9" stroke="${t.accent}" stroke-width="2" />
      <rect x="552" y="190" width="28" height="170" fill="#f5ebd9" stroke="${t.accent}" stroke-width="2" />
      <!-- Central Arch & Sanctum -->
      <path d="M 290 360 L 290 235 A 110 95 0 0 1 510 235 L 510 360" fill="none" stroke="${t.primary}" stroke-width="18" />
      <path d="M 290 360 L 290 235 A 110 95 0 0 1 510 235 L 510 360" fill="none" stroke="${t.accent}" stroke-width="3" />
      <rect x="340" y="330" width="120" height="30" fill="${t.primary}" stroke="${t.accent}" stroke-width="2" />
      <circle cx="400" cy="275" r="36" fill="none" stroke="${t.accent}" stroke-width="3" />
      <!-- Lanterns -->
      <circle cx="265" cy="212" r="11" fill="${glow}" />
      <circle cx="535" cy="212" r="11" fill="${glow}" />
      <circle cx="400" cy="182" r="9" fill="${glow}" />
    `;
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentTheme = btn.dataset.fallbackTheme;
      themeButtons.forEach((b) => b.classList.toggle('active', b === btn));
      render();
    });
  });

  dayNightBtn.addEventListener('click', () => {
    isDay = !isDay;
    render();
  });

  shareBtn.addEventListener('click', async () => {
    const svgData = new XMLSerializer().serializeToString(svg);
    const svgUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgData)}`;
    await downloadShareCard({
      snapshotDataUrl: svgUrl,
      pandalName: 'Sharadiya Mandap',
      themeLabel: themeColors[currentTheme].label,
      isDay,
      pieceCount: 12,
    });
  });

  render();
}
