export class GalaxyBackground {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private animationId = 0;
  private angle = 0;

  private readonly stars: Array<{ x: number; y: number; size: number; alpha: number }> = [];

  constructor(container: HTMLElement) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "galaxy-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    container.prepend(this.canvas);

    const context = this.canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D context unavailable");
    this.ctx = context;

    for (let i = 0; i < 220; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 1.8 + 0.4,
        alpha: Math.random() * 0.7 + 0.3,
      });
    }

    const resize = () => {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", resize);
    resize();
    this.animate();
  }

  destroy(): void {
    cancelAnimationFrame(this.animationId);
    this.canvas.remove();
  }

  private animate = (): void => {
    const { width, height } = this.canvas;
    this.ctx.fillStyle = "#05060f";
    this.ctx.fillRect(0, 0, width, height);

    const nebulae = [
      { x: 0.25, y: 0.35, r: 280, c: "rgba(88, 28, 135, 0.18)" },
      { x: 0.72, y: 0.28, r: 240, c: "rgba(30, 64, 175, 0.16)" },
      { x: 0.55, y: 0.72, r: 260, c: "rgba(6, 95, 70, 0.14)" },
    ];
    for (const n of nebulae) {
      const g = this.ctx.createRadialGradient(n.x * width, n.y * height, 0, n.x * width, n.y * height, n.r);
      g.addColorStop(0, n.c);
      g.addColorStop(1, "rgba(0,0,0,0)");
      this.ctx.fillStyle = g;
      this.ctx.fillRect(0, 0, width, height);
    }

    const cx = width / 2, cy = height / 2;
    for (const star of this.stars) {
      const dx = star.x * width - cx, dy = star.y * height - cy;
      const cos = Math.cos(this.angle), sin = Math.sin(this.angle);
      const rx = cx + dx * cos - dy * sin, ry = cy + dx * sin + dy * cos;
      this.ctx.fillStyle = `rgba(255,255,255,${star.alpha})`;
      this.ctx.beginPath();
      this.ctx.arc(rx, ry, star.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.angle += 0.00025;
    this.animationId = requestAnimationFrame(this.animate);
  };
}
