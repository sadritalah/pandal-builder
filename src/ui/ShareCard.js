function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function downloadShareCard({
  snapshotDataUrl,
  pandalName = 'Sharadiya Mandap',
  themeLabel = 'Traditional',
  isDay = false,
  pieceCount = 0,
}) {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Rich crimson-maroon background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#3a070c');
  bgGrad.addColorStop(0.5, '#5e0c14');
  bgGrad.addColorStop(1, '#230407');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer & inner gold borders
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  ctx.strokeStyle = 'rgba(244, 214, 124, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Left: Pandal Snapshot Frame
  const frameX = 52;
  const frameY = 54;
  const frameW = 700;
  const frameH = 522;

  ctx.fillStyle = '#120305';
  ctx.fillRect(frameX, frameY, frameW, frameH);

  if (snapshotDataUrl) {
    try {
      const img = await loadImage(snapshotDataUrl);
      const scale = Math.max(frameW / img.width, frameH / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = frameX + (frameW - dw) / 2;
      const dy = frameY + (frameH - dh) / 2;

      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX, frameY, frameW, frameH);
      ctx.clip();
      ctx.drawImage(img, dx, dy, dw, dh);
      ctx.restore();
    } catch {
      // Fallback gradient if image fails
    }
  }

  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(frameX, frameY, frameW, frameH);

  // Right: Festival Typography & Details
  const infoX = 788;
  ctx.fillStyle = '#f4d67c';
  ctx.font = '600 18px Georgia, serif';
  ctx.fillText('SHUBHO SHARADIYA', infoX, 118);

  ctx.fillStyle = '#fbf6ec';
  ctx.font = '700 40px Georgia, serif';
  const words = pandalName.trim().split(/\s+/);
  let line = '';
  let y = 176;
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > 350) {
      ctx.fillText(line, infoX, y);
      line = word;
      y += 48;
    } else {
      line = test;
    }
  });
  if (line) ctx.fillText(line, infoX, y);

  // Divider
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(infoX, y + 32);
  ctx.lineTo(1135, y + 32);
  ctx.stroke();

  // Metadata Pills
  ctx.fillStyle = 'rgba(251, 246, 236, 0.85)';
  ctx.font = '500 21px system-ui, sans-serif';
  ctx.fillText(`Theme: ${themeLabel}`, infoX, y + 82);
  ctx.fillText(`Atmosphere: ${isDay ? 'Autumn Day' : 'Lit Night'}`, infoX, y + 120);
  ctx.fillText(`Architectural Pieces: ${pieceCount}`, infoX, y + 158);

  // Footer Brand
  ctx.fillStyle = '#d4af37';
  ctx.font = '600 20px Georgia, serif';
  ctx.fillText('Pandal Builder • 3D Studio', infoX, 552);

  const link = document.createElement('a');
  const safeName = (pandalName || 'pandal').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `${safeName}-share-card.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
