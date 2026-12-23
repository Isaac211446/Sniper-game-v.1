import { GameSession } from "../game/systems/GameSession";
import { ScopeManager } from "../game/optics/ScopeManager";
import {
  getScopeDefinition,
  SCOPE_DEFINITIONS,
  type ReticleSettings,
  type ScopeId,
} from "../game/optics/scopeDefinitions";
import { ReticleRenderer } from "../game/rendering/ReticleRenderer";
import type { ShotResult } from "../game/types";

export interface GameActions {
  fire(): void;
  zoom(): void;
  restart(): void;
}

export class GameUI {
  private actions: GameActions = { fire: () => undefined, zoom: () => undefined, restart: () => undefined };
  private toastTimer: number | undefined;
  private readonly unsubscribe: () => void;
  private readonly endModal: HTMLElement;
  private readonly scopeModal: HTMLElement;

  constructor(
    private readonly session: GameSession,
    private readonly scopes: ScopeManager,
    private readonly reticles: ReticleRenderer,
  ) {
    this.endModal = this.requiredElement("endModal");
    this.scopeModal = this.requiredElement("scopeModal");
    this.buildScopeCards();
    this.bindEvents();
    this.unsubscribe = scopes.subscribe(() => this.updateScopeControls());
    this.updateScopeControls();
    this.refresh();
  }

  setActions(actions: GameActions): void {
    this.actions = actions;
  }

  destroy(): void {
    this.unsubscribe();
    window.clearTimeout(this.toastTimer);
  }

  refresh(): void {
    const state = this.session.state;
    this.text("levelValue", String(state.level).padStart(2, "0"));
    this.text("progressLabel", String(state.level).padStart(2, "0") + " / 100");
    this.style("progressFill", "width", `${state.level}%`);
    this.text("distanceValue", `${state.distance.toLocaleString()} m`);
    this.text("windValue", `${state.wind.toFixed(1)} m/s`);
    this.text("windArrow", state.windDirection > 0 ? "→" : "←");
    const solution = this.session.ballistics();
    this.text("solutionHud", `DRIFT ${solution.driftMeters.toFixed(2)} m · DROP ${solution.dropMeters.toFixed(2)} m`);
    this.text("critCount", String(state.criticals).padStart(2, "0"));
    this.text("hitCount", String(state.hits).padStart(2, "0"));
    this.text("scoreValue", String(state.score).padStart(5, "0"));
    this.text("accuracyValue", state.shots ? `${Math.round((state.hits / state.shots) * 100)}%` : "—");
    this.text("zoomButton", `${state.zoom.toFixed(1)}×`);
    this.text("zoomReadout", `OPTIC ${state.zoom.toFixed(1)}×`);
    this.text("stageZoom", `${state.zoom.toFixed(1)}×`);
    this.requiredElement("zoomButton").setAttribute("aria-label", `Change optic zoom, currently ${state.zoom.toFixed(1)}×`);
    this.updateAmmo();
  }

  reportShot(result: ShotResult): void {
    if (result.outcome === "critical") {
      this.setTargetStatus("VITAL HIT — CRITICAL");
      this.showToast(`VITAL HIT  /  CRITICAL +${result.scoreAwarded}`, false);
    } else if (result.outcome === "body") {
      this.setTargetStatus("BODY HIT — NON-CRITICAL");
      this.showToast("BODY HIT  /  NON-CRITICAL", false);
    } else if (result.outcome === "miss") {
      this.setTargetStatus("MISS — ADJUST FOR WIND & DROP");
      this.showToast(result.needsReload ? "MISS — LAST ROUND" : "MISS — ADJUST YOUR HOLD", true);
    } else if (result.outcome === "empty") {
      this.showToast("NO ROUNDS — REPOSITIONING", true);
    }
    this.refresh();
  }

  showCompletion(): void {
    this.text("finalScore", String(this.session.state.score).padStart(5, "0"));
    this.text("finalCriticals", String(this.session.state.criticals).padStart(2, "0"));
    this.endModal.classList.add("open");
  }

  showNewTarget(): void {
    this.setTargetStatus("TRAINING DUMMY — ACQUIRE TARGET");
    this.refresh();
  }

  private buildScopeCards(): void {
    const picker = this.requiredElement("scopePicker");
    picker.replaceChildren();
    SCOPE_DEFINITIONS.forEach((definition) => {
      const button = document.createElement("button");
      button.className = "scope-card";
      button.type = "button";
      button.dataset.scope = definition.id;
      button.setAttribute("aria-pressed", "false");
      button.setAttribute("aria-label", `${definition.name}: ${definition.reference}`);

      const preview = document.createElement("canvas");
      preview.className = "scope-preview";
      preview.width = 220;
      preview.height = 96;
      preview.dataset.scopePreview = definition.id;
      preview.setAttribute("aria-hidden", "true");

      const meta = document.createElement("span");
      meta.className = "scope-card-meta";
      const name = document.createElement("strong");
      name.className = "scope-card-name";
      name.textContent = definition.name;
      const subtitle = document.createElement("span");
      subtitle.className = "scope-card-subtitle";
      subtitle.textContent = definition.subtitle;
      const status = document.createElement("span");
      status.className = "scope-card-status";
      status.textContent = "AVAILABLE";
      meta.append(name, subtitle, status);
      button.append(preview, meta);
      picker.append(button);
    });
  }

