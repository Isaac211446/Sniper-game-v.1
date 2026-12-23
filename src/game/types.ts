export interface Point {
  x: number;
  y: number;
}

export interface RangeSize {
  width: number;
  height: number;
}

export interface TargetMetrics extends Point {
  h: number;
  w: number;
}

export interface BallisticSolution {
  driftMeters: number;
  dropMeters: number;
  x: number;
  y: number;
}

export type ShotOutcome = "critical" | "body" | "miss" | "empty" | "ignored";

export interface ShotResult {
  outcome: ShotOutcome;
  scoreAwarded: number;
  levelAdvanced: boolean;
  campaignComplete: boolean;
  needsReload: boolean;
}

export interface GameSnapshot {
  level: number;
  score: number;
  hits: number;
  criticals: number;
  shots: number;
  ammo: number;
  wind: number;
  windDirection: 1 | -1;
  distance: number;
  zoom: 1 | 2 | 4;
  target: Point;
  complete: boolean;
  transitioning: boolean;
}
