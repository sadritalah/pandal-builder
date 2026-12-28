export class LanternTrail {
  constructor(canvas, reducedMotion = false) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.reducedMotion = reducedMotion;
    this.particles = [];
    this.lastSpawn = 0;
    this.rafId = null;

    this.resize = this.resize.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.tick = this.tick.bind(this);

    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.rafId = requestAnimationFrame(this.tick);
  }

  setReducedMotion(flag) {
    this.reducedMotion = flag;
    if (flag) {
      this.particles.length = 0;
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = window.innerWidth * dpr;
    this.canvas.height = window.innerHeight * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  onPointerMove(e) {
    if (this.reducedMotion) return;
    const now = performance.now();
    if (now - this.lastSpawn < 24) return;
    this.lastSpawn = now;

    const colors = ['#ffd875', '#ffab4c', '#ff6e40', '#fff0b8'];
    for (let i = 0; i < 2; i++) {
      this.particles.push({
        x: e.clientX + (Math.random() - 0.5) * 10,
        y: e.clientY + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.65,
        vy: -0.4 - Math.random() * 0.9,
        radius: 2.5 + Math.random() * 3.5,
        alpha: 0.9,
        decay: 0.02 + Math.random() * 0.015,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }

    if (this.particles.length > 65) {
      this.particles.splice(0, this.particles.length - 65);
    }
  }

  tick() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    if (!this.reducedMotion && this.particles.length > 0) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          this.particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 3);
        grad.addColorStop(0, p.color);
        grad.addColorStop(0.45, p.color);
        grad.addColorStop(1, 'rgba(255, 180, 70, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    this.rafId = requestAnimationFrame(this.tick);
  }

  destroy() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.onPointerMove);
  }
}