  private bindEvents(): void {
    this.requiredElement("fireButton").addEventListener("click", () => this.actions.fire());
    this.requiredElement("zoomButton").addEventListener("click", () => this.actions.zoom());
    this.requiredElement("openScopePicker").addEventListener("click", () => this.openScopeModal());
    this.requiredElement("closeScopePicker").addEventListener("click", () => this.closeScopeModal());
    this.requiredElement("closeWorkbenchFooter").addEventListener("click", () => this.closeScopeModal());
    this.scopeModal.addEventListener("click", (event) => {
      if (event.target === this.scopeModal) {
        this.closeScopeModal();
      }
    });

    this.requiredElement("scopePicker").addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>(".scope-card");
      if (button?.dataset.scope) {
        this.scopes.equip(button.dataset.scope as ScopeId);
      }
    });
    this.requiredElement("reticleColors").addEventListener("click", (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>(".color-swatch");
      if (button?.dataset.color) {
        this.scopes.updateSettings({ color: button.dataset.color });
      }
    });

    this.bindRange("brightnessControl", "brightness", "brightnessOutput", (value) => value / 100, (value) => `${Math.round(value * 100)}%`);
    this.bindRange("thicknessControl", "thickness", "thicknessOutput", (value) => value / 10, (value) => `${value.toFixed(1)}×`);
    this.bindRange("sizeControl", "size", "sizeOutput", (value) => value / 100, (value) => `${value.toFixed(2)}×`);

    this.requiredElement("restartButton").addEventListener("click", () => {
      this.endModal.classList.remove("open");
      this.session.reset();
      this.actions.restart();
      this.setTargetStatus("TRAINING DUMMY — ACQUIRE TARGET");
      this.refresh();
    });
    document.addEventListener("keydown", (event) => {
      if (event.code === "Escape" && this.scopeModal.classList.contains("open")) {
        this.closeScopeModal();
        return;
      }
      if (
        event.code === "Space" &&
        !event.repeat &&
        !this.scopeModal.classList.contains("open") &&
        !(event.target instanceof HTMLInputElement)
      ) {
        event.preventDefault();
        this.actions.fire();
      }
    });
  }

  private bindRange(
    inputId: string,
    setting: keyof Pick<ReticleSettings, "brightness" | "thickness" | "size">,
    outputId: string,
    normalize: (value: number) => number,
    format: (value: number) => string,
  ): void {
    const input = this.requiredElement(inputId) as HTMLInputElement;
    input.addEventListener("input", () => {
      this.scopes.updateSettings({ [setting]: normalize(Number(input.value)) });
      this.text(outputId, format(this.scopes.settings[setting]));
    });
  }

  private updateScopeControls(): void {
    const definition = getScopeDefinition(this.scopes.equipped);
    const settings = this.scopes.settings;
    document.body.dataset.skin = definition.theme;
    this.text("equippedScopeName", definition.name.toUpperCase());
    this.text("customizingScope", definition.name.toUpperCase());
    this.text("tuningScopeName", definition.name.toUpperCase());
    this.setInput("brightnessControl", Math.round(settings.brightness * 100));
    this.setInput("thicknessControl", Math.round(settings.thickness * 10));
    this.setInput("sizeControl", Math.round(settings.size * 100));
    this.text("brightnessOutput", `${Math.round(settings.brightness * 100)}%`);
    this.text("thicknessOutput", `${settings.thickness.toFixed(1)}×`);
    this.text("sizeOutput", `${settings.size.toFixed(2)}×`);

    document.querySelectorAll<HTMLButtonElement>(".scope-card").forEach((button) => {
      const active = button.dataset.scope === this.scopes.equipped;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
      const status = button.querySelector<HTMLElement>(".scope-card-status");
      if (status) {
        status.textContent = active ? "EQUIPPED" : "AVAILABLE";
      }
    });
    document.querySelectorAll<HTMLButtonElement>(".color-swatch").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.color === settings.color));
    });
    document.querySelectorAll<HTMLCanvasElement>("[data-scope-preview]").forEach((canvas) => {
      const id = canvas.dataset.scopePreview as ScopeId;
      this.reticles.renderPreview(canvas, id, this.scopes.getScopeSettings(id));
    });
    const equipped = this.requiredElement("equippedPreview") as HTMLCanvasElement;
    this.reticles.renderPreview(equipped, this.scopes.equipped, settings);
  }

  private openScopeModal(): void {
    this.scopeModal.classList.add("open");
    this.requiredElement("closeScopePicker").focus();
  }

  private closeScopeModal(): void {
    this.scopeModal.classList.remove("open");
    this.requiredElement("openScopePicker").focus();
  }

  private updateAmmo(): void {
    const state = this.session.state;
    const dots = this.requiredElement("ammoDots");
    dots.replaceChildren();
    for (let index = 0; index < 3; index++) {
      const dot = document.createElement("span");
      dot.className = `ammo-dot${index >= state.ammo ? " spent" : ""}`;
      dot.setAttribute("aria-hidden", "true");
      dots.append(dot);
    }
    dots.setAttribute("aria-label", `${state.ammo} rounds remaining`);
  }

  private showToast(message: string, miss: boolean): void {
    const toast = this.requiredElement("toast");
    toast.textContent = message;
    toast.classList.toggle("miss", miss);
    toast.classList.add("show");
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => toast.classList.remove("show"), 1300);
  }

  private setTargetStatus(message: string): void {
    this.text("targetStatus", message);
  }

  private setInput(id: string, value: number): void {
    (this.requiredElement(id) as HTMLInputElement).value = String(value);
  }

  private text(id: string, value: string): void {
    this.requiredElement(id).textContent = value;
  }

  private style(id: string, property: string, value: string): void {
    this.requiredElement(id).style.setProperty(property, value);
  }

  private requiredElement(id: string): HTMLElement {
    const element = document.getElementById(id);
    if (!element) {
      throw new Error(`Missing game interface element #${id}.`);
    }
    return element;
  }
}
