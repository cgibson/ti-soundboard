export class GalaxyBackground {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private animationId = 0;
  private angle = 0;

  private readonly stars: Array<{ x: number; y: number; size: number; alpha: number }> = [];
  private readonly nebulae: Array<{ x: number; y: number; radius: number; color: string }> = [];

  constructor(container: HTMLElement) {
    this.canvas = document.createElement("canvas");
    this.canvas.className = "galaxy-canvas";
    this.canvas.setAttribute("aria-hidden", "true");
    container.prepend(this.canvas);

    const context = this.canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D context unavailable");
    }
    this.ctx = context;
    this.seed();
    window.addEventListener("resize", this.handleResize);
    this.handleResize();
    this.animate();
  }

  destroy(): void {
    cancelAnimationFrame(this.animationId);
    window.removeEventListener("resize", this.handleResize);
    this.canvas.remove();
  }

  private seed(): void {
    for (let i = 0; i < 220; i += 1) {
      this.stars.push({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 1.8 + 0.4,
        alpha: Math.random() * 0.7 + 0.3,
      });
    }

    this.nebulae.push(
      { x: 0.25, y: 0.35, radius: 280, color: "rgba(88, 28, 135, 0.18)" },
      { x: 0.72, y: 0.28, radius: 240, color: "rgba(30, 64, 175, 0.16)" },
      { x: 0.55, y: 0.72, radius: 260, color: "rgba(6, 95, 70, 0.14)" },
    );
  }

  private handleResize = (): void => {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  };

  private animate = (): void => {
    const { width, height } = this.canvas;
    this.ctx.fillStyle = "#05060f";
    this.ctx.fillRect(0, 0, width, height);

    const centerX = width / 2;
    const centerY = height / 2;

    for (const nebula of this.nebulae) {
      const gradient = this.ctx.createRadialGradient(
        nebula.x * width,
        nebula.y * height,
        0,
        nebula.x * width,
        nebula.y * height,
        nebula.radius,
      );
      gradient.addColorStop(0, nebula.color);
      gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
      this.ctx.fillStyle = gradient;
      this.ctx.fillRect(0, 0, width, height);
    }

    this.ctx.save();
    this.ctx.translate(centerX, centerY);
    this.ctx.rotate(this.angle);
    this.ctx.translate(-centerX, -centerY);

    for (const star of this.stars) {
      this.ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
      this.ctx.beginPath();
      this.ctx.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    this.ctx.restore();
    this.angle += 0.00025;
    this.animationId = requestAnimationFrame(this.animate);
  };
}
