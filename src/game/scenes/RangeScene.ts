import Phaser from "phaser";
import { GameSession } from "../systems/GameSession";
import type { Point } from "../types";
import type { GameUI } from "../../ui/GameUI";

export class RangeScene extends Phaser.Scene {
  private readonly aim: Point;
  private readonly stageElement: HTMLElement;
  private background!: Phaser.GameObjects.Graphics;
  private target!: Phaser.GameObjects.Container;
  private targetGraphics!: Phaser.GameObjects.Graphics;
  private dragPoint: Point | null = null;
  private dragged = false;
  private rangeWidth: number;
  private rangeHeight: number;
  private resizeObserver!: ResizeObserver;

  constructor(
    private readonly session: GameSession,
    private readonly ui: GameUI,
    stageElement: HTMLElement,
  ) {
    super("RangeScene");
    this.stageElement = stageElement;
    this.rangeWidth = stageElement.clientWidth;
    this.rangeHeight = stageElement.clientHeight;
    this.aim = { x: this.rangeWidth / 2, y: this.rangeHeight / 2 };
  }

  create(): void {
    this.cameras.main.setBackgroundColor("#252c27");
    this.createTerrain();
    this.createTarget();
    this.syncTarget();
    this.updateCamera();
    this.bindInput();
    this.resizeObserver = new ResizeObserver(() => this.onStageResize());
    this.resizeObserver.observe(this.stageElement);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.resizeObserver.disconnect());
  }

  update(): void {
    this.updateCamera();
  }

  setZoom(zoom: 1 | 2 | 4): void {
    this.tweens.killTweensOf(this.cameras.main);
    this.tweens.add({
      targets: this.cameras.main,
      zoom,
      duration: 280,
      ease: "Sine.easeInOut",
    });
  }

  restart(): void {
    this.aim.x = this.rangeWidth / 2;
    this.aim.y = this.rangeHeight / 2;
    this.target.setPosition(this.session.state.target.x, this.session.state.target.y);
    this.target.setScale(this.session.targetMetrics().h / 200);
    this.cameras.main.setZoom(this.session.state.zoom);
    this.updateCamera();
    this.ui.showNewTarget();
  }

  fireAtAim(): void {
    const result = this.session.shoot({ ...this.aim });
    if (result.outcome === "ignored") {
      return;
    }
    this.ui.reportShot(result);

    if (result.levelAdvanced) {
      this.time.delayedCall(450, () => this.startNextTarget());
    } else if (result.needsReload) {
      this.time.delayedCall(850, () => this.startNextTarget());
    } else if (result.campaignComplete) {
      this.time.delayedCall(650, () => this.ui.showCompletion());
    }
  }

  private bindInput(): void {
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer) => {
      this.dragPoint = { x: pointer.x, y: pointer.y };
      this.dragged = false;
    });

    this.input.on(Phaser.Input.Events.POINTER_MOVE, (pointer: Phaser.Input.Pointer) => {
      if (!this.dragPoint || !pointer.isDown) {
        return;
      }

      const dx = pointer.x - this.dragPoint.x;
      const dy = pointer.y - this.dragPoint.y;
      if (Math.hypot(dx, dy) < 2) {
        return;
      }
      this.dragged = true;
      const zoom = this.cameras.main.zoom;
      this.aim.x = Phaser.Math.Clamp(this.aim.x - dx / zoom, 0, this.rangeWidth);
      this.aim.y = Phaser.Math.Clamp(this.aim.y - dy / zoom, 0, this.rangeHeight);
      this.dragPoint = { x: pointer.x, y: pointer.y };
    });

    const endPointer = (): void => {
      if (this.dragPoint && !this.dragged) {
        this.fireAtAim();
      }
      this.dragPoint = null;
      this.dragged = false;
    };
    this.input.on(Phaser.Input.Events.POINTER_UP, endPointer);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, endPointer);
  }

  private updateCamera(): void {
    const camera = this.cameras.main;
    camera.scrollX = this.aim.x - camera.width / 2;
    camera.scrollY = this.aim.y - camera.height / 2;
  }

  private onStageResize(): void {
    const width = this.stageElement.clientWidth;
    const height = this.stageElement.clientHeight;
    if (!width || !height || (width === this.rangeWidth && height === this.rangeHeight)) {
      return;
    }

    this.rangeWidth = width;
    this.rangeHeight = height;
    this.session.resize(width, height);
    this.aim.x = Phaser.Math.Clamp(this.aim.x, 0, width);
    this.aim.y = Phaser.Math.Clamp(this.aim.y, 0, height);
    this.redrawTerrain();
    this.syncTarget();
    this.ui.refresh();
  }

  private createTerrain(): void {
    this.background = this.add.graphics();
    this.redrawTerrain();
  }

  private redrawTerrain(): void {
    const width = this.rangeWidth;
    const height = this.rangeHeight;
    const left = -2 * width;
    const top = -2 * height;
    const spanX = width * 5;
    const spanY = height * 5;

    this.background.clear();
    this.background.fillGradientStyle(0x738173, 0x7d8170, 0xafa782, 0xaba181, 1);
    this.background.fillRect(left, top, spanX, spanY);

    this.background.fillStyle(0xe9d2a0, 0.22);
    this.background.fillCircle(width * 0.78, height * 0.18, height * 0.13);
    this.background.fillStyle(0xe9d2a0, 0.08);
    this.background.fillCircle(width * 0.78, height * 0.18, height * 0.2);

    this.fillLandscape([
      [-2 * width, 0.53 * height], [-1.76 * width, 0.42 * height],
      [-1.53 * width, 0.51 * height], [-1.22 * width, 0.39 * height],
      [-0.9 * width, 0.52 * height], [-0.6 * width, 0.42 * height],
      [-0.25 * width, 0.54 * height], [0.08 * width, 0.4 * height],
      [0.42 * width, 0.52 * height], [0.74 * width, 0.43 * height],
      [1.08 * width, 0.53 * height], [1.42 * width, 0.4 * height],
      [1.76 * width, 0.51 * height], [2 * width, 0.45 * height],
      [3 * width, 0.52 * height], [3 * width, 3 * height], [-2 * width, 3 * height],
    ], 0x82836d);
    this.fillLandscape([
      [-2 * width, 0.67 * height], [-1.72 * width, 0.56 * height],
      [-1.41 * width, 0.69 * height], [-1.06 * width, 0.55 * height],
      [-0.72 * width, 0.68 * height], [-0.35 * width, 0.57 * height],
      [0.05 * width, 0.69 * height], [0.4 * width, 0.56 * height],
      [0.8 * width, 0.68 * height], [1.15 * width, 0.57 * height],
      [1.52 * width, 0.67 * height], [1.9 * width, 0.55 * height],
      [3 * width, 0.65 * height], [3 * width, 3 * height], [-2 * width, 3 * height],
    ], 0x626b56);
    this.fillLandscape([
      [-2 * width, 0.76 * height], [-1.1 * width, 0.69 * height],
      [-0.4 * width, 0.78 * height], [0.2 * width, 0.72 * height],
      [0.8 * width, 0.77 * height], [1.5 * width, 0.69 * height],
      [2.2 * width, 0.76 * height], [3 * width, 0.71 * height],
      [3 * width, 3 * height], [-2 * width, 3 * height],
    ], 0x49513f);

    this.background.lineStyle(1, 0xd5cfaa, 0.18);
    for (let index = 0; index < 32; index++) {
      const x = left + index * width * 0.16;
      const y = height * (0.77 + (index % 5) * 0.035);
      this.background.beginPath();
      this.background.moveTo(x, y);
      this.background.lineTo(x + 2, y - 2);
      this.background.strokePath();
    }
  }

  private fillLandscape(points: number[][], color: number): void {
    const graphics = this.background;
    graphics.fillStyle(color, 1);
    graphics.beginPath();
    graphics.moveTo(points[0]![0]!, points[0]![1]!);
    points.slice(1).forEach(([x, y]) => graphics.lineTo(x!, y!));
    graphics.closePath();
    graphics.fillPath();
  }

  private createTarget(): void {
    this.targetGraphics = this.add.graphics();
    this.drawTrainingDummy(this.targetGraphics);
    this.target = this.add.container(0, 0, [this.targetGraphics]);
  }

  private syncTarget(): void {
    const { x, y, h } = this.session.targetMetrics();
    this.target.setPosition(x, y);
    this.target.setScale(h / 200);
  }

  private startNextTarget(): void {
    this.session.beginLevel();
    this.syncTarget();
    this.ui.refresh();
  }

  private drawTrainingDummy(graphics: Phaser.GameObjects.Graphics): void {
    graphics.fillStyle(0x0f140f, 0.24);
    graphics.fillEllipse(0, 96, 118, 18);

    graphics.lineStyle(6, 0x333a31, 1);
    graphics.beginPath();
    graphics.moveTo(-25, 70);
    graphics.lineTo(-34, 178);
    graphics.moveTo(25, 70);
    graphics.lineTo(34, 178);
    graphics.strokePath();
    graphics.fillStyle(0x384136, 1);
    graphics.fillRoundedRect(-42, 174, 18, 6, 2);
    graphics.fillRoundedRect(24, 174, 18, 6, 2);

    graphics.fillGradientStyle(0xb8b49b, 0x9a9b83, 0x858976, 0x575f50, 1);
    graphics.beginPath();
    graphics.moveTo(-26, -42);
    graphics.lineTo(26, -42);
    graphics.lineTo(43, -21);
    graphics.lineTo(35, 72);
    graphics.lineTo(24, 83);
    graphics.lineTo(-24, 83);
    graphics.lineTo(-35, 72);
    graphics.lineTo(-43, -21);
    graphics.closePath();
    graphics.fillPath();
    graphics.lineStyle(2, 0x181e18, 0.65);
    graphics.strokePath();

    graphics.lineStyle(14, 0x686e5b, 1);
    graphics.beginPath();
    graphics.moveTo(-35, -25);
    graphics.lineTo(-51, 35);
    graphics.moveTo(35, -25);
    graphics.lineTo(51, 35);
    graphics.strokePath();

    graphics.fillStyle(0x8b8e79, 1);
    graphics.fillCircle(0, -63, 23);
    graphics.lineStyle(2, 0x3e463b, 1);
    graphics.strokeCircle(0, -63, 23);
    graphics.fillStyle(0x4a5346, 1);
    graphics.fillRoundedRect(-19, -72, 38, 9, 2);

    graphics.fillStyle(0x101711, 0.24);
    graphics.fillRect(-8, -31, 16, 96);
    graphics.fillStyle(0xd7ed9b, 0.9);
    graphics.fillCircle(0, 26, 15);
    graphics.fillStyle(0xb84d39, 1);
    graphics.fillCircle(0, 26, 9);
    graphics.fillStyle(0xf3d9ae, 1);
    graphics.fillCircle(0, 26, 3);
    graphics.lineStyle(1.5, 0xf7ebbe, 0.8);
    graphics.strokeCircle(0, 26, 20);
  }
}
