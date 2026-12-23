export type ScopeId = "classic" | "tactical" | "mildot" | "duplex" | "precision" | "digital";

export interface ReticleSettings {
  color: string;
  brightness: number;
  thickness: number;
  size: number;
}

export interface ScopeDefinition {
  id: ScopeId;
  name: string;
  subtitle: string;
  theme: "classic" | "ice" | "amber";
  reference: string;
  defaults: ReticleSettings;
}

export const DEFAULT_SCOPE_ID: ScopeId = "classic";

export const SCOPE_DEFINITIONS: readonly ScopeDefinition[] = [
  {
    id: "classic",
    name: "Classic Military",
    subtitle: "Fine crosshair · range stadia",
    theme: "classic",
    reference: "Open crosshair with understated range marks",
    defaults: { color: "#d7ed9b", brightness: 0.9, thickness: 1, size: 1 },
  },
  {
    id: "tactical",
    name: "Modern Tactical",
    subtitle: "Graduated · windage references",
    theme: "ice",
    reference: "Subtensions and windage hash marks",
    defaults: { color: "#9ed5dd", brightness: 0.9, thickness: 1, size: 1 },
  },
  {
    id: "mildot",
    name: "Mil-Dot",
    subtitle: "Evenly spaced mil references",
    theme: "classic",
    reference: "Uniform mil-spaced dots on both axes",
    defaults: { color: "#d7ed9b", brightness: 0.86, thickness: 1, size: 1 },
  },
  {
    id: "duplex",
    name: "Hunting Duplex",
    subtitle: "Heavy posts · fine centre",
    theme: "amber",
    reference: "Tapered duplex posts with an open centre",
    defaults: { color: "#f0bf74", brightness: 0.9, thickness: 1, size: 1 },
  },
  {
    id: "precision",
    name: "Precision Competition",
    subtitle: "Fine wire · measured stadia",
    theme: "ice",
    reference: "Fine aiming wire and short precision ticks",
    defaults: { color: "#f0f3e8", brightness: 0.82, thickness: 0.8, size: 0.9 },
  },
  {
    id: "digital",
    name: "Digital Tactical",
    subtitle: "Segmented ring · angular holds",
    theme: "ice",
    reference: "Segmented ranging ring and angular brackets",
    defaults: { color: "#9ed5dd", brightness: 0.88, thickness: 1, size: 1 },
  },
];

export function getScopeDefinition(id: ScopeId): ScopeDefinition {
  const definition = SCOPE_DEFINITIONS.find((scope) => scope.id === id);
  if (!definition) {
    throw new Error(`Unknown scope design: ${id}`);
  }
  return definition;
}
