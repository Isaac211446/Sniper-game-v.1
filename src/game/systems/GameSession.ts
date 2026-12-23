import type { BallisticSolution, GameSnapshot, Point, RangeSize, ShotResult, TargetMetrics } from "../types";

export class GameSession {
  private readonly current: GameSnapshot;
  private range: RangeSize;
  private readonly random: () => number;

  constructor(width: number, height: number, random: () => number = Math.random) {
    this.range = { width, height };
    this.random = random;
    this.current = {
      level: 1,
      score: 0,
      hits: 0,
      criticals: 0,
      shots: 0,
      ammo: 3,
      wind: 0,
      windDirection: 1,
      distance: 0,
      zoom: 1,
      target: { x: 0, y: 0 },
      complete: false,
      transitioning: false,
    };
    this.beginLevel();
  }

  get state(): Readonly<GameSnapshot> {
    return this.current;
  }

  reset(): void {
    this.current.level = 1;
    this.current.score = 0;
    this.current.hits = 0;
    this.current.criticals = 0;
    this.current.shots = 0;
    this.current.complete = false;
    this.beginLevel();
  }

  resize(width: number, height: number): void {
    this.range = { width, height };
    this.current.target = { x: width * 0.5, y: height * 0.48 };
  }

  beginLevel(): void {
    this.current.distance = Math.round(260 + this.current.level * 58 + Math.pow(this.current.level, 1.35) * 4);
    this.current.wind = Math.round((1.2 + this.current.level * 0.075 + this.random() * 2.2) * 10) / 10;
    this.current.windDirection = this.random() < 0.5 ? -1 : 1;
    this.current.target = {
      x: this.range.width * (0.43 + this.random() * (0.58 - 0.43)),
      y: this.range.height * (0.43 + this.random() * (0.53 - 0.43)),
    };
    this.current.ammo = 3;
    this.current.transitioning = false;
  }

  targetMetrics(): TargetMetrics {
    const distanceScale = Math.min(1, 900 / this.current.distance);
    const targetHeight = Math.max(42, Math.min(this.range.height * 0.72, this.range.height * 0.34 * distanceScale * this.current.zoom));
    return { ...this.current.target, h: targetHeight, w: targetHeight * 0.47 };
  }

  ballistics(): BallisticSolution {
    const target = this.targetMetrics();
    const rangeKm = this.current.distance / 1000;
    const driftMeters = this.current.wind * rangeKm * 0.025;
    const dropMeters = rangeKm * rangeKm * 0.03;
    const pixelsPerMeter = target.h / 1.8;
    return {
      driftMeters,
      dropMeters,
      x: this.current.windDirection * driftMeters * pixelsPerMeter,
      y: dropMeters * pixelsPerMeter,
    };
  }

  cycleZoom(): 1 | 2 | 4 {
    this.current.zoom = this.current.zoom === 1 ? 2 : this.current.zoom === 2 ? 4 : 1;
    return this.current.zoom;
  }

  shoot(aimPoint: Point): ShotResult {
    if (this.current.complete || this.current.transitioning) {
      return this.result("ignored");
    }

    if (this.current.ammo <= 0) {
      this.beginLevel();
      return this.result("empty");
    }

    this.current.ammo--;
    this.current.shots++;
    const target = this.targetMetrics();
    const correction = this.ballistics();
    const impactX = aimPoint.x + correction.x;
    const impactY = aimPoint.y + correction.y;
    const dx = impactX - target.x;
    const dy = impactY - target.y;
    const vitalDistance = Math.hypot(dx, dy - target.h * 0.13);
    const vitalRadius = target.h * 0.075;
    const bodyHit = Math.abs(dx) < target.w * 0.5 && Math.abs(dy) < target.h * 0.5;

    if (vitalDistance <= vitalRadius) {
      this.current.hits++;
      this.current.criticals++;
      const scoreAwarded = 1000 + this.current.level * 25;
      this.current.score += scoreAwarded;
      return this.clearTarget("critical", scoreAwarded);
    }

    if (bodyHit) {
      this.current.hits++;
      const scoreAwarded = 250 + this.current.level * 5;
      this.current.score += scoreAwarded;
      return this.clearTarget("body", scoreAwarded);
    }

    const needsReload = this.current.ammo === 0;
    if (needsReload) {
      this.current.transitioning = true;
    }
    return this.result("miss", 0, false, false, needsReload);
  }

  private clearTarget(outcome: "critical" | "body", scoreAwarded: number): ShotResult {
    if (this.current.level >= 100) {
      this.current.complete = true;
      return this.result(outcome, scoreAwarded, false, true);
    }

    this.current.level++;
    this.current.transitioning = true;
    return this.result(outcome, scoreAwarded, true, false);
  }

  private result(
    outcome: ShotResult["outcome"],
    scoreAwarded = 0,
    levelAdvanced = false,
    campaignComplete = false,
    needsReload = false,
  ): ShotResult {
    return { outcome, scoreAwarded, levelAdvanced, campaignComplete, needsReload };
  }
}
