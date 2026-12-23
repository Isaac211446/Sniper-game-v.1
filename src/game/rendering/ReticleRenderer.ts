import { ScopeManager } from "../optics/ScopeManager";
import type { ReticleSettings, ScopeId } from "../optics/scopeDefinitions";

export class ReticleRenderer {
  private readonly context: CanvasRenderingContext2D;
  private readonly observer: ResizeObserver;
  private readonly unsubscribe: () => void;
  private width = 0;
  private height = 0;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly scopes: ScopeManager) {
    const context = canvas.getContext("2d", { alpha: true });
    if (!context) {
      throw new Error("Unable to create the reticle canvas context.");
    }
    this.context = context;
    this.observer = new ResizeObserver(() => this.resize());
    if (canvas.parentElement) {
      this.observer.observe(canvas.parentElement);
    }
    this.unsubscribe = scopes.subscribe(() => this.render());
    this.resize();
  }

  destroy(): void {
    this.observer.disconnect();
    this.unsubscribe();
  }

  private resize(): void {
    const bounds = this.canvas.getBoundingClientRect();
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    this.width = bounds.width;
    this.height = bounds.height;
    const pixelWidth = Math.max(1, Math.round(this.width * pixelRatio));
    const pixelHeight = Math.max(1, Math.round(this.height * pixelRatio));
    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    this.context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.render();
  }

  private render(): void {
    const { context } = this;
    if (!this.width || !this.height) {
      return;
    }
    context.save();
    context.setTransform(
      this.canvas.width / this.width,
      0,
      0,
      this.canvas.height / this.height,
      0,
      0,
    );
    context.clearRect(0, 0, this.width, this.height);
    this.drawDesign(context, this.scopes.equipped, this.width / 2, this.height / 2, 1, this.scopes.settings);
    context.restore();
  }

  renderPreview(canvas: HTMLCanvasElement, id: ScopeId, settings: Readonly<ReticleSettings>): void {
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Unable to create a scope preview canvas context.");
    }
    context.clearRect(0, 0, canvas.width, canvas.height);
    this.drawDesign(context, id, canvas.width / 2, canvas.height / 2, 0.62, settings);
  }

  private drawDesign(
    context: CanvasRenderingContext2D,
    id: ScopeId,
    x: number,
    y: number,
    previewScale: number,
    settings: Readonly<ReticleSettings>,
  ): void {
    context.save();
    context.translate(x, y);
    context.scale(settings.size * previewScale, settings.size * previewScale);
    context.strokeStyle = settings.color;
    context.fillStyle = settings.color;
    context.globalAlpha = settings.brightness;
    context.lineCap = "butt";
    context.lineJoin = "miter";

    const thin = 0.65 * settings.thickness;
    const medium = 1.15 * settings.thickness;
    const line = (x1: number, y1: number, x2: number, y2: number, weight = thin): void => {
      context.lineWidth = weight;
      context.beginPath();
      context.moveTo(x1, y1);
      context.lineTo(x2, y2);
      context.stroke();
    };
    const dot = (dx: number, dy: number, radius: number): void => {
      context.beginPath();
      context.arc(dx, dy, radius, 0, Math.PI * 2);
      context.fill();
    };

    if (id === "classic") {
      line(-44, 0, -7, 0);
      line(7, 0, 44, 0);
      line(0, -44, 0, -7);
      line(0, 7, 0, 44);
      dot(0, 0, 1.2 * settings.thickness);
      [-32, -24, 24, 32].forEach((tick) => {
        line(tick, -2, tick, 2);
        line(-2, tick, 2, tick);
      });
      [-18, -27, -36].forEach((tick) => line(-2.5, tick, 2.5, tick));
      context.beginPath();
      context.arc(0, 0, 4, 0, Math.PI * 2);
      context.lineWidth = thin;
      context.stroke();
    } else if (id === "tactical") {
      [-1, 1].forEach((sign) => {
        line(sign * 8, 0, sign * 48, 0);
        line(0, sign * 8, 0, sign * 48);
        for (let distance = 10; distance <= 42; distance += 5) {
          const major = distance % 10 === 0;
          const mark = major ? 5 : 2.5;
          line(sign * distance, -mark, sign * distance, mark, major ? medium : thin);
          line(-mark, sign * distance, mark, sign * distance, major ? medium : thin);
        }
      });
      line(-7, 0, -3, 0, medium);
      line(3, 0, 7, 0, medium);
      line(0, -7, 0, -3, medium);
      line(0, 3, 0, 7, medium);
      context.beginPath();
      context.moveTo(0, -3.2);
      context.lineTo(3.2, 0);
      context.lineTo(0, 3.2);
      context.lineTo(-3.2, 0);
      context.closePath();
      context.lineWidth = thin;
      context.stroke();
      [-22, 22].forEach((sign) => {
        line(sign, 8, sign + Math.sign(sign) * 4, 12);
        line(sign, -8, sign + Math.sign(sign) * 4, -12);
      });
    } else if (id === "mildot") {
      line(-46, 0, -4, 0);
      line(4, 0, 46, 0);
      line(0, -46, 0, -4);
      line(0, 4, 0, 46);
      for (let distance = 8; distance <= 40; distance += 8) {
        [-1, 1].forEach((sign) => {
          dot(sign * distance, 0, 1.35 * settings.thickness);
          dot(0, sign * distance, 1.35 * settings.thickness);
        });
      }
      dot(0, 0, 0.8 * settings.thickness);
    } else if (id === "duplex") {
      [-1, 1].forEach((sign) => {
        line(sign * 50, 0, sign * 19, 0, 3.7 * settings.thickness);
        line(sign * 19, 0, sign * 8, 0, 1.8 * settings.thickness);
        line(sign * 8, 0, sign * 2, 0);
        line(0, sign * 50, 0, sign * 19, 3.7 * settings.thickness);
        line(0, sign * 19, 0, sign * 8, 1.8 * settings.thickness);
        line(0, sign * 8, 0, sign * 2);
      });
      dot(0, 0, 0.85 * settings.thickness);
    } else if (id === "precision") {
      line(-40, 0, -3, 0);
      line(3, 0, 40, 0);
      line(0, -40, 0, -3);
      line(0, 3, 0, 40);
      for (let distance = 8; distance <= 32; distance += 8) {
        const mark = distance === 16 ? 3 : 1.8;
        line(distance, -mark, distance, mark);
        line(-distance, -mark, -distance, mark);
        line(-mark, distance, mark, distance);
        line(-mark, -distance, mark, -distance);
      }
      context.beginPath();
      context.arc(0, 0, 6, 0, Math.PI * 2);
      context.lineWidth = thin;
      context.stroke();
      dot(0, 0, 0.8 * settings.thickness);
    } else {
      context.setLineDash([8, 4]);
      context.beginPath();
      context.arc(0, 0, 23, 0, Math.PI * 2);
      context.lineWidth = thin;
      context.stroke();
      context.setLineDash([]);
      [-1, 1].forEach((sign) => {
        line(sign * 43, -13, sign * 43, 13, medium);
        line(sign * 43, -13, sign * 34, -13, medium);
        line(sign * 43, 13, sign * 34, 13, medium);
        line(-13, sign * 43, 13, sign * 43, medium);
        line(-13, sign * 43, -13, sign * 34, medium);
        line(13, sign * 43, 13, sign * 34, medium);
      });
      line(-31, 0, -7, 0);
      line(7, 0, 31, 0);
      line(0, -31, 0, -7);
      line(0, 7, 0, 31);
      context.beginPath();
      context.moveTo(0, -5);
      context.lineTo(5, 0);
      context.lineTo(0, 5);
      context.lineTo(-5, 0);
      context.closePath();
      context.lineWidth = medium;
      context.stroke();
      dot(0, 0, 1.1 * settings.thickness);
    }

    context.restore();
  }
}
