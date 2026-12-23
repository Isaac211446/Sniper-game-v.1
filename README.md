# DEADEYE — LONG RANGE

A browser-based long-range training game built with Phaser 3, TypeScript, and Vite. Players acquire a training target through a magnified circular optic, account for wind and bullet drop, and score by hitting the target's vital zone.

## Run the game

Requirements: Node.js and npm.

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite. Other project commands:

```powershell
npm run typecheck
npm run build
npm run preview
```

`npm run build` runs the TypeScript check before creating the production build in `dist/`. `npm run preview` serves that build locally. There is no permanent automated test-runner script; historical validation is recorded in the timeline below.

## What is in the game

### Optics and aiming

- A large circular optical field magnifies the Phaser-rendered range. A dark vignette, lens coating, reflections, and rim frame the view while the surrounding HUD remains outside the lens.
- The world is zoomed by the Phaser camera at 1×, 2×, and 4×. The reticle is drawn on a separate high-DPI canvas, so zooming does not scale or blur the aiming marks.
- Drag inside the lens to pan the sightline. Click inside the lens, press **Space**, or use **FIRE ROUND** to shoot from the fixed reticle centre.
- The optic workbench shows previews of all six available designs. Equip one without restarting, then change its reticle colour, brightness, line weight, or size. Each optic has a sensible default profile; tuning is bounded to keep the reticle legible.
- The equipped optic and its settings remain active when the level advances. These choices are held in memory for the current game session; they are not saved across a page reload.

| Optic | Visual identity |
| --- | --- |
| Classic Military | Fine open crosshair with understated range stadia |
| Modern Tactical | Graduated marks, windage references, and a defined centre |
| Mil-Dot | Evenly spaced mil-reference dots on both axes |
| Hunting Duplex | Heavy tapered posts that narrow toward an open centre |
| Precision Competition | Fine aiming wire and short measurement ticks |
| Digital Tactical | Segmented ranging ring, angular brackets, and centre marker |

### Range mechanics

The migration intentionally retained the prototype's gameplay rules:

- Campaign levels run from 1 to 100. A vital-zone hit is critical; a body hit is not.
- Each level starts with three rounds. Hits award points and advance to the next target; misses consume ammunition, and an empty magazine triggers the existing target reset.
- Distance remains `round(260 + level * 58 + level^1.35 * 4)` metres.
- Wind speed remains `round((1.2 + level * 0.075 + random * 2.2) * 10) / 10` m/s, with a randomly selected direction.
- Ballistic drift remains `wind * rangeKm * 0.025` metres, and drop remains `rangeKm^2 * 0.03` metres. The displayed hold solution is applied to the shot before hit evaluation.
- Critical and body-hit scoring, target scaling and placement, hit detection, ammunition, zoom cycling, and level progression were carried over rather than redesigned.

## Project structure

| Path | Responsibility |
| --- | --- |
| [`index.html`](index.html) | App shell, range HUD, optic workbench, and completion interface |
| [`src/main.ts`](src/main.ts) | Connects the game, session, optic manager, reticle renderer, and UI |
| [`src/game/Game.ts`](src/game/Game.ts) | Phaser configuration and responsive canvas sizing |
| [`src/game/scenes/RangeScene.ts`](src/game/scenes/RangeScene.ts) | Range graphics, target, camera zoom/pan, and shot input |
| [`src/game/systems/GameSession.ts`](src/game/systems/GameSession.ts) | Typed gameplay state, ballistics, hit results, scoring, ammo, and progression |
| [`src/game/optics/scopeDefinitions.ts`](src/game/optics/scopeDefinitions.ts) | Six optic definitions and default reticle profiles |
| [`src/game/optics/ScopeManager.ts`](src/game/optics/ScopeManager.ts) | Equipped optic, per-optic customization, and change notifications |
| [`src/game/rendering/ReticleRenderer.ts`](src/game/rendering/ReticleRenderer.ts) | Sharp reticle drawing and workbench preview canvases |
| [`src/game/types.ts`](src/game/types.ts) | Shared types for game state and shot results |
| [`src/ui/GameUI.ts`](src/ui/GameUI.ts) | HUD updates, controls, optic selection/customization, and status messages |
| [`src/styles/main.css`](src/styles/main.css) | Base styling and layout |
| [`src/styles/interface.css`](src/styles/interface.css) | HUD, workbench, and responsive interface styling |
| [`src/styles/scope.css`](src/styles/scope.css) | Circular lens, optical shading, and scope-stage styling |
| [`package.json`](package.json) | Scripts and dependencies |
| [`tsconfig.json`](tsconfig.json) and [`vite.config.ts`](vite.config.ts) | TypeScript and Vite configuration |

The range and training dummy are drawn with Phaser graphics, and the reticles are drawn with Canvas 2D. No external art or audio packages are required. The direct dependencies are Phaser, Vite, and TypeScript.

## Design decisions

- **Migrate in place rather than replace the game design.** The original single-file prototype was inspected first. Gameplay calculations and outcomes were moved into a typed session system, allowing the renderer and interface to change without broadening the gameplay scope.
- **Magnify the environment, not the reticle.** Phaser camera zoom changes the world view; the independent reticle canvas stays centred and crisp. This also keeps aiming marks consistent between zoom levels.
- **Separate world and interface rendering.** Phaser owns the range and target; HTML/CSS owns the menus, HUD, lens frame, and responsive layout. This keeps interface controls readable and avoids making the reticle part of the target hit test.
- **Use dedicated reticle geometry.** Each optic gets its own marks and central reference rather than reusing one crosshair with cosmetic colour changes. The same renderer supplies both the in-game reticle and equipment previews.
- **Keep customization bounded and per optic.** Players can tune each optic independently while minimum and maximum values prevent extremely faint, thick, or oversized marks.
- **Preserve formulas and verify the port.** The user explicitly deferred changes to distance, wind, drop, target placement, hit detection, scoring, and ammunition. These rules were kept unchanged and checked independently.

