import "./styles/main.css";
import { createGame } from "./game/Game";
import { RangeScene } from "./game/scenes/RangeScene";
import { GameSession } from "./game/systems/GameSession";
import { ScopeManager } from "./game/optics/ScopeManager";
import { ReticleRenderer } from "./game/rendering/ReticleRenderer";
import { GameUI } from "./ui/GameUI";

function requiredElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`Missing application element #${id}.`);
  }
  return element as T;
}

const stage = requiredElement<HTMLDivElement>("scopeStage");
const world = requiredElement<HTMLDivElement>("scopeWorld");
const reticleCanvas = requiredElement<HTMLCanvasElement>("reticleCanvas");

const session = new GameSession(stage.clientWidth, stage.clientHeight);
const scopes = new ScopeManager();
const reticles = new ReticleRenderer(reticleCanvas, scopes);
const ui = new GameUI(session, scopes, reticles);
const scene = new RangeScene(session, ui, stage);
const game = createGame(world, scene);

ui.setActions({
  fire: () => scene.fireAtAim(),
  zoom: () => {
    const zoom = session.cycleZoom();
    scene.setZoom(zoom);
    ui.refresh();
  },
  restart: () => scene.restart(),
});

function resizeLens(): void {
  const diameter = Math.max(220, Math.min(stage.clientWidth * 0.82, stage.clientHeight * 0.86));
  stage.style.setProperty("--lens-size", `${diameter}px`);
}

const stageObserver = new ResizeObserver(resizeLens);
stageObserver.observe(stage);
resizeLens();

window.addEventListener("beforeunload", () => {
  stageObserver.disconnect();
  reticles.destroy();
  ui.destroy();
  game.destroy(true);
});
