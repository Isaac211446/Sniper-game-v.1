import {
  DEFAULT_SCOPE_ID,
  getScopeDefinition,
  SCOPE_DEFINITIONS,
  type ReticleSettings,
  type ScopeId,
} from "./scopeDefinitions";

export class ScopeManager {
  private equippedId: ScopeId = DEFAULT_SCOPE_ID;
  private readonly profiles = new Map<ScopeId, ReticleSettings>(
    SCOPE_DEFINITIONS.map(({ id, defaults }) => [id, { ...defaults }]),
  );
  private readonly listeners = new Set<() => void>();

  get equipped(): ScopeId {
    return this.equippedId;
  }

  get settings(): Readonly<ReticleSettings> {
    return this.profiles.get(this.equippedId)!;
  }

  getScopeSettings(id: ScopeId): Readonly<ReticleSettings> {
    return this.profiles.get(id)!;
  }

  equip(id: ScopeId): void {
    getScopeDefinition(id);
    this.equippedId = id;
    this.notify();
  }

  updateSettings(settings: Partial<ReticleSettings>): void {
    const current = this.profiles.get(this.equippedId)!;
    const next = { ...current, ...settings };
    if (settings.brightness !== undefined) {
      next.brightness = Math.max(0.25, Math.min(1, settings.brightness));
    }
    if (settings.thickness !== undefined) {
      next.thickness = Math.max(0.6, Math.min(1.8, settings.thickness));
    }
    if (settings.size !== undefined) {
      next.size = Math.max(0.7, Math.min(1.4, settings.size));
    }
    this.profiles.set(this.equippedId, next);
    this.notify();
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    this.listeners.forEach((listener) => listener());
  }
}