## Request and development timeline

Historical dates for the original requests were not retained, so those entries are shown in sequence rather than assigned invented dates.

1. **Initial game brief.** The request was to build a sniper game with scoping and shooting, criticals only for vital hits, levels 1–100, increasing wind and distance, and multiple scope skins. This established the core game loop and the importance of ballistic aiming.
2. **Scope-system upgrade.** The request specified six selectable designs (Classic Military, Modern Tactical, Mil-Dot, Hunting Duplex, Precision Competition, and Digital Tactical), previews, live equipment switching, customization, zoom compatibility, responsive UI, and preservation of gameplay. The prototype was expanded with a scope workbench and distinct reticles.
3. **Major optics redesign and migration.** The request called for inspecting the existing game, migrating to Vite + TypeScript + Phaser 3, creating a genuine circular magnified scope, retaining all gameplay rules, organizing the code into modules, and testing the resulting application. The starting implementation was a single approximately 51 KB `index.html` with inline CSS/JavaScript and canvas rendering, and it had no project manifest or dependencies.
4. **Migration plan and scaffold.** Phaser 3, Vite, and TypeScript were introduced. The app was divided into game, optics, rendering, UI, and stylesheet modules. A Phaser startup smoke check was used before moving the gameplay and interface into the new structure.
5. **Gameplay port.** The legacy formulas and state transitions were moved into `GameSession`. A deterministic random source made the calculations testable without changing normal random gameplay.
6. **Optical view and equipment interface.** The range scene, circular lens presentation, camera zoom/panning, six reticles, per-optic settings, previews, and responsive HTML equipment interface were implemented. A camera-centering issue found during browser checks was corrected so zoom would keep the selected sightline beneath the fixed reticle.
7. **Browser and build verification.** The app was exercised through optic selection, customization, zoom, panning, shooting, a confirmed critical hit, and level progression. A mobile-sized viewport and the production build were also checked. Temporary migration smoke pages were removed after use.
8. **2026-12-23 — Project README added.** This document records the product history, requirements, implementation, rationale, and verification. It also establishes the maintenance rule below.

## Prompt history

The following captures the substantive user prompts in chronological order. Minor conversational follow-ups (approval and “Done?”) did not add product requirements.

### 1. Game concept

> Build a sniper game involving scoping and shooting targets. Only vital hits are criticals. Levels 1-100, as the levels go higher wind speed and distance need to be calculated to ensure a direct hit. Multiple scope skins featuring different scope designs.

### 2. Scope-system upgrade

The user asked to improve the existing DEADEYE — LONG RANGE scope system rather than rebuild it: provide six genuinely distinct reticles, previews, unlocked/equipped states, live switching, per-optic colour/brightness/thickness/size settings, sharp centred rendering across zoom and responsive layouts. The prompt explicitly prohibited changing wind, drop, distance, targets, hit detection, scoring, progression, or ammunition during that task.

### 3. Major optics redesign and architecture migration

The user asked for a substantial but gameplay-preserving migration from the browser prototype to Vite, TypeScript, Phaser 3, HTML/CSS, and SVG where suitable. The most important requirement was an actual circular optical view that magnifies the environment, with a darkened exterior, lens framing, centred sharp reticles, smooth 1×/2×/4× zoom, and responsive sizing. The prompt also repeated the six distinct optics and their previews/customization, required preserving existing range mechanics, and asked for development/build/browser/layout/gameplay verification and a final report.

### 4. Documentation request

The user asked for a README timeline that summarizes the project, records prompts and implementation reasoning, and is maintained after future additions or edits.

## Verification record

- **Mechanics port:** 17 deterministic checks passed, covering legacy distance and wind, target placement and hitbox scale, drift and drop, critical/body/miss outcomes, score and level progression, reload behavior, zoom cycle, and resize behavior.
- **Optics and gameplay in browser:** all six optic cards could be equipped. Colour and slider settings updated live and remained associated with their optic when switching away and back. Dragging aligned the vital zone under the fixed reticle; firing produced a critical hit and advanced the level.
- **Zoom and layout:** the 1×, 2×, and 4× cycle was exercised, with the reticle canvas remaining centred and unchanged in size. At a 390 × 844 viewport, the lens and all six workbench choices remained usable without horizontal overflow. This was a browser viewport check, not a physical-device touch test.
- **Production:** `npm run build` completed successfully, including `tsc --noEmit`. The production preview returned HTTP 200 and loaded the game without browser errors.
- **Build notice:** Vite reports the Phaser-containing JavaScript chunk exceeds its 500 kB advisory threshold (about 1.22 MB minified, 325.6 kB gzipped). This is a warning, not a failed build.

## Known limitations

- Optic selection and customization survive level changes during the current page session, but are not stored across reloads.
- Responsive layout was checked in a mobile-sized browser viewport; real-device touch behavior has not been separately validated.
- The 17 mechanics checks were temporary migration checks and are not currently exposed as a permanent `npm test` command.
- The production build still emits the Phaser chunk-size advisory described above.

## README maintenance

This README is the project history and should be kept current with every future project change. Before finishing any addition, edit, removal, dependency/configuration change, or behavior change:

1. Append a dated timeline entry describing what changed and why.
2. Update the feature, structure, command, verification, or limitation sections affected by that change.
3. Record the checks actually run and their outcomes; do not claim unrun tests.
4. Keep prior timeline entries as historical records rather than rewriting them to imply they were part of the original implementation.
